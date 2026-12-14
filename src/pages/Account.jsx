import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import { DEMO_MODE } from '../lib/config'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import Captcha from '../components/Captcha'
import { formatDate, formatPrice } from '../lib/format'
import './Account.css'

export default function Account() {
  const { user, ready } = useAuth()
  if (!ready) return <div className="account skeleton" style={{ height: '60vh' }} />
  return <div className="account">{user ? <Profile /> : <AuthForms />}</div>
}

/* ------------------------- Login / Registro ------------------------- */
function AuthForms() {
  const [params] = useSearchParams()
  const [mode, setMode] = useState(params.get('modo') === 'registro' ? 'register' : 'login')
  const { memberPercent } = useStore()
  return (
    <div className="account__grid">
      <div>
        <h1 className="t-display">{mode === 'login' ? 'Ingresa' : 'Únete al club'}</h1>
        <ul className="account__perks t-body">
          <li>{memberPercent}% de descuento extra en toda la tienda</li>
          <li>Ofertas exclusivas solo para miembros</li>
          <li>Acceso anticipado a drops y reposiciones</li>
          <li>Historial de pedidos</li>
        </ul>
        <p className="muted">El descuento se activa cuando verificas tu correo electrónico.</p>
      </div>
      <div>
        <div className="account__switch t-xs">
          <button className={mode === 'login' ? 'is-active' : ''} onClick={() => setMode('login')}>
            Ingresar
          </button>
          <button className={mode === 'register' ? 'is-active' : ''} onClick={() => setMode('register')}>
            Crear cuenta
          </button>
        </div>
        {params.get('verificado') && <p className="form-ok">¡Correo verificado! Ya puedes ingresar.</p>}
        {mode === 'login' ? <LoginForm /> : <RegisterForm onDone={() => setMode('login')} />}
      </div>
    </div>
  )
}

function LoginForm() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [token, setToken] = useState('')
  const [state, setState] = useState({ loading: false, error: '', info: '' })
  const [captchaKey, setCaptchaKey] = useState(0)

  const submit = async (e) => {
    e.preventDefault()
    if (!token) return setState({ ...state, error: 'Completa el captcha.' })
    setState({ loading: true, error: '', info: '' })
    try {
      await api.auth.signIn({ ...form, captchaToken: token })
    } catch (err) {
      const unverified = /confirm/i.test(err.message)
      setState({
        loading: false,
        error: unverified ? 'Tu correo aún no está verificado. Revisa tu bandeja de entrada.' : err.message,
        info: '',
        unverified,
      })
      setCaptchaKey((k) => k + 1) // los tokens de Turnstile son de un solo uso
      setToken('')
    }
  }

  return (
    <form className="account__form" onSubmit={submit}>
      <div className="field">
        <label>Correo</label>
        <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" />
      </div>
      <div className="field">
        <label>Contraseña</label>
        <input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="current-password" />
      </div>
      <Captcha key={captchaKey} onToken={setToken} />
      {state.error && <p className="form-error">{state.error}</p>}
      {state.unverified && DEMO_MODE && <DemoVerify email={form.email} />}
      <button className="btn btn--block" disabled={state.loading}>
        {state.loading ? 'Ingresando…' : 'Ingresar'}
      </button>
      <button
        type="button"
        className="underline muted t-xs"
        onClick={async () => {
          if (!form.email) return setState({ ...state, error: 'Escribe tu correo primero.' })
          if (!token) return setState({ ...state, error: 'Completa el captcha.' })
          await api.auth.resetPassword(form.email, token).catch(() => {})
          setState({ ...state, error: '', info: 'Si el correo existe, te enviamos un enlace para restablecer la contraseña.' })
          setCaptchaKey((k) => k + 1)
        }}
      >
        Olvidé mi contraseña
      </button>
      {state.info && <p className="form-ok">{state.info}</p>}
    </form>
  )
}

function RegisterForm({ onDone }) {
  const [form, setForm] = useState({ full_name: '', email: '', password: '', notify: true, terms: false })
  const [token, setToken] = useState('')
  const [state, setState] = useState({ loading: false, error: '', sent: false })
  const [captchaKey, setCaptchaKey] = useState(0)

  const submit = async (e) => {
    e.preventDefault()
    if (form.password.length < 8) return setState({ ...state, error: 'La contraseña debe tener al menos 8 caracteres.' })
    if (!form.terms) return setState({ ...state, error: 'Debes aceptar los términos y la política de privacidad.' })
    if (!token) return setState({ ...state, error: 'Completa el captcha.' })
    setState({ loading: true, error: '', sent: false })
    try {
      await api.auth.signUp({ ...form, captchaToken: token })
      setState({ loading: false, error: '', sent: true })
    } catch (err) {
      setState({ loading: false, error: err.message, sent: false })
      setCaptchaKey((k) => k + 1)
      setToken('')
    }
  }

  if (state.sent)
    return (
      <div className="account__form">
        <h2 className="t-h2">Revisa tu correo</h2>
        <p className="t-body">
          Te enviamos un enlace de verificación a <strong>{form.email}</strong>. Al verificarlo se activa tu descuento de miembro
          {form.notify ? ' y tu suscripción a ofertas' : ''}.
        </p>
        {DEMO_MODE && <DemoVerify email={form.email} onVerified={onDone} />}
        <button className="btn btn--ghost" onClick={onDone}>
          Ir a ingresar
        </button>
      </div>
    )

  return (
    <form className="account__form" onSubmit={submit}>
      <div className="field">
        <label>Nombre</label>
        <input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} autoComplete="name" />
      </div>
      <div className="field">
        <label>Correo</label>
        <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" />
      </div>
      <div className="field">
        <label>Contraseña (mín. 8 caracteres)</label>
        <input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="new-password" />
      </div>
      <label className="check">
        <input type="checkbox" checked={form.notify} onChange={(e) => setForm({ ...form, notify: e.target.checked })} />
        <span>Quiero recibir por correo las ofertas y campañas.</span>
      </label>
      <label className="check">
        <input type="checkbox" checked={form.terms} onChange={(e) => setForm({ ...form, terms: e.target.checked })} />
        <span>
          Acepto los{' '}
          <Link className="underline" to="/terminos">
            términos
          </Link>{' '}
          y la{' '}
          <Link className="underline" to="/privacidad">
            política de privacidad
          </Link>
          .
        </span>
      </label>
      <Captcha key={captchaKey} onToken={setToken} />
      {state.error && <p className="form-error">{state.error}</p>}
      <button className="btn btn--block" disabled={state.loading}>
        {state.loading ? 'Creando cuenta…' : 'Crear cuenta'}
      </button>
    </form>
  )
}

// Solo en modo demo: no hay servidor de correo, así que simulamos el clic del enlace
function DemoVerify({ email, onVerified }) {
  const [done, setDone] = useState(false)
  return (
    <div className="demo-box">
      <p className="t-xs">Modo demo · simulación de correo</p>
      {done ? (
        <p>Correo verificado ✓ Ahora ingresa con tu contraseña.</p>
      ) : (
        <button
          type="button"
          className="btn btn--ghost"
          onClick={async () => {
            await api.auth.demoVerify(email)
            setDone(true)
            onVerified?.()
          }}
        >
          Abrir enlace de verificación
        </button>
      )}
    </div>
  )
}

/* ------------------------------ Perfil ------------------------------ */
function Profile() {
  const { user, profile, isMember, isAdmin, signOut, refreshProfile } = useAuth()
  const { memberPercent } = useStore()
  const [orders, setOrders] = useState([])
  const [name, setName] = useState(profile?.full_name || '')
  const [saved, setSaved] = useState('')

  useEffect(() => {
    api.list('orders', { eq: { user_id: user.id }, order: 'created_at', asc: false }).then(setOrders).catch(() => {})
  }, [user.id])
  useEffect(() => setName(profile?.full_name || ''), [profile])

  const save = async (patch, msg) => {
    await api.update('profiles', user.id, patch)
    await refreshProfile()
    setSaved(msg)
    setTimeout(() => setSaved(''), 2500)
  }

  return (
    <div className="account__grid">
      <div>
        <p className="t-xs">{isMember ? 'Miembro verificado ✓' : 'Cuenta sin verificar'}</p>
        <h1 className="t-display">Hola{profile?.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}</h1>
        {isMember ? (
          <p className="member-card">
            Tu descuento de miembro: <strong>{memberPercent}%</strong> aplicado automáticamente en todos los productos.
          </p>
        ) : (
          <p className="form-error">Verifica tu correo para activar tu descuento.</p>
        )}
        <div className="account__actions">
          {isAdmin && (
            <Link className="btn" to="/admin">
              Panel de administración
            </Link>
          )}
          <button className="btn btn--ghost" onClick={signOut}>
            Cerrar sesión
          </button>
        </div>
      </div>
      <div className="account__form">
        <h2 className="t-h2">Mis datos</h2>
        <div className="field">
          <label>Correo</label>
          <input value={user.email} disabled />
        </div>
        <div className="field">
          <label>Nombre</label>
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <button className="btn" onClick={() => save({ full_name: name }, 'Datos guardados')}>
          Guardar
        </button>

        <h2 className="t-h2" style={{ marginTop: 30 }}>
          Notificaciones
        </h2>
        <label className="check">
          <input type="checkbox" checked={!!profile?.notify_opt_in} onChange={(e) => save({ notify_opt_in: e.target.checked }, e.target.checked ? 'Notificaciones activadas' : 'Te diste de baja')} />
          <span>Recibir por correo las ofertas, drops y campañas.</span>
        </label>
        {saved && <p className="form-ok">{saved}</p>}

        <h2 className="t-h2" style={{ marginTop: 30 }}>
          Mis pedidos
        </h2>
        {orders.length === 0 ? (
          <p className="muted">Aún no tienes pedidos.</p>
        ) : (
          <table className="orders">
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>#{o.number}</td>
                  <td>{formatDate(o.created_at)}</td>
                  <td>{o.items.length} prenda(s)</td>
                  <td className="t-xs">{o.status}</td>
                  <td>{formatPrice(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
