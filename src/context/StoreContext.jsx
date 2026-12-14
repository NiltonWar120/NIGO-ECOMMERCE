import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../lib/api'
import { useAuth } from './AuthContext'
import { priceFor, memberTeaser } from '../lib/pricing'

const StoreContext = createContext(null)

// Datos "globales" de la tienda: ajustes, categorías, ofertas y productos publicados
export function StoreProvider({ children }) {
  const { isMember } = useAuth()
  const [state, setState] = useState({ settings: null, categories: [], offers: [], products: [], loading: true, error: null })

  const reload = useCallback(async () => {
    try {
      const [settings, categories, offers, products] = await Promise.all([
        api.list('settings'),
        api.list('categories', { order: 'sort' }),
        api.list('offers', { eq: { is_active: true }, order: 'created_at', asc: false }),
        api.list('products', { eq: { is_published: true }, order: 'created_at', asc: false }),
      ])
      setState({ settings: settings[0] || {}, categories, offers, products, loading: false, error: null })
    } catch (e) {
      setState((s) => ({ ...s, loading: false, error: e.message }))
    }
  }, [])

  useEffect(() => {
    reload()
  }, [reload])

  const memberPercent = Number(state.settings?.member_discount_percent || 0)

  const value = useMemo(
    () => ({
      ...state,
      reload,
      memberPercent,
      priceOf: (product) => priceFor(product, state.offers, { isMember, memberPercent }),
      teaserOf: (product) => (isMember ? null : memberTeaser(product, state.offers)),
      categoryById: (id) => state.categories.find((c) => c.id === id),
    }),
    [state, reload, isMember, memberPercent],
  )
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export const useStore = () => useContext(StoreContext)
