import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import Captcha from '../components/Captcha'
import { formatPrice, img } from '../lib/format'
import './Checkout.css'

const DEPARTAMENTOS = ['Lima', 'Arequipa', 'La Libertad', 'Piura', 'Cusco', 'Lambayeque', 'Junín', 'Ica', 'Áncash', 'Callao', 'Otro']

export default function Checkout() {
  const { items, summary, clear } = useCart()
  const { user, profile, isMember } = useAuth()
  const { memberPercent, reload } = useStore()
  const [form, setForm] = useState({
    email: user?.email || '',
    name: profile?.full_name || '',
    phone: '',
    address: '',
    district: '',
    department: 'Lima',
    notes: '',
    payment: 'transferencia',
  })
  const [token, setToken] = useState('')
  const [state, setState] = useState({ loading: false, error: '', order: null })

  // la sesión puede llegar después del primer render: precargamos correo y nombre
  useEffect(() => {
    setForm((f) => ({ ...f, email: f.email || user?.email || '', name: f.name || profile?.full_name || '' }))
  }, [user, profile])
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  if (state.order)
    return (
      <div className="checkout checkout--done">
        <p className="t-xs">Pedido #{state.order.number}</p>
        <h1 className="t-display">¡Gracias por tu compra!</h1>
        <p className="t-body">
          Registramos tu pedido y te escribiremos a {state.order.email} con los datos de pago y envío. Total:{' '}
          <strong>{formatPrice(state.order.total)}</strong>.
        </p>
        <Link className="btn" to="/coleccion/novedades">
          Seguir comprando
        </Link>
      </div>
    )

  if (!summary.lines.length)
    return (
      <div className="checkout checkout--done">
        <h1 className="t-h1">Tu carrito está vacío</h1>
        <Link className="btn" to="/coleccion/todo">
          Ver tienda
        </Link>
      </div>
    )

  const submit = async (e) => {
    e.preventDefault()
    if (!token) return setState({ ...state, error: 'Completa el captcha.' })
    setState({ loading: true, error: '', order: null })
    try {
      const { email, ...shipping } = form
      const order = await api.placeOrder({ items, shipping, email })
      clear()
      reload() // refresca stock
      setState({ loading: false, error: '', order })
      window.scrollTo(0, 0)
    } catch (err) {
      setState({ loading: false, error: err.message, order: null })
    }
  }

  return (
    <form className="checkout" onSubmit={submit}>
      <div className="checkout__form">
        <h1 className="t-h1">Checkout</h1>
        {!user && (
          <p className="checkout__member">
            ¿Eres miembro?{' '}
            <Link to="/cuenta" className="underline">
              Ingresa
            </Link>{' '}
            para aplicar tu {memberPercent}% de descuento.
          </p>
        )}
        <fieldset>
          <legend className="t-xs">Contacto</legend>
          <div className="field">
            <label>Correo</label>
            <input type="email" required value={form.email} onChange={set('email')} />
          </div>
          <div className="row2">
            <div className="field">
              <label>Nombre completo</label>
              <input required value={form.name} onChange={set('name')} />
            </div>
            <div className="field">
              <label>Celular</label>
              <input required inputMode="tel" value={form.phone} onChange={set('phone')} />
            </div>
          </div>
        </fieldset>
        <fieldset>
          <legend className="t-xs">Envío</legend>
          <div className="field">
            <label>Dirección</label>
            <input required value={form.address} onChange={set('address')} />
          </div>
          <div className="row2">
            <div className="field">
              <label>Distrito</label>
              <input required value={form.district} onChange={set('district')} />
            </div>
            <div className="field">
              <label>Departamento</label>
              <select value={form.department} onChange={set('department')}>
                {DEPARTAMENTOS.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="field">
            <label>Referencia / notas</label>
            <input value={form.notes} onChange={set('notes')} />
          </div>
        </fieldset>
        <fieldset>
          <legend className="t-xs">Pago</legend>
          <label className="check">
            <input type="radio" name="pay" checked={form.payment === 'transferencia'} onChange={() => setForm({ ...form, payment: 'transferencia' })} />
            <span>Transferencia / Yape / Plin (te enviamos los datos por correo)</span>
          </label>
          <label className="check">
            <input type="radio" name="pay" checked={form.payment === 'contraentrega'} onChange={() => setForm({ ...form, payment: 'contraentrega' })} />
            <span>Pago contra entrega (solo Lima)</span>
          </label>
          <p className="muted t-xs">Pasarela de tarjetas (Culqi / Mercado Pago / Izipay) lista para integrar.</p>
        </fieldset>
        <Captcha onToken={setToken} />
        {state.error && <p className="form-error">{state.error}</p>}
        <button className="btn btn--block" disabled={state.loading}>
          {state.loading ? 'Procesando…' : `Confirmar pedido · ${formatPrice(summary.total)}`}
        </button>
      </div>

      <aside className="checkout__summary">
        {summary.lines.map((l) => (
          <div className="sum-line" key={l.product_id + l.size}>
            <img src={img(l.image, 200)} alt="" />
            <div>
              <p className="t-xs">{l.name}</p>
              <p className="muted">
                Talla {l.size} · x{l.qty}
              </p>
              {l.offer && <p className="badge badge--sale">{l.offer}</p>}
            </div>
            <span>{formatPrice(l.line_total)}</span>
          </div>
        ))}
        <div className="sum-rows">
          <p>
            <span>Subtotal</span>
            <span>{formatPrice(summary.subtotal)}</span>
          </p>
          {summary.discount > 0 && (
            <p>
              <span>Descuentos {isMember ? `(incl. ${memberPercent}% miembro)` : ''}</span>
              <span>− {formatPrice(summary.discount)}</span>
            </p>
          )}
          <p>
            <span>Envío</span>
            <span>{summary.shipping ? formatPrice(summary.shipping) : 'Gratis'}</span>
          </p>
          <p className="is-total">
            <span>Total</span>
            <span>{formatPrice(summary.total)}</span>
          </p>
          <p className="muted t-xs">El total final se recalcula en el servidor al confirmar.</p>
        </div>
      </aside>
    </form>
  )
}
