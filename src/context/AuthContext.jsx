import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [ready, setReady] = useState(false)

  const loadProfile = useCallback(async (s) => {
    setSession(s)
    setProfile(s?.user ? await api.auth.getProfile(s.user.id).catch(() => null) : null)
    setReady(true)
  }, [])

  useEffect(() => {
    api.auth.getSession().then(loadProfile)
    return api.auth.onChange(loadProfile)
  }, [loadProfile])

  const value = useMemo(() => {
    const user = session?.user || null
    return {
      session,
      user,
      profile,
      ready,
      // Miembro = usuario registrado con correo verificado -> recibe descuento
      isMember: !!user?.email_confirmed_at,
      isAdmin: profile?.role === 'admin',
      refreshProfile: () => loadProfile(session),
      signOut: () => api.auth.signOut(),
    }
  }, [session, profile, ready, loadProfile])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
