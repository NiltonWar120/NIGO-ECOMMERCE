import { useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Lenis from 'lenis'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import { formatPrice, img } from '../lib/format'
import './Drawers.css'

export default function CartDrawer() {
  const { open, setOpen, summary, setQty, count } = useCart()
  const { isMember } = useAuth()
  const { settings, memberPercent } = useStore()
  const navigate = useNavigate()
  const wrapper = useRef(null)
  const content = useRef(null)

  // Lenis independiente para el scroll interno del carrito (suave, sin afectar la página)
  useEffect(() => {
    if (!open) return
    const lenis = new Lenis({ wrapper: wrapper.current, content: content.current, autoRaf: true, lerp: 0.12 })
    window.__loco?.stop?.()
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => {
      lenis.destroy()
      window.__loco?.start?.()
      window.removeEventListener('keydown', onKey)
    }
  }, [open, setOpen])

  const threshold = Number(settings?.free_shipping_threshold || 0)
  const missing = Math.max(0, threshold - (summary.total - summary.shipping))

  return (
    <>
      {open && <div className="backdrop" onClick={() => setOpen(false)} />}
      <aside className={`drawer ${open ? 'is-open' : ''}`} aria-hidden={!open} data-lenis-prevent>
        <div className="drawer__head t-xs">
          <span>Carrito ({count})</span>
          <button onClick={() => setOpen(false)}>Cerrar</button>
        </div>

        {threshold > 0 && summary.lines.length > 0 && (
          <div className="drawer__ship t-xs">
            {missing > 0 ? `Te faltan ${formatPrice(missing)} para el envío gratis` : 'Tienes envío gratis'}
            <span className="drawer__bar">
              <span style={{ width: `${Math.min(100, ((threshold - missing) / threshold) * 100)}%` }} />
            </span>
          </div>
        )}

        <div className="drawer__body" ref={wrapper}>
          <div ref={content}>
            {summary.lines.length === 0 && (
              <div className="drawer__empty">
                <p className="t-h2">Tu carrito está vacío</p>
                <Link to="/coleccion/novedades" className="btn" onClick={() => setOpen(false)}>
                  Ver novedades
                </Link>
              </div>
            )}
            {summary.lines.map((l) => (
              <div className="cline" key={l.product_id + l.size}>
                <img src={img(l.image, 300)} alt="" />
                <div className="cline__info">
                  <span className="t-xs">{l.name}</span>
                  <span className="muted">Talla {l.size}</span>
                  {l.offer && <span className="badge badge--sale">{l.offer}</span>}
                  <div className="cline__qty">
                    <button onClick={() => setQty(l.product_id, l.size, l.qty - 1)} aria-label="Quitar uno">
                      −
                    </button>
                    <span>{l.qty}</span>
                    <button onClick={() => setQty(l.product_id, l.size, l.qty + 1)} aria-label="Agregar uno">
                      +
                    </button>
                    <button className="underline muted" onClick={() => setQty(l.product_id, l.size, 0)}>
                      Quitar
                    </button>
                  </div>
                </div>
                <div className="cline__price">
                  {l.unit_price < l.base_price && <span className="price-old">{formatPrice(l.base_price * l.qty)}</span>}
                  <span>{formatPrice(l.line_total)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {summary.lines.length > 0 && (
          <div className="drawer__foot">
            {!isMember && memberPercent > 0 && (
              <Link to="/cuenta" className="drawer__member" onClick={() => setOpen(false)}>
                Regístrate y verifica tu correo para obtener {memberPercent}% extra →
              </Link>
            )}
            <Row label="Subtotal" value={formatPrice(summary.subtotal)} />
            {summary.discount > 0 && <Row label="Descuentos" value={`− ${formatPrice(summary.discount)}`} />}
            <Row label="Envío" value={summary.shipping ? formatPrice(summary.shipping) : 'Gratis'} />
            <Row label="Total" value={formatPrice(summary.total)} strong />
            <button
              className="btn btn--block"
              onClick={() => {
                setOpen(false)
                navigate('/checkout')
              }}
            >
              Finalizar compra
            </button>
          </div>
        )}
      </aside>
    </>
  )
}

const Row = ({ label, value, strong }) => (
  <div className={`drawer__row ${strong ? 'is-strong' : ''}`}>
    <span>{label}</span>
    <span>{value}</span>
  </div>
)
