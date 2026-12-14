import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from '../context/StoreContext'
import ProductCard from './ProductCard'
import './Drawers.css'

const norm = (s) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export default function SearchOverlay({ open, onClose }) {
  const { products, categoryById } = useStore()
  const [q, setQ] = useState('')
  const input = useRef(null)

  useEffect(() => {
    if (open) setTimeout(() => input.current?.focus(), 50)
    else setQ('')
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const results = useMemo(() => {
    const t = norm(q.trim())
    if (t.length < 2) return []
    return products
      .filter((p) => norm(`${p.name} ${p.description} ${(p.tags || []).join(' ')} ${categoryById(p.category_id)?.name}`).includes(t))
      .slice(0, 12)
  }, [q, products, categoryById])

  if (!open) return null
  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <div className="search" data-lenis-prevent>
        <div className="search__bar">
          <input ref={input} className="search__input" placeholder="Buscar polerones, cargo, beanie…" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="t-xs" onClick={onClose}>
            Cerrar
          </button>
        </div>
        {q.trim().length >= 2 && (
          <p className="t-xs search__count">
            {results.length} resultado{results.length === 1 ? '' : 's'}
          </p>
        )}
        <div className="search__grid" onClick={(e) => e.target.closest('a') && onClose()}>
          {results.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </>
  )
}
