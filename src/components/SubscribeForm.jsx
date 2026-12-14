import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import Captcha from './Captcha'

// Alta a las notificaciones por correo (ofertas y campañas).
// - Invitado: correo + captcha -> Edge Function "subscribe" -> correo de confirmación (doble opt-in)
// - Usuario logueado: se activa la preferencia en su perfil (trigger SQL sincroniza la suscripción)
export default function SubscribeForm({ source = 'footer', onDone, compact = false, buttonLabel = 'Suscribirme' }) {
  const { user, profile, refreshProfile } = useAuth()
  const [email, setEmail] = useState('')
  const [accept, setAccept] = useState(false)
  const [token, setToken] = useState('')
  const [state, setState] = useState({ loading: false, error: '', done: '' })

  if (state.done) return <p className="form-ok">{state.done}</p>

  if (user && profile?.notify_opt_in) {
    return <p className="muted">Ya recibes nuestras ofertas en {user.email}. Puedes cambiarlo desde tu cuenta.</p>
  }

  if (user && profile) {
    return (
      <div className="subscribe">
        <p className="muted">Recibirás las ofertas en {user.email}.</p>
        <button
          className="btn"
          disabled={state.loading}
          onClick={async () => {
            setState({ loading: true, error: '', done: '' })
            try {
              await api.update('profiles', user.id, { notify_opt_in: true })
              await refreshProfile()
              setState({ loading: false, error: '', done: '¡Listo! Te avisaremos de cada oferta y campaña.' })
              onDone?.()
            } catch (e) {
              setState({ loading: false, error: e.message, done: '' })
            }
          }}
        >
          Activar notificaciones
        </button>
        {state.error && <p className="form-error">{state.error}</p>}
      </div>
    )
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!accept) return setState({ ...state, error: 'Debes aceptar la política de privacidad.' })
    if (!token) return setState({ ...state, error: 'Completa el captcha.' })
    setState({ loading: true, error: '', done: '' })
    try {
      const r = await api.subscribe({ email, captchaToken: token, source })
      setState({
        loading: false,
        error: '',
        done: r?.demo
          ? '¡Suscrito! (modo demo: en producción recibirás un correo para confirmar)'
          : r?.already
            ? 'Ya estabas suscrito. ¡Gracias!'
            : 'Revisa tu correo y confirma tu suscripción.',
      })
      onDone?.()
    } catch (err) {
      setState({ loading: false, error: err.message, done: '' })
    }
  }

  return (
    <form className="subscribe" onSubmit={submit}>
      <div className="subscribe__row">
        <input className="input" type="email" required placeholder="Correo electrónico" value={email} onChange={(e) => setEmail(e.target.value)} />
        <button className="t-xs subscribe__send" disabled={state.loading}>
          {state.loading ? 'Enviando…' : buttonLabel} →
        </button>
      </div>
      <label className="check">
        <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
        <span>
          Acepto recibir ofertas y campañas por correo y la <Link className="underline" to="/privacidad">política de privacidad</Link>. Puedo darme de baja cuando quiera.
        </span>
      </label>
      <Captcha onToken={setToken} compact={compact} />
      {state.error && <p className="form-error">{state.error}</p>}
    </form>
  )
}
