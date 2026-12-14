import { createContext, useContext, useMemo, useState } from 'react'

// Consentimiento de cookies (por categorías) y de notificaciones por correo.
// Se guarda en localStorage (es una preferencia del navegador, no un dato personal).
const ConsentContext = createContext(null)
const COOKIE_KEY = 'nigo_cookie_consent_v1'
const NOTIFY_KEY = 'nigo_notify_choice_v1'

const read = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k))
  } catch {
    return null
  }
}

export function ConsentProvider({ children }) {
  const [cookies, setCookies] = useState(() => read(COOKIE_KEY))
  const [notify, setNotify] = useState(() => read(NOTIFY_KEY))
  const [prefsOpen, setPrefsOpen] = useState(false)

  const value = useMemo(
    () => ({
      cookies, // null = aún no decide
      prefsOpen,
      setPrefsOpen,
      saveCookies(prefs) {
        const v = { necessary: true, analytics: !!prefs.analytics, marketing: !!prefs.marketing, date: new Date().toISOString() }
        localStorage.setItem(COOKIE_KEY, JSON.stringify(v))
        setCookies(v)
        setPrefsOpen(false)
      },
      notify, // null = aún no decide | {choice:'yes'|'no', date}
      saveNotify(choice) {
        const v = { choice, date: new Date().toISOString() }
        localStorage.setItem(NOTIFY_KEY, JSON.stringify(v))
        setNotify(v)
      },
    }),
    [cookies, notify, prefsOpen],
  )
  return <ConsentContext.Provider value={value}>{children}</ConsentContext.Provider>
}

export const useConsent = () => useContext(ConsentContext)
