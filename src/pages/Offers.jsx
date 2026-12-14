import { Link } from 'react-router-dom'
import { useStore } from '../context/StoreContext'
import { useAuth } from '../context/AuthContext'
import { ProductGrid } from '../components/ProductCard'
import { isOfferLive, offerApplies } from '../lib/pricing'
import { formatDate, img } from '../lib/format'
import './Offers.css'

export default function Offers() {
  const { offers, products, categoryById } = useStore()
  const { isMember } = useAuth()
  const now = new Date()
  const live = offers.filter((o) => isOfferLive(o, now))
  const upcoming = offers.filter((o) => o.is_active && o.starts_at && new Date(o.starts_at) > now)

  return (
    <div className="offers">
      <h1 className="t-display offers__title">Ofertas</h1>
      {live.length === 0 && <p className="wrap t-body">No hay ofertas activas ahora mismo. ¡Activa las notificaciones para enterarte primero!</p>}
      {live.map((o) => {
        const list = products.filter((p) => offerApplies(o, p)).slice(0, 6)
        const locked = o.members_only && !isMember
        return (
          <section key={o.id} className="offer">
            <div className="offer__banner">
              {o.banner_url && <img src={img(o.banner_url, 1800)} alt="" data-scroll data-scroll-speed="-0.05" />}
              <div className="offer__text">
                <p className="t-xs">
                  {o.members_only ? 'Exclusivo miembros · ' : ''}
                  {o.ends_at ? `Hasta el ${formatDate(o.ends_at)}` : 'Por tiempo limitado'}
                </p>
                <h2 className="t-h1">{o.title}</h2>
                <p>{o.description}</p>
                <p className="offer__value">
                  {o.discount_type === 'percent' ? `-${Number(o.discount_value)}%` : `- S/ ${Number(o.discount_value)}`}
                  {o.scope === 'category' && ` en ${categoryById(o.category_id)?.name?.toLowerCase()}`}
                </p>
                {locked ? (
                  <Link to="/cuenta?modo=registro" className="btn btn--light">
                    Hazte miembro para desbloquear
                  </Link>
                ) : (
                  <Link to={o.scope === 'category' ? `/coleccion/${categoryById(o.category_id)?.slug}` : '/coleccion/ofertas'} className="btn btn--light">
                    Comprar ahora
                  </Link>
                )}
              </div>
            </div>
            {list.length > 0 && <ProductGrid products={list} cols={6} />}
          </section>
        )
      })}
      {upcoming.length > 0 && (
        <section className="section wrap">
          <p className="t-xs">Próximamente</p>
          {upcoming.map((o) => (
            <p key={o.id} className="t-h2">
              {o.title} <span className="muted">— desde el {formatDate(o.starts_at)}</span>
            </p>
          ))}
        </section>
      )}
    </div>
  )
}
