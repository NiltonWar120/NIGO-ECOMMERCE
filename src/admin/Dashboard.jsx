import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { isOfferLive } from '../lib/pricing'
import { formatPrice, formatDate } from '../lib/format'

export default function Dashboard() {
  const [d, setD] = useState(null)
  useEffect(() => {
    Promise.all(['products', 'orders', 'offers', 'subscribers', 'profiles', 'videos'].map((t) => api.list(t))).then(([products, orders, offers, subs, profiles, videos]) =>
      setD({ products, orders, offers, subs, profiles, videos }),
    )
  }, [])
  if (!d) return <p>Cargando…</p>

  const revenue = d.orders.filter((o) => o.status !== 'cancelado').reduce((s, o) => s + Number(o.total), 0)
  const lowStock = d.products.filter((p) => p.stock <= 5).sort((a, b) => a.stock - b.stock)
  const stats = [
    ['Prendas publicadas', d.products.filter((p) => p.is_published).length, '/admin/productos'],
    ['Pedidos', d.orders.length, '/admin/pedidos'],
    ['Ventas', formatPrice(revenue), '/admin/pedidos'],
    ['Ofertas activas', d.offers.filter((o) => isOfferLive(o)).length, '/admin/ofertas'],
    ['Suscriptores activos', d.subs.filter((s) => s.confirmed && !s.unsubscribed_at).length, '/admin/suscriptores'],
    ['Cuentas registradas', d.profiles.length, '/admin/suscriptores'],
    ['Videos', d.videos.length, '/admin/videos'],
  ]

  return (
    <div>
      <div className="adm-head">
        <div>
          <h1>Resumen</h1>
          <p>Estado general de la tienda.</p>
        </div>
        <div className="adm-actions">
          <Link className="adm-btn" to="/admin/productos/nuevo">
            + Nueva prenda
          </Link>
          <Link className="adm-btn adm-btn--ghost" to="/admin/ofertas">
            + Oferta
          </Link>
          <Link className="adm-btn adm-btn--ghost" to="/admin/campanas">
            + Campaña
          </Link>
        </div>
      </div>
      <div className="adm-stats">
        {stats.map(([label, v, to]) => (
          <Link key={label} to={to} className="adm-stat">
            <span>{label}</span>
            <b>{v}</b>
          </Link>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
        <div className="adm-card">
          <h3 style={{ marginBottom: 10 }}>Stock bajo (≤ 5)</h3>
          {lowStock.length === 0 && <p className="adm-muted">Todo en orden.</p>}
          {lowStock.slice(0, 10).map((p) => (
            <p key={p.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
              <Link to={`/admin/productos/${p.id}`}>{p.name}</Link>
              <span className={`pill ${p.stock <= 0 ? 'pill--off' : 'pill--warn'}`}>{p.stock}</span>
            </p>
          ))}
        </div>
        <div className="adm-card">
          <h3 style={{ marginBottom: 10 }}>Últimos pedidos</h3>
          {d.orders.length === 0 && <p className="adm-muted">Aún no hay pedidos.</p>}
          {[...d.orders]
            .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
            .slice(0, 8)
            .map((o) => (
              <p key={o.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
                <span>
                  #{o.number} · {o.email}
                </span>
                <span>
                  {formatPrice(o.total)} · {formatDate(o.created_at)}
                </span>
              </p>
            ))}
        </div>
      </div>
    </div>
  )
}
