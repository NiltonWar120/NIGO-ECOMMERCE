import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { DEMO_MODE } from '../lib/config'
import { useStore } from '../context/StoreContext'
import { formatDate } from '../lib/format'
import { Field } from './ResourceManager'

const EMPTY = { subject: '', preheader: '', body_html: '<h1>Título</h1><p>Texto de la campaña.</p>', cta_label: 'Comprar ahora', cta_url: '/ofertas', offer_id: null, status: 'draft' }

// Vista previa con la misma plantilla que usa la Edge Function send-campaign
const preview = (c, brand) => `<!doctype html><html><body style="margin:0;font-family:Helvetica,Arial,sans-serif;color:#000">
<div style="max-width:560px;margin:0 auto;padding:40px 16px">
<div style="font-size:22px;font-weight:600;letter-spacing:-.02em;padding-bottom:32px">${(brand || 'nigo').toLowerCase()}®</div>
<div style="font-size:15px;line-height:1.55">${c.body_html || ''}
${c.cta_label ? `<p style="margin:32px 0"><a style="background:#000;color:#fff;padding:12px 22px;text-decoration:none;font-size:12px;letter-spacing:.06em;text-transform:uppercase">${c.cta_label}</a></p>` : ''}</div>
<div style="border-top:1px solid #e5e5e5;padding-top:20px;font-size:11px;color:#777">Recibes este correo porque aceptaste las notificaciones. <u>Darte de baja</u>.</div>
</div></body></html>`

export default function Campaigns() {
  const { settings, offers } = useStore()
  const [rows, setRows] = useState([])
  const [subs, setSubs] = useState(0)
  const [edit, setEdit] = useState(null)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(null)

  const load = async () => {
    setRows(await api.list('campaigns', { order: 'created_at', asc: false }))
    const s = await api.list('subscribers')
    setSubs(s.filter((x) => x.confirmed && !x.unsubscribed_at).length)
  }
  useEffect(() => {
    load()
  }, [])

  const save = async () => {
    const { id, created_at, updated_at, ...data } = edit
    data.offer_id = data.offer_id || null
    if (id) await api.update('campaigns', id, data)
    else await api.insert('campaigns', data)
    setEdit(null)
    load()
  }

  const send = async (c) => {
    if (!confirm(`¿Enviar "${c.subject}" a ${subs} suscriptores confirmados? No se puede deshacer.`)) return
    setBusy(c.id)
    setMsg('')
    try {
      const r = await api.sendCampaign(c.id)
      setMsg(r.demo ? `Simulado (modo demo): se habría enviado a ${r.sent} personas.` : `Campaña enviada a ${r.sent} personas.`)
    } catch (e) {
      setMsg('Error: ' + e.message)
    }
    setBusy(null)
    load()
  }

  return (
    <div>
      <div className="adm-head">
        <div>
          <h1>Campañas por correo</h1>
          <p>
            Se envían a los <b>{subs}</b> suscriptores que aceptaron notificaciones y confirmaron su correo. Cada correo incluye un enlace para darse de baja.
          </p>
        </div>
        <button className="adm-btn" onClick={() => setEdit({ ...EMPTY })}>
          + Nueva campaña
        </button>
      </div>
      {DEMO_MODE && <p className="adm-muted">En modo demo el envío se simula. En producción usa la Edge Function send-campaign + Resend.</p>}
      {msg && <p className="adm-ok">{msg}</p>}

      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead>
            <tr>
              <th>Asunto</th>
              <th>Oferta vinculada</th>
              <th>Estado</th>
              <th>Enviados</th>
              <th>Fecha</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id}>
                <td>
                  <b>{c.subject}</b>
                  <div className="adm-muted">{c.preheader}</div>
                </td>
                <td>{offers.find((o) => o.id === c.offer_id)?.title || '—'}</td>
                <td>
                  <span className={`pill ${c.status === 'sent' ? 'pill--ok' : c.status === 'failed' ? 'pill--off' : 'pill--warn'}`}>
                    {{ draft: 'Borrador', sending: 'Enviando', sent: 'Enviada', failed: 'Falló' }[c.status]}
                  </span>
                </td>
                <td>{c.recipients_count || '—'}</td>
                <td>{formatDate(c.sent_at || c.created_at)}</td>
                <td style={{ whiteSpace: 'nowrap', textAlign: 'right' }}>
                  {c.status !== 'sent' && (
                    <>
                      <button className="adm-btn adm-btn--ghost adm-btn--sm" onClick={() => setEdit(c)}>
                        Editar
                      </button>{' '}
                      <button className="adm-btn adm-btn--sm" disabled={busy === c.id || !subs} onClick={() => send(c)}>
                        {busy === c.id ? 'Enviando…' : 'Enviar'}
                      </button>{' '}
                    </>
                  )}
                  <button
                    className="adm-btn adm-btn--danger adm-btn--sm"
                    onClick={async () => {
                      if (confirm('¿Eliminar campaña?')) {
                        await api.remove('campaigns', c.id)
                        load()
                      }
                    }}
                  >
                    Eliminar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {edit && (
        <>
          <div className="adm-modal-bg" onClick={() => setEdit(null)} />
          <div className="adm-modal">
            <h2>{edit.id ? 'Editar campaña' : 'Nueva campaña'}</h2>
            <div className="adm-form">
              <Field f={{ label: 'Asunto', required: true }} value={edit.subject} onChange={(v) => setEdit({ ...edit, subject: v })} />
              <Field f={{ label: 'Pre-encabezado (texto de vista previa)' }} value={edit.preheader} onChange={(v) => setEdit({ ...edit, preheader: v })} />
              <Field
                f={{ label: 'Oferta vinculada', type: 'select', options: [['', '—'], ...offers.map((o) => [o.id, o.title])] }}
                value={edit.offer_id || ''}
                onChange={(v) => setEdit({ ...edit, offer_id: v })}
              />
              <Field f={{ label: 'Texto del botón' }} value={edit.cta_label} onChange={(v) => setEdit({ ...edit, cta_label: v })} />
              <Field f={{ label: 'Enlace del botón', hint: 'Ruta de la tienda (/ofertas) o URL completa' }} value={edit.cta_url} onChange={(v) => setEdit({ ...edit, cta_url: v })} />
              <div />
              <Field f={{ label: 'Contenido (HTML simple: h1, p, strong, a, img)', type: 'textarea', full: true, rows: 8 }} value={edit.body_html} onChange={(v) => setEdit({ ...edit, body_html: v })} />
              <div className="adm-field full">
                <span>Vista previa</span>
                <iframe className="adm-preview" title="Vista previa" sandbox="" srcDoc={preview(edit, settings?.brand_name)} />
              </div>
            </div>
            <div className="adm-modal__foot">
              <button className="adm-btn adm-btn--ghost" onClick={() => setEdit(null)}>
                Cancelar
              </button>
              <button className="adm-btn" disabled={!edit.subject} onClick={save}>
                Guardar borrador
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
