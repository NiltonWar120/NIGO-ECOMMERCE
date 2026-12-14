// Utilidades compartidas por las Edge Functions (Deno).
// Envío de correos con Resend (https://resend.com). Se puede cambiar por otro proveedor.

export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
}

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY') ?? ''
export const FROM_EMAIL = Deno.env.get('FROM_EMAIL') ?? 'Tienda <onboarding@resend.dev>'
export const SITE_URL = Deno.env.get('SITE_URL') ?? 'http://localhost:5173'
export const FUNCTIONS_URL = `${Deno.env.get('SUPABASE_URL')}/functions/v1`

export interface Mail {
  to: string
  subject: string
  html: string
  headers?: Record<string, string>
}

export async function sendEmail(mail: Mail) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: FROM_EMAIL, ...mail }),
  })
  if (!r.ok) throw new Error(`Resend: ${await r.text()}`)
}

// Envío por lotes (máx. 100 por llamada en Resend)
export async function sendBatch(mails: Mail[]) {
  let sent = 0
  for (let i = 0; i < mails.length; i += 100) {
    const chunk = mails.slice(i, i + 100).map((m) => ({ from: FROM_EMAIL, ...m }))
    const r = await fetch('https://api.resend.com/emails/batch', {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(chunk),
    })
    if (!r.ok) throw new Error(`Resend: ${await r.text()}`)
    sent += chunk.length
  }
  return sent
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

// Plantilla de correo minimalista, coherente con el diseño de la tienda
export function layout({ brand, preheader = '', body, ctaLabel, ctaUrl, footer }: {
  brand: string
  preheader?: string
  body: string
  ctaLabel?: string
  ctaUrl?: string
  footer?: string
}) {
  const cta = ctaLabel && ctaUrl
    ? `<p style="margin:32px 0"><a href="${esc(ctaUrl)}" style="background:#000;color:#fff;padding:12px 22px;text-decoration:none;font-size:12px;letter-spacing:.06em;text-transform:uppercase">${esc(ctaLabel)}</a></p>`
    : ''
  return `<!doctype html><html><body style="margin:0;background:#fff;font-family:Helvetica,Arial,sans-serif;color:#000">
<span style="display:none;max-height:0;overflow:hidden">${esc(preheader)}</span>
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:40px 16px">
<table width="560" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="font-size:22px;font-weight:600;letter-spacing:-.02em;padding-bottom:32px">${esc(brand.toLowerCase())}®</td></tr>
<tr><td style="font-size:15px;line-height:1.55">${body}${cta}</td></tr>
<tr><td style="border-top:1px solid #e5e5e5;padding-top:20px;font-size:11px;color:#777;line-height:1.5">${footer ?? ''}</td></tr>
</table></td></tr></table></body></html>`
}
