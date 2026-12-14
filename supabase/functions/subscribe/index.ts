// Edge Function: subscribe
//  POST { email, captchaToken, source }  -> valida captcha, registra y envía correo de confirmación
//  GET  ?action=confirm&token=...        -> confirma la suscripción (doble opt-in)
//  GET  ?action=unsubscribe&token=...    -> da de baja (enlace en cada campaña)
import { createClient } from 'npm:@supabase/supabase-js@2'
import { cors, json, layout, sendEmail, FUNCTIONS_URL, SITE_URL } from '../_shared/email.ts'

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const TURNSTILE_SECRET = Deno.env.get('TURNSTILE_SECRET_KEY') ?? ''

async function verifyCaptcha(token: string, ip: string | null) {
  const body = new FormData()
  body.append('secret', TURNSTILE_SECRET)
  body.append('response', token)
  if (ip) body.append('remoteip', ip)
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body })
  const data = await r.json()
  return data.success === true
}

const redirect = (path: string) => Response.redirect(`${SITE_URL}${path}`, 302)

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const url = new URL(req.url)

  // --- Enlaces de correo (confirmar / darse de baja) ---
  if (req.method === 'GET') {
    const token = url.searchParams.get('token')
    const action = url.searchParams.get('action')
    if (!token) return redirect('/?suscripcion=error')
    if (action === 'confirm') {
      const { data } = await admin.from('subscribers').update({ confirmed: true, unsubscribed_at: null }).eq('token', token).select('email').maybeSingle()
      return redirect(data?.email ? '/?suscripcion=confirmada' : '/?suscripcion=error')
    }
    if (action === 'unsubscribe') {
      const { data } = await admin.from('subscribers').update({ unsubscribed_at: new Date().toISOString() }).eq('token', token).select('email').maybeSingle()
      if (!data?.email) return redirect('/?suscripcion=error')
      await admin.from('profiles').update({ notify_opt_in: false }).eq('email', data.email)
      return redirect('/?suscripcion=baja')
    }
    return redirect('/')
  }

  // --- Alta desde el sitio ---
  try {
    const { email, captchaToken, source } = await req.json()
    const clean = String(email ?? '').trim().toLowerCase()
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean)) return json({ error: 'Correo inválido' }, 400)
    if (!captchaToken || !(await verifyCaptcha(captchaToken, req.headers.get('cf-connecting-ip')))) {
      return json({ error: 'Captcha inválido' }, 400)
    }

    const { data: existing } = await admin.from('subscribers').select('*').eq('email', clean).maybeSingle()
    if (existing?.confirmed && !existing.unsubscribed_at) return json({ ok: true, already: true })

    const { data: sub, error } = await admin
      .from('subscribers')
      .upsert({ email: clean, source: source ?? 'popup', unsubscribed_at: null }, { onConflict: 'email' })
      .select()
      .single()
    if (error) throw error

    const { data: settings } = await admin.from('settings').select('brand_name').eq('id', 1).single()
    const brand = settings?.brand_name ?? 'Tienda'
    const confirmUrl = `${FUNCTIONS_URL}/subscribe?action=confirm&token=${sub.token}`
    await sendEmail({
      to: clean,
      subject: `Confirma tu suscripción a ${brand}`,
      html: layout({
        brand,
        preheader: 'Un clic y empiezas a recibir nuestras ofertas.',
        body: '<h1 style="font-weight:500;font-size:28px;letter-spacing:-.02em">Casi listo</h1><p>Confirma tu correo para recibir lanzamientos, ofertas y campañas antes que nadie.</p>',
        ctaLabel: 'Confirmar suscripción',
        ctaUrl: confirmUrl,
        footer: 'Si no solicitaste este correo, ignóralo.',
      }),
    })
    return json({ ok: true, pending: true })
  } catch (e) {
    return json({ error: (e as Error).message }, 500)
  }
})
