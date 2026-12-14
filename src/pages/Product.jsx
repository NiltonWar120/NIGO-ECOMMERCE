import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Pagination } from 'swiper/modules'
import 'swiper/css'
import 'swiper/css/pagination'
import { useStore } from '../context/StoreContext'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { Price } from '../components/ProductCard'
import { ProductGrid } from '../components/ProductCard'
import { formatPrice, img } from '../lib/format'
import { priceFor } from '../lib/pricing'
import './Product.css'

const TABS = ['Descripción', 'Material y cuidado', 'Tallas', 'Envíos']

export default function Product() {
  const { slug } = useParams()
  const { products, offers, loading, priceOf, teaserOf, memberPercent, categoryById } = useStore()
  const { add } = useCart()
  const { isMember } = useAuth()
  const [size, setSize] = useState('')
  const [tab, setTab] = useState(0)
  const [error, setError] = useState('')

  const product = products.find((p) => p.slug === slug)
  if (loading) return <div className="pdp skeleton" style={{ height: '80vh' }} />
  if (!product)
    return (
      <div className="wrap" style={{ padding: '80px 10px' }}>
        <h1 className="t-h1">Producto no encontrado</h1>
        <Link className="btn" to="/coleccion/todo" style={{ marginTop: 20 }}>
          Ver tienda
        </Link>
      </div>
    )

  const pr = priceOf(product)
  const teaser = teaserOf(product)
  const sizes = product.sizes?.length ? product.sizes : ['Única']
  const soldOut = product.stock <= 0
  const related = products.filter((p) => p.category_id === product.category_id && p.id !== product.id).slice(0, 6)

  const addToCart = () => {
    const chosen = sizes.length === 1 ? sizes[0] : size
    if (!chosen) return setError('Elige una talla')
    setError('')
    add(product.id, chosen, 1)
  }

  return (
    <>
      <div className="pdp">
        <div className="pdp__info">
          <div className="pdp__sticky">
            <p className="t-xs muted">{categoryById(product.category_id)?.name}</p>
            <h1 className="t-h1">{product.name}</h1>
            <div className="pdp__price">
              <Price product={product} big />
            </div>
            {pr.offer && <p className="badge badge--sale">Oferta: {pr.offer.title}</p>}
            {pr.memberAmount > 0 && <p className="muted">Incluye tu {memberPercent}% de miembro (− {formatPrice(pr.memberAmount)})</p>}
            {!isMember && memberPercent > 0 && (
              <Link to="/cuenta" className="pdp__member">
                Miembros pagan {formatPrice(priceFor(product, offers, { isMember: true, memberPercent }).final)}
                {teaser ? ` (incluye “${teaser.title}”)` : ''} · Únete gratis →
              </Link>
            )}

            <div className="pdp__sizes">
              <div className="pdp__row t-xs">
                <span>Talla {size && `/ ${size}`}</span>
                <button className="underline" onClick={() => setTab(2)}>
                  Guía de tallas
                </button>
              </div>
              <div className="pdp__size-list">
                {sizes.map((s) => (
                  <button key={s} className={`size ${size === s || sizes.length === 1 ? 'is-active' : ''}`} disabled={soldOut} onClick={() => setSize(s)}>
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {product.stock > 0 && product.stock <= 5 && <p className="t-xs">Solo quedan {product.stock}</p>}
            <button className="btn btn--block" disabled={soldOut} onClick={addToCart}>
              {soldOut ? 'Agotado' : 'Agregar al carrito'}
            </button>
            {error && <p className="form-error">{error}</p>}
            <p className="muted pdp__note">Envío a todo el Perú. Cambios gratis dentro de 30 días.</p>

            <div className="pdp__tabs t-xs">
              {TABS.map((t, i) => (
                <button key={t} className={tab === i ? 'is-active' : ''} onClick={() => setTab(i)}>
                  {t}
                </button>
              ))}
            </div>
            <div className="pdp__tab">
              {tab === 0 && <p>{product.description}</p>}
              {tab === 1 && <p>{product.material_care || 'Consulta la etiqueta interior.'}</p>}
              {tab === 2 && <SizeTable />}
              {tab === 3 && (
                <p>
                  Lima Metropolitana: 1 a 3 días hábiles. Provincias: 3 a 7 días hábiles. Envío gratis desde el monto indicado en el carrito.{' '}
                  <Link className="underline" to="/ayuda#envios">
                    Más info
                  </Link>
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Galería escritorio: miniaturas + imágenes apiladas */}
        <div className="pdp__thumbs">
          {product.images.map((src, i) => (
            <a key={src + i} href={`#img-${i}`} onClick={(e) => (e.preventDefault(), window.__loco?.scrollTo(`#img-${i}`, { offset: -50 }))}>
              <img src={img(src, 160)} alt="" />
            </a>
          ))}
        </div>
        <div className="pdp__gallery">
          {product.images.map((src, i) => (
            <img id={`img-${i}`} key={src + i} src={img(src, 1400)} alt={`${product.name} ${i + 1}`} loading={i ? 'lazy' : 'eager'} />
          ))}
        </div>

        {/* Galería móvil: Swiper */}
        <div className="pdp__swiper">
          <Swiper modules={[Pagination]} pagination={{ clickable: true }}>
            {product.images.map((src, i) => (
              <SwiperSlide key={src + i}>
                <img src={img(src, 900)} alt="" />
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      </div>

      {related.length > 0 && (
        <section className="section">
          <div className="section-head t-xs">
            <span>También te puede gustar</span>
          </div>
          <ProductGrid products={related} cols={6} />
        </section>
      )}
    </>
  )
}

function SizeTable() {
  const rows = [
    ['S', '54', '70', '76'],
    ['M', '58', '72', '80'],
    ['L', '62', '74', '84'],
    ['XL', '66', '76', '88'],
  ]
  return (
    <table className="size-table">
      <thead>
        <tr>
          <th>Talla</th>
          <th>Pecho (cm)</th>
          <th>Largo (cm)</th>
          <th>Cintura pantalón (cm)</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r[0]}>
            {r.map((c) => (
              <td key={c}>{c}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
