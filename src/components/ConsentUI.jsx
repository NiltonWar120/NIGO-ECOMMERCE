import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useConsent } from '../context/ConsentContext'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import SubscribeForm from './SubscribeForm'
import './ConsentUI.css'

/* ---------------- Banner y preferencias de cookies ---------------- */
export function CookieBanner() {
  const { cookies, saveCookies, prefsOpen, setPrefsOpen } = useConsent()
  const [prefs, setPrefs] = useState({ analytics: false, marketing: false })

  useEffect(() => {
    if (cookies) setPrefs({ analytics: cookies.analytics, marketing: cookies.marketing })
  }, [cookies])

  return (
    <>
      {!cookies && !prefsOpen && (
        <div className="cookie" role="dialog" aria-label="Aviso de cookies">
          <p>
            Usamos cookies propias y de terceros para que la tienda funcione, analizar el tráfico y personalizar ofertas. Más info en nuestra{' '}
            <Link className="underline" to="/cookies">
              política de cookies
            </Link>
            .
          </p>
          <div className="cookie__actions">
            <button className="underline" onClick={() => setPrefsOpen(true)}>
              Configurar
            </button>
            <span className="cookie__btns">
              <button className="btn" onClick={() => saveCookies({ analytics: true, marketing: true })}>
                Aceptar
              </button>
              <button className="btn btn--ghost" onClick={() => saveCookies({ analytics: false, marketing: false })}>
                Rechazar
              </button>
            </span>
          </div>
        </div>
      )}

      {prefsOpen && (
        <>
          <div className="backdrop" onClick={() => setPrefsOpen(false)} />
          <div className="modal" role="dialog" aria-label="Preferencias de cookies">
            <button className="modal-close" onClick={() => setPrefsOpen(false)}>
              Cerrar
            </button>
            <h2 className="t-h2">Preferencias de cookies</h2>
            <div className="cookie-prefs">
              <CookieRow title="Necesarias" desc="Carrito, sesión, seguridad (captcha) y tus preferencias. Siempre activas." checked disabled />
              <CookieRow
                title="Analíticas"
                desc="Nos ayudan a entender cómo se usa la tienda para mejorarla (p. ej. Google Analytics)."
                checked={prefs.analytics}
                onChange={(v) => setPrefs({ ...prefs, analytics: v })}
              />
              <CookieRow
                title="Marketing"
                desc="Permiten mostrarte anuncios y ofertas relevantes en otras plataformas (p. ej. Meta Pixel)."
                checked={prefs.marketing}
                onChange={(v) => setPrefs({ ...prefs, marketing: v })}
              />
            </div>
            <div className="cookie__btns">
              <button className="btn" onClick={() => saveCookies(prefs)}>
                Guardar selección
              </button>
              <button className="btn btn--ghost" onClick={() => saveCookies({ analytics: true, marketing: true })}>
                Aceptar todas
              </button>
            </div>
          </div>
        </>
      )}
    </>
  )
}

function CookieRow({ title, desc, checked, onChange, disabled }) {
  return (
    <label className="cookie-row">
      <span>
        <strong className="t-xs">{title}</strong>
        <span className="muted">{desc}</span>
      </span>
      <input type="checkbox" className="switch" checked={checked} disabled={disabled} onChange={(e) => onChange?.(e.target.checked)} />
    </label>
  )
}

/* ---------------- Aviso de notificaciones (ofertas por correo) ---------------- */
export function NotificationPrompt() {
  const { cookies, notify, saveNotify } = useConsent()
  const { profile, ready } = useAuth()
  const { settings } = useStore()
  const [visible, setVisible] = useState(false)
  const [step, setStep] = useState('ask') // ask | form

  // Aparece unos segundos después de decidir sobre cookies, solo si aún no respondió
  useEffect(() => {
    if (!cookies || notify || !ready || profile?.notify_opt_in) return
    const t = setTimeout(() => setVisible(true), 4000)
    return () => clearTimeout(t)
  }, [cookies, notify, ready, profile])

  if (!visible || notify) return null
  return (
    <div className="notify" role="dialog" aria-label="Notificaciones">
      <button className="modal-close" onClick={() => saveNotify('no')}>
        Cerrar
      </button>
      {step === 'ask' ? (
        <>
          <p className="t-xs">Notificaciones</p>
          <h3 className="t-h2">¿Te avisamos de ofertas y drops?</h3>
          <p className="muted">
            Te enviaremos por correo cada oferta y campaña de {settings?.brand_name || 'la tienda'}. Puedes darte de baja cuando quieras.
          </p>
          <div className="cookie__btns">
            <button className="btn" onClick={() => setStep('form')}>
              Sí, avísame
            </button>
            <button className="btn btn--ghost" onClick={() => saveNotify('no')}>
              No, gracias
            </button>
          </div>
        </>
      ) : (
        <>
          <h3 className="t-h2">Déjanos tu correo</h3>
          <SubscribeForm source="popup" compact onDone={() => setTimeout(() => saveNotify('yes'), 3500)} buttonLabel="Avisarme" />
        </>
      )}
    </div>
  )
}
