// Configuración global leída de variables de entorno (.env.local)
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || ''
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

// Si no hay credenciales de Supabase, la app corre en "modo demo":
// todos los datos se guardan en localStorage del navegador con datos de prueba.
export const DEMO_MODE = !SUPABASE_URL || !SUPABASE_ANON_KEY

// Cloudflare Turnstile (captcha). La clave por defecto es la clave de PRUEBA
// oficial de Cloudflare que siempre aprueba: reemplázala en producción.
export const TURNSTILE_SITE_KEY =
  import.meta.env.VITE_TURNSTILE_SITE_KEY || '1x00000000000000000000AA'

export const CURRENCY = 'PEN'
export const STORAGE_BUCKET = 'media'
