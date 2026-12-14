// Genera supabase/seed.sql a partir de src/lib/seed.js (mismos datos que el modo demo).
// Uso: npm run seed:sql
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { seedTables } from '../src/lib/seed.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

const lit = (v) => {
  if (v === null || v === undefined) return 'null'
  if (typeof v === 'boolean') return v ? 'true' : 'false'
  if (typeof v === 'number') return String(v)
  if (Array.isArray(v)) return v.length ? `array[${v.map(lit).join(',')}]` : `'{}'`
  return `'${String(v).replace(/'/g, "''")}'`
}

const COLS = {
  categories: ['id', 'name', 'slug', 'image_url', 'sort'],
  products: ['id', 'name', 'slug', 'description', 'material_care', 'price', 'compare_at_price', 'category_id', 'images', 'sizes', 'colors', 'tags', 'stock', 'badge', 'is_published', 'is_featured', 'is_new', 'created_at'],
  offers: ['id', 'title', 'description', 'discount_type', 'discount_value', 'scope', 'category_id', 'product_ids', 'members_only', 'banner_url', 'starts_at', 'ends_at', 'is_active'],
  banners: ['id', 'placement', 'title', 'subtitle', 'image_url', 'video_url', 'cta_label', 'cta_url', 'sort', 'is_active'],
  videos: ['id', 'title', 'subtitle', 'video_url', 'poster_url', 'orientation', 'show_on_home', 'sort', 'is_active'],
  campaigns: ['id', 'subject', 'preheader', 'body_html', 'offer_id', 'cta_label', 'cta_url', 'status'],
  subscribers: ['id', 'email', 'confirmed', 'source'],
}
// Columnas que en SQL son arrays de uuid
const UUID_ARRAYS = new Set(['product_ids'])

let sql = '-- Generado por scripts/generate-seed-sql.mjs — datos de prueba\n\n'
for (const [table, cols] of Object.entries(COLS)) {
  const rows = seedTables[table]
  if (!rows?.length) continue
  sql += `insert into public.${table} (${cols.join(', ')}) values\n`
  sql += rows
    .map((r) => '  (' + cols.map((c) => (UUID_ARRAYS.has(c) ? `${lit(r[c] || [])}::uuid[]` : lit(r[c]))).join(', ') + ')')
    .join(',\n')
  sql += '\non conflict (id) do nothing;\n\n'
}
const s = seedTables.settings[0]
sql += `update public.settings set brand_name = ${lit(s.brand_name)}, announcement = ${lit(s.announcement)}, member_discount_percent = ${s.member_discount_percent}, free_shipping_threshold = ${s.free_shipping_threshold}, shipping_flat_rate = ${s.shipping_flat_rate}, contact_email = ${lit(s.contact_email)}, instagram_url = ${lit(s.instagram_url)}, tiktok_url = ${lit(s.tiktok_url)} where id = 1;\n`

writeFileSync(join(root, 'supabase', 'seed.sql'), sql)
console.log('supabase/seed.sql generado')
