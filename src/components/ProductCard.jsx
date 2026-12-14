import { Link } from 'react-router-dom'
import { useStore } from '../context/StoreContext'
import { formatPrice, img } from '../lib/format'
import './ProductCard.css'

export function Price({ product, big = false }) {
  const { priceOf, teaserOf } = useStore()
  const pr = priceOf(product)
  const teaser = teaserOf(product)
  return (
    <span className={`price ${big ? 'price--big' : ''}`}>
      {product.stock <= 0 ? (
        <span>Agotado</span>
      ) : (
        <>
          {pr.compareAt && <span className="price-old">{formatPrice(pr.compareAt)}</span>}
          <span className={pr.compareAt ? 'price-sale' : ''}>{formatPrice(pr.final)}</span>
          {pr.memberAmount > 0 && <span className="badge badge--member">Precio miembro</span>}
          {teaser && !pr.memberAmount && <span className="badge badge--member">-{Number(teaser.discount_value)}% miembros</span>}
        </>
      )}
    </span>
  )
}

export default function ProductCard({ product, sizes = '(max-width: 760px) 50vw, 17vw' }) {
  const { priceOf } = useStore()
  const pr = priceOf(product)
  const [a, b] = product.images || []
  const badge = pr.offer ? pr.offer.title : product.badge
  return (
    <Link to={`/producto/${product.slug}`} className="pcard">
      <div className="pcard__media">
        {badge && <span className={`pcard__badge badge ${pr.offer ? 'badge--sale' : ''}`}>{badge}</span>}
        {a ? (
          <img className="pcard__img" src={img(a, 700)} srcSet={`${img(a, 400)} 400w, ${img(a, 700)} 700w, ${img(a, 1000)} 1000w`} sizes={sizes} alt={product.name} loading="lazy" />
        ) : (
          <div className="pcard__img skeleton" />
        )}
        {b && <img className="pcard__img pcard__img--alt" src={img(b, 700)} alt="" loading="lazy" />}
      </div>
      <div className="pcard__info">
        <span className="pcard__name t-xs">{product.name}</span>
        <Price product={product} />
      </div>
    </Link>
  )
}

export function ProductGrid({ products, cols = 6 }) {
  return (
    <div className="pgrid" style={{ '--cols': cols }}>
      {products.map((p) => (
        <ProductCard key={p.id} product={p} sizes={`(max-width: 760px) 50vw, ${Math.round(100 / cols)}vw`} />
      ))}
    </div>
  )
}
