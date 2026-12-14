// Capa de acceso a datos.
// - Con Supabase configurado: usa Postgres + Auth + Storage + Edge Functions.
// - Sin Supabase (modo demo): simula todo en localStorage con los datos de prueba.
// Las páginas solo hablan con `api`, nunca directamente con Supabase.
import { supabase } from './supabase'
import { DEMO_MODE, STORAGE_BUCKET } from './config'
import { seedTables } from './seed'
import { priceFor, round } from './pricing'

/* ------------------------------------------------------------------ */
/* Utilidades comunes                                                  */
/* ------------------------------------------------------------------ */
const sortRows = (rows, order, asc) => {
  if (!order) return rows
  return [...rows].sort((a, b) => {
    const x = a[order] ?? ''
    const y = b[order] ?? ''
    if (x === y) return 0
    return (x > y ? 1 : -1) * (asc ? 1 : -1)
  })
}

export function computeCart(items, products, offers, { isMember, memberPercent, settings }) {
  const lines = items
    .map((it) => {
      const product = products.find((p) => p.id === it.product_id)
      if (!product) return null
      const pr = priceFor(product, offers, { isMember, memberPercent })
      return {
        product_id: product.id,
        name: product.name,
        image: product.images?.[0],
        size: it.size,
        qty: it.qty,
        unit_price: pr.final,
        base_price: pr.base,
        line_total: round(pr.final * it.qty),
        offer: pr.offer?.title || null,
      }
    })
    .filter(Boolean)
  const subtotal = round(lines.reduce((s, l) => s + l.base_price * l.qty, 0))
  const totalAfter = round(lines.reduce((s, l) => s + l.line_total, 0))
  const discount = round(subtotal - totalAfter)
  const threshold = Number(settings?.free_shipping_threshold || 0)
  const shipping = lines.length === 0 || (threshold && totalAfter >= threshold) ? 0 : Number(settings?.shipping_flat_rate || 0)
  return { lines, subtotal, discount, shipping, total: round(totalAfter + shipping) }
}

/* ------------------------------------------------------------------ */
/* MODO DEMO (localStorage)                                            */
/* ------------------------------------------------------------------ */
const DB_KEY = 'nigo_demo_db_v1'
const SESSION_KEY = 'nigo_demo_session'
const uid = () =>
  crypto.randomUUID ? crypto.randomUUID() : 'id-' + Math.random().toString(36).slice(2) + Date.now()

function loadDb() {
  const raw = localStorage.getItem(DB_KEY)
  if (raw) return JSON.parse(raw)
  const adminId = uid()
  const db = {
    tables: structuredClone(seedTables),
    // Usuario administrador de prueba (solo existe en modo demo, ver README)
    users: [
      {
        id: adminId,
        email: 'admin@nigo.demo',
        password: 'admin123',
        email_confirmed_at: new Date().toISOString(),
      },
    ],
  }
  db.tables.profiles.push({
    id: adminId,
    email: 'admin@nigo.demo',
    full_name: 'Admin Demo',
    role: 'admin',
    notify_opt_in: false,
    created_at: new Date().toISOString(),
  })
  saveDb(db)
  return db
}
function saveDb(db) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db))
  } catch {
    throw new Error('El almacenamiento local del navegador está lleno (modo demo). Usa imágenes más livianas o conecta Supabase.')
  }
}
const listeners = new Set()
const emitAuth = (session) => listeners.forEach((cb) => cb(session))

function demoSession() {
  const raw = localStorage.getItem(SESSION_KEY)
  return raw ? JSON.parse(raw) : null
}

// Reduce imágenes antes de guardarlas como dataURL (para no llenar localStorage)
function fileToDataUrl(file, max = 1200) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = reject
    reader.onload = () => {
      const im = new Image()
      im.onload = () => {
        const scale = Math.min(1, max / Math.max(im.width, im.height))
        const c = document.createElement('canvas')
        c.width = Math.round(im.width * scale)
        c.height = Math.round(im.height * scale)
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height)
        resolve(c.toDataURL('image/jpeg', 0.78))
      }
      im.onerror = reject
      im.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}

const demo = {
  mode: 'demo',
  async list(table, { eq = {}, order, asc = true, limit } = {}) {
    const db = loadDb()
    let rows = db.tables[table] || []
    rows = rows.filter((r) => Object.entries(eq).every(([k, v]) => r[k] === v))
    rows = sortRows(rows, order, asc)
    return limit ? rows.slice(0, limit) : rows
  },
  async get(table, id) {
    return (loadDb().tables[table] || []).find((r) => r.id === id) || null
  },
  async getBy(table, field, value) {
    return (loadDb().tables[table] || []).find((r) => r[field] === value) || null
  },
  async insert(table, row) {
    const db = loadDb()
    const rec = { id: uid(), created_at: new Date().toISOString(), ...row }
    db.tables[table] = [...(db.tables[table] || []), rec]
    saveDb(db)
    return rec
  },
  async update(table, id, patch) {
    const db = loadDb()
    let out = null
    db.tables[table] = db.tables[table].map((r) => (r.id === id ? (out = { ...r, ...patch, updated_at: new Date().toISOString() }) : r))
    // Igual que el trigger SQL sync_profile_subscription: el perfil manda sobre la suscripción
    if (table === 'profiles' && out && 'notify_opt_in' in patch) {
      const s = db.tables.subscribers.find((x) => x.email === out.email)
      if (s) s.unsubscribed_at = patch.notify_opt_in ? null : new Date().toISOString()
      else if (patch.notify_opt_in)
        db.tables.subscribers.push({ id: uid(), email: out.email, confirmed: true, source: 'cuenta', created_at: new Date().toISOString(), unsubscribed_at: null })
    }
    saveDb(db)
    return out
  },
  async remove(table, id) {
    const db = loadDb()
    db.tables[table] = db.tables[table].filter((r) => r.id !== id)
    saveDb(db)
  },
  async upsertMany(table, rows, onConflict = 'slug') {
    const db = loadDb()
    const current = db.tables[table] || []
    let inserted = 0
    let updated = 0
    for (const row of rows) {
      const idx = current.findIndex((r) => r[onConflict] === row[onConflict])
      if (idx >= 0) {
        current[idx] = { ...current[idx], ...row, id: current[idx].id, updated_at: new Date().toISOString() }
        updated++
      } else {
        current.push({ id: uid(), created_at: new Date().toISOString(), ...row })
        inserted++
      }
    }
    db.tables[table] = current
    saveDb(db)
    return { inserted, updated }
  },
  async upload(file) {
    if (file.type.startsWith('image/')) return fileToDataUrl(file)
    // Los videos no caben en localStorage: en demo solo duran la sesión actual
    return URL.createObjectURL(file)
  },
  resetDemo() {
    localStorage.removeItem(DB_KEY)
    localStorage.removeItem(SESSION_KEY)
  },

  auth: {
    async getSession() {
      return demoSession()
    },
    onChange(cb) {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    async getProfile(userId) {
      return demo.get('profiles', userId)
    },
    async signUp({ email, password, full_name, notify }) {
      const db = loadDb()
      email = email.trim().toLowerCase()
      if (db.users.some((u) => u.email === email)) throw new Error('Ya existe una cuenta con ese correo.')
      const user = { id: uid(), email, password, email_confirmed_at: null }
      db.users.push(user)
      db.tables.profiles.push({ id: user.id, email, full_name, role: 'customer', notify_opt_in: !!notify, created_at: new Date().toISOString() })
      saveDb(db)
      if (notify) await demo.subscribe({ email, source: 'registro', confirmed: false })
      return { needsVerification: true }
    },
    // En modo demo no se envían correos: este método simula el clic en el enlace de verificación
    async demoVerify(email) {
      const db = loadDb()
      const u = db.users.find((x) => x.email === email.trim().toLowerCase())
      if (!u) throw new Error('No existe ese usuario.')
      u.email_confirmed_at = new Date().toISOString()
      const sub = db.tables.subscribers.find((s) => s.email === u.email)
      if (sub) sub.confirmed = true
      saveDb(db)
    },
    async signIn({ email, password }) {
      const db = loadDb()
      const u = db.users.find((x) => x.email === email.trim().toLowerCase() && x.password === password)
      if (!u) throw new Error('Correo o contraseña incorrectos.')
      if (!u.email_confirmed_at) throw new Error('Email not confirmed')
      const session = { user: { id: u.id, email: u.email, email_confirmed_at: u.email_confirmed_at } }
      localStorage.setItem(SESSION_KEY, JSON.stringify(session))
      emitAuth(session)
      return session
    },
    async signOut() {
      localStorage.removeItem(SESSION_KEY)
      emitAuth(null)
    },
    async resendVerification() {
      return true
    },
    async resetPassword() {
      return true
    },
  },

  async placeOrder({ items, shipping, email }) {
    const db = loadDb()
    const session = demoSession()
    const isMember = !!session?.user?.email_confirmed_at
    const settings = db.tables.settings[0]
    const cart = computeCart(items, db.tables.products, db.tables.offers, {
      isMember,
      memberPercent: Number(settings.member_discount_percent || 0),
      settings,
    })
    if (!cart.lines.length) throw new Error('El carrito está vacío.')
    for (const l of cart.lines) {
      const prod = db.tables.products.find((p) => p.id === l.product_id)
      if (prod.stock < l.qty) throw new Error(`Sin stock suficiente de ${prod.name}.`)
      prod.stock -= l.qty
    }
    const order = {
      id: uid(),
      number: 1000 + db.tables.orders.length + 1,
      user_id: session?.user?.id || null,
      email,
      items: cart.lines,
      subtotal: cart.subtotal,
      discount: cart.discount,
      shipping_cost: cart.shipping,
      total: cart.total,
      shipping,
      status: 'pendiente',
      created_at: new Date().toISOString(),
    }
    db.tables.orders.push(order)
    saveDb(db)
    return order
  },

  async subscribe({ email, source = 'popup', confirmed = true }) {
    const db = loadDb()
    email = email.trim().toLowerCase()
    const existing = db.tables.subscribers.find((s) => s.email === email)
    if (existing) {
      existing.unsubscribed_at = null
      existing.confirmed = existing.confirmed || confirmed
    } else {
      db.tables.subscribers.push({ id: uid(), email, confirmed, source, created_at: new Date().toISOString(), unsubscribed_at: null })
    }
    saveDb(db)
    return { ok: true, demo: true }
  },

  async sendCampaign(id) {
    const db = loadDb()
    const c = db.tables.campaigns.find((x) => x.id === id)
    const recipients = db.tables.subscribers.filter((s) => s.confirmed && !s.unsubscribed_at)
    c.status = 'sent'
    c.sent_at = new Date().toISOString()
    c.recipients_count = recipients.length
    saveDb(db)
    return { sent: recipients.length, demo: true }
  },
}

/* ------------------------------------------------------------------ */
/* SUPABASE                                                            */
/* ------------------------------------------------------------------ */
const must = ({ data, error }) => {
  if (error) throw new Error(error.message)
  return data
}

const live = {
  mode: 'supabase',
  async list(table, { eq = {}, order, asc = true, limit } = {}) {
    let q = supabase.from(table).select('*')
    for (const [k, v] of Object.entries(eq)) q = q.eq(k, v)
    if (order) q = q.order(order, { ascending: asc })
    if (limit) q = q.limit(limit)
    return must(await q)
  },
  async get(table, id) {
    return must(await supabase.from(table).select('*').eq('id', id).maybeSingle())
  },
  async getBy(table, field, value) {
    return must(await supabase.from(table).select('*').eq(field, value).maybeSingle())
  },
  async insert(table, row) {
    return must(await supabase.from(table).insert(row).select().single())
  },
  async update(table, id, patch) {
    return must(await supabase.from(table).update(patch).eq('id', id).select().single())
  },
  async remove(table, id) {
    must(await supabase.from(table).delete().eq('id', id))
  },
  async upsertMany(table, rows, onConflict = 'slug') {
    const existing = must(await supabase.from(table).select(onConflict))
    const set = new Set(existing.map((r) => r[onConflict]))
    const updated = rows.filter((r) => set.has(r[onConflict])).length
    must(await supabase.from(table).upsert(rows, { onConflict }))
    return { inserted: rows.length - updated, updated }
  },
  async upload(file, folder = 'uploads') {
    const clean = file.name.normalize('NFD').replace(/[^\w.-]+/g, '-').toLowerCase()
    const path = `${folder}/${Date.now()}-${clean}`
    must(await supabase.storage.from(STORAGE_BUCKET).upload(path, file, { cacheControl: '31536000', upsert: false }))
    return supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path).data.publicUrl
  },
  resetDemo() {},

  auth: {
    async getSession() {
      return (await supabase.auth.getSession()).data.session
    },
    onChange(cb) {
      const { data } = supabase.auth.onAuthStateChange((_e, session) => cb(session))
      return () => data.subscription.unsubscribe()
    },
    async getProfile(userId) {
      return must(await supabase.from('profiles').select('*').eq('id', userId).maybeSingle())
    },
    async signUp({ email, password, full_name, notify, captchaToken }) {
      const data = must(
        await supabase.auth.signUp({
          email,
          password,
          options: {
            captchaToken,
            emailRedirectTo: `${window.location.origin}/cuenta?verificado=1`,
            data: { full_name, notify_opt_in: !!notify },
          },
        }),
      )
      return { needsVerification: !data.session }
    },
    async signIn({ email, password, captchaToken }) {
      return must(await supabase.auth.signInWithPassword({ email, password, options: { captchaToken } })).session
    },
    async signOut() {
      await supabase.auth.signOut()
    },
    async resendVerification(email, captchaToken) {
      must(await supabase.auth.resend({ type: 'signup', email, options: { captchaToken, emailRedirectTo: `${window.location.origin}/cuenta?verificado=1` } }))
    },
    async resetPassword(email, captchaToken) {
      must(await supabase.auth.resetPasswordForEmail(email, { captchaToken, redirectTo: `${window.location.origin}/cuenta` }))
    },
  },

  async placeOrder({ items, shipping, email }) {
    return must(
      await supabase.rpc('place_order', {
        p_items: items.map((i) => ({ product_id: i.product_id, size: i.size, qty: i.qty })),
        p_shipping: shipping,
        p_email: email,
      }),
    )
  },
  async subscribe({ email, captchaToken, source = 'popup' }) {
    return must(await supabase.functions.invoke('subscribe', { body: { email, captchaToken, source } }))
  },
  async sendCampaign(id) {
    return must(await supabase.functions.invoke('send-campaign', { body: { campaign_id: id } }))
  },
}

export const api = DEMO_MODE ? demo : live
