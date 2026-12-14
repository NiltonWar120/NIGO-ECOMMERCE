import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { useStore } from './StoreContext'
import { useAuth } from './AuthContext'
import { computeCart } from '../lib/api'

const CartContext = createContext(null)
const KEY = 'nigo_cart'

export function CartProvider({ children }) {
  const { products, offers, settings, memberPercent } = useStore()
  const { isMember } = useAuth()
  const [items, setItems] = useState(() => JSON.parse(localStorage.getItem(KEY) || '[]'))
  const [open, setOpen] = useState(false)

  useEffect(() => localStorage.setItem(KEY, JSON.stringify(items)), [items])

  const value = useMemo(() => {
    const summary = computeCart(items, products, offers, { isMember, memberPercent, settings })
    const count = items.reduce((s, i) => s + i.qty, 0)
    return {
      items,
      open,
      setOpen,
      count,
      summary,
      add(product_id, size, qty = 1) {
        setItems((prev) => {
          const found = prev.find((i) => i.product_id === product_id && i.size === size)
          if (found) return prev.map((i) => (i === found ? { ...i, qty: Math.min(20, i.qty + qty) } : i))
          return [...prev, { product_id, size, qty }]
        })
        setOpen(true)
      },
      setQty(product_id, size, qty) {
        setItems((prev) =>
          qty <= 0
            ? prev.filter((i) => !(i.product_id === product_id && i.size === size))
            : prev.map((i) => (i.product_id === product_id && i.size === size ? { ...i, qty: Math.min(20, qty) } : i)),
        )
      },
      clear: () => setItems([]),
    }
  }, [items, open, products, offers, settings, isMember, memberPercent])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export const useCart = () => useContext(CartContext)
