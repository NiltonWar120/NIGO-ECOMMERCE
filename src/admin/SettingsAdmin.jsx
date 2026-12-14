import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { useStore } from '../context/StoreContext'
import { Field } from './ResourceManager'

const FIELDS = [
  { name: 'brand_name', label: 'Nombre de la marca' },
  { name: 'contact_email', label: 'Correo de contacto' },
  { name: 'announcement', label: 'Barra de anuncio (arriba del menú)', full: true },
  { name: 'member_discount_percent', label: 'Descuento de miembros verificados (%)', type: 'number' },
  { name: 'free_shipping_threshold', label: 'Envío gratis desde (S/)', type: 'number' },
  { name: 'shipping_flat_rate', label: 'Tarifa de envío (S/)', type: 'number' },
  { name: 'instagram_url', label: 'Instagram (URL)' },
  { name: 'tiktok_url', label: 'TikTok (URL)' },
]

export default function SettingsAdmin() {
  const store = useStore()
  const [s, setS] = useState(null)
  const [msg, setMsg] = useState('')
  useEffect(() => {
    api.list('settings').then((r) => setS(r[0]))
  }, [])
  if (!s) return null
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault()
        const { id, updated_at, ...data } = s
        await api.update('settings', id, data)
        store.reload()
        setMsg('Ajustes guardados ✓')
      }}
    >
      <div className="adm-head">
        <div>
          <h1>Ajustes de la tienda</h1>
          <p>Estos valores se usan en toda la tienda y en el cálculo de precios del servidor.</p>
        </div>
        <button className="adm-btn">Guardar</button>
      </div>
      {msg && <p className="adm-ok">{msg}</p>}
      <div className="adm-form">
        {FIELDS.map((f) => (
          <Field key={f.name} f={f} value={s[f.name]} onChange={(v) => setS({ ...s, [f.name]: v })} />
        ))}
      </div>
    </form>
  )
}
