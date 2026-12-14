import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Autoplay, EffectFade, Navigation, Pagination } from 'swiper/modules'
import 'swiper/css'
import 'swiper/css/effect-fade'
import 'swiper/css/pagination'
import { api } from '../lib/api'
import { useStore } from '../context/StoreContext'
import { useAuth } from '../context/AuthContext'
import ProductCard, { ProductGrid } from '../components/ProductCard'
import Media from '../components/Media'
import { img } from '../lib/format'
import { refreshScroll } from '../components/StoreLayout'
import './Home.css'

export default function Home() {
  const { products, categories, offers, memberPercent, loading } = useStore()
  const { isMember } = useAuth()
  const [banners, setBanners] = useState([])
  const [videos, setVideos] = useState([])

  useEffect(() => {
    Promise.all([
      api.list('banners', { eq: { is_active: true }, order: 'sort' }),
      api.list('videos', { eq: { is_active: true, show_on_home: true }, order: 'sort' }),
    ]).then(([b, v]) => {
      setBanners(b)
      setVideos(v)
      requestAnimationFrame(refreshScroll)
    })
  }, [])

  const by = (p) => banners.filter((b) => b.placement === p)
  const hero = by('hero')
  const look = by('look')[0]
  const callout = by('callout')[0]
  const feature = by('feature')[0]

  const newArrivals = products.filter((p) => p.is_new || p.badge === 'NUEVO').slice(0, 12)
  const featured = products.filter((p) => p.is_featured)
  const restock = products.filter((p) => p.badge === 'REPUESTO' || p.badge === 'BESTSELLER')
  const outerwear = products.filter((p) => categories.find((c) => c.slug === 'casacas')?.id === p.category_id).slice(0, 4)
  const memberOffer = offers.find((o) => o.members_only)

  if (loading) return <div className="hero skeleton" />

  return (
    <div className="home">
      {/* HERO (Swiper con fade) */}
      {hero.length > 0 && (
        <section className="hero">
          <Swiper modules={[Autoplay, EffectFade, Pagination]} effect="fade" loop={hero.length > 1} autoplay={{ delay: 6500, disableOnInteraction: false }} pagination={{ clickable: true }} speed={900}>
            {hero.map((b, i) => (
              <SwiperSlide key={b.id}>
                <div className="hero__slide">
                  <Media className="hero__media" image={b.image_url} video={b.video_url} eager={i === 0} width={2000} />
                  <div className="hero__text">
                    <h1 className="t-h1">{b.title}</h1>
                    {b.subtitle && <p className="hero__sub">{b.subtitle}</p>}
                    {b.cta_label && (
                      <Link to={b.cta_url || '/coleccion/todo'} className="btn btn--light">
                        {b.cta_label}
                      </Link>
                    )}
                  </div>
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
        </section>
      )}

      {/* NOVEDADES */}
      <section className="section">
        <div className="section-head t-xs">
          <span>Novedades</span>
          <Link to="/coleccion/novedades" className="btn">
            Ver novedades
          </Link>
        </div>
        <div className="reveal" data-scroll>
          <ProductGrid products={newArrivals} cols={6} />
        </div>
      </section>

      {/* ARMA EL LOOK: texto + 4 productos + imagen grande */}
      {look && (
        <section className="section look">
          <div className="look__text">
            <h2 className="t-h2">{look.title}</h2>
            <p className="muted">{look.subtitle}</p>
          </div>
          <div className="look__grid">
            {featured.slice(0, 4).map((p) => (
              <ProductCard key={p.id} product={p} sizes="17vw" />
            ))}
          </div>
          <div className="look__media">
            <Media image={look.image_url} video={look.video_url} parallax="-0.06" width={1400} />
          </div>
        </section>
      )}

      {/* LLAMADO: imagen + productos + texto */}
      {callout && (
        <section className="section callout">
          <div className="callout__media">
            <Media image={callout.image_url} video={callout.video_url} width={1400} parallax="-0.05" />
          </div>
          <div className="callout__grid">
            {outerwear.map((p) => (
              <ProductCard key={p.id} product={p} sizes="17vw" />
            ))}
          </div>
          <div className="callout__text">
            <h2 className="t-h2">{callout.title}</h2>
            <p className="muted">{callout.subtitle}</p>
            <Link className="btn" to={callout.cta_url || '/coleccion/todo'}>
              {callout.cta_label || 'Ver más'}
            </Link>
          </div>
        </section>
      )}

      {/* FEATURE a pantalla completa (video) */}
      {feature && (
        <section className="section feature">
          <Media className="feature__media" image={feature.image_url} video={feature.video_url} width={2000} />
          <div className="feature__text">
            <h2 className="t-h1">{feature.title}</h2>
            <p>{feature.subtitle}</p>
            <Link to={feature.cta_url || '/lookbook'} className="btn btn--light">
              {feature.cta_label || 'Ver'}
            </Link>
          </div>
        </section>
      )}

      {/* CARRUSEL: recién repuesto (Swiper) */}
      <section className="section">
        <div className="section-head t-xs">
          <span>Recién repuesto</span>
          <span className="rail-nav">
            <button className="rail-prev" aria-label="Anterior">
              ←
            </button>
            <button className="rail-next" aria-label="Siguiente">
              →
            </button>
            <Link to="/coleccion/repuestos" className="btn">
              Ver todo
            </Link>
          </span>
        </div>
        <Swiper
          modules={[Navigation]}
          navigation={{ prevEl: '.rail-prev', nextEl: '.rail-next' }}
          slidesPerView={2.2}
          spaceBetween={2}
          breakpoints={{ 760: { slidesPerView: 4 }, 1200: { slidesPerView: 4.4 } }}
          className="rail"
        >
          {restock.map((p) => (
            <SwiperSlide key={p.id}>
              <ProductCard product={p} sizes="25vw" />
            </SwiperSlide>
          ))}
        </Swiper>
      </section>

      {/* CATEGORÍAS */}
      <section className="section cats">
        {categories.slice(0, 3).map((c) => (
          <Link key={c.id} to={`/coleccion/${c.slug}`} className="cats__item">
            <img src={img(c.image_url, 1000)} alt={c.name} loading="lazy" />
            <span className="btn btn--light">Ver {c.name}</span>
          </Link>
        ))}
      </section>

      {/* CLUB DE MIEMBROS */}
      <section className="section member">
        <div>
          <p className="t-xs">Club de miembros</p>
          <h2 className="t-display">
            {memberPercent}% extra
            <br />
            siempre.
          </h2>
        </div>
        <div className="member__text">
          <p className="t-body">
            Crea tu cuenta y verifica tu correo: obtienes {memberPercent}% de descuento adicional en toda la tienda
            {memberOffer ? ` y acceso a ofertas exclusivas como “${memberOffer.title}”` : ''}.
          </p>
          <Link to="/cuenta" className="btn">
            {isMember ? 'Ya eres miembro ✓' : 'Unirme gratis'}
          </Link>
        </div>
      </section>

      {/* VIDEOS */}
      {videos.length > 0 && (
        <section className="section">
          <div className="section-head t-xs">
            <span>En movimiento</span>
            <Link to="/lookbook" className="btn">
              Ver lookbook
            </Link>
          </div>
          <div className="vids">
            {videos.slice(0, 3).map((v) => (
              <figure key={v.id} className="vids__item reveal" data-scroll>
                <Media image={v.poster_url} video={v.video_url} width={900} />
                <figcaption className="t-xs">
                  {v.title} <span className="muted">— {v.subtitle}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
