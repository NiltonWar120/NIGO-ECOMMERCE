// Edge Function: send-campaign
//  POST { campaign_id } (requiere sesión de un ADMIN)
//  Envía la campaña a todos los suscriptores confirmados y activos.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { cors, json, layout, sendBatch, FUNCTIONS_URL, SITE_URL } from '../_shared/email.ts'

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    // 1) Verificar que quien llama es administrador
    const jwt = (req.headers.get('Authorization') ?? '').replace('Bearer ', '')
    const { data: userData } = await admin.auth.getUser(jwt)
    const user = userData?.user
    if (!user) return json({ error: 'No autenticado' }, 401)
    const { data: profile } = await admin.from('profiles').select('role').eq('id', user.id).single()
    if (profile?.role !== 'admin') return json({ error: 'Solo administradores' }, 403)

    // 2) Cargar campaña y destinatarios
    const { campaign_id } = await req.json()
    const { data: c, error } = await admin.from('campaigns').select('*').eq('id', campaign_id).single()
    if (error || !c) return json({ error: 'Campaña no encontrada' }, 404)
    if (c.status === 'sent' || c.status === 'sending') return json({ error: 'La campaña ya fue enviada' }, 409)

    const { data: subs } = await admin
      .from('subscribers')
      .select('email, token')
      .eq('confirmed', true)
      .is('unsubscribed_at', null)
    const recipients = subs ?? []

    await admin.from('campaigns').update({ status: 'sending' }).eq('id', c.id)
    const { data: settings } = await admin.from('settings').select('brand_name').eq('id', 1).single()
    const brand = settings?.brand_name ?? 'Tienda'
    const ctaUrl = c.cta_url ? (c.cta_url.startsWith('http') ? c.cta_url : `${SITE_URL}${c.cta_url}`) : undefined

    // 3) Enviar (cada correo con su propio enlace de baja)
    const mails = recipients.map((r) => {
      const unsub = `${FUNCTIONS_URL}/subscribe?action=unsubscribe&token=${r.token}`
      return {
        to: r.email,
        subject: c.subject,
        html: layout({
          brand,
          preheader: c.preheader ?? '',
          body: c.body_html,
          ctaLabel: c.cta_label ?? undefined,
          ctaUrl,
          footer: `Recibes este correo porque aceptaste las notificaciones de ${brand}. <a href="${unsub}" style="color:#777">Darte de baja</a>.`,
        }),
        headers: { 'List-Unsubscribe': `<${unsub}>` },
      }
    })

    let sent = 0
    try {
      sent = await sendBatch(mails)
    } catch (e) {
      await admin.from('campaigns').update({ status: 'failed' }).eq('id', c.id)
      throw e
    }
    await admin.from('campaigns').update({ status: 'sent', sent_at: new Date().toISOString(), recipients_count: sent }).eq('id', c.id)
    return json({ sent })
  } catch (e) {
    return json({ error: (e as Error).message }, 500)
  }
})
