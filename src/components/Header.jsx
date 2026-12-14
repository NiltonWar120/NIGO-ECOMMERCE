import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useStore } from '../context/StoreContext'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { img } from '../lib/format'
import './Header.css'

export function Logo({ name }) {
  return (
    <span className="logo">
      {(name || 'nigo').toLowerCase()}
      <sup>®</sup>
    </span>
  )
}

export default function Header({ onSearch }) {
  const { settings, categories, offers } = useStore()
  const { count, setOpen } = useCart()
  const { user, isMember } = useAuth()
  const [menu, setMenu] = useState(null) // 'shop' | 'help' | null
  const [mobile, setMobile] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => {
    setMenu(null)
    setMobile(false)
  }, [pathname])

  const liveOffers = offers.filter((o) => o.is_active).slice(0, 1)

  return (
    <>
      {settings?.announcement && <div className="announcement">{settings.announcement}</div>}
      <header className="header" onMouseLeave={() => setMenu(null)}>
        <nav className="header__left t-xs">
          <button className="header__burger" onClick={() => setMobile((v) => !v)} aria-label="Menú">
            {mobile ? 'Cerrar' : 'Menú'}
          </button>
          <button className="header__link" onMouseEnter={() => setMenu('shop')} onClick={() => setMenu(menu === 'shop' ? null : 'shop')}>
            Tienda <Chevron />
          </button>
          <NavLink className="header__link" to="/lookbook" onMouseEnter={() => setMenu(null)}>
            Lookbook
          </NavLink>
          <NavLink className="header__link" to="/ofertas" onMouseEnter={() => setMenu(null)}>
            Ofertas
          </NavLink>
          <button className="header__link" onMouseEnter={() => setMenu('help')} onClick={() => setMenu(menu === 'help' ? null : 'help')}>
            Ayuda <Chevron />
          </button>
        </nav>

        <Link to="/" className="header__logo" aria-label="Inicio">
          <Logo name={settings?.brand_name} />
        </Link>

        <nav className="header__right t-xs">
          <button className="header__link" onClick={onSearch}>
            Buscar
          </button>
          <NavLink className="header__link" to="/cuenta">
            {user ? (isMember ? 'Miembro' : 'Cuenta') : 'Ingresar'}
          </NavLink>
          <button className="header__link" onClick={() => setOpen(true)}>
            Carrito - {count}
          </button>
        </nav>

        {/* Mega menú */}
        <div className={`mega ${menu === 'shop' ? 'is-open' : ''}`}>
          <div className="mega__cols">
            <ul>
              <li className="mega__title t-xs">Ropa</li>
              <li>
                <Link to="/coleccion/todo">Ver todo</Link>
              </li>
              {categories.map((c) => (
                <li key={c.id}>
                  <Link to={`/coleccion/${c.slug}`}>{c.name}</Link>
                </li>
              ))}
            </ul>
            <ul>
              <li className="mega__title t-xs">Destacados</li>
              <li>
                <Link to="/coleccion/novedades">Novedades</Link>
              </li>
              <li>
                <Link to="/coleccion/mas-vendidos">Más vendidos</Link>
              </li>
              <li>
                <Link to="/coleccion/repuestos">Recién repuesto</Link>
              </li>
              <li>
                <Link to="/coleccion/ofertas">En oferta</Link>
              </li>
              <li>
                <Link to="/cuenta">Club de miembros</Link>
              </li>
            </ul>
          </div>
          <div className="mega__media">
            {categories.slice(0, 2).map((c) => (
              <Link key={c.id} to={`/coleccion/${c.slug}`} className="mega__card">
                <img src={img(c.image_url, 500)} alt="" loading="lazy" />
                <span className="t-xs">{c.name}</span>
              </Link>
            ))}
            {liveOffers.map((o) => (
              <Link key={o.id} to="/ofertas" className="mega__card">
                <img src={img(o.banner_url, 500)} alt="" loading="lazy" />
                <span className="t-xs">{o.title}</span>
              </Link>
            ))}
          </div>
        </div>
        <div className={`mega mega--small ${menu === 'help' ? 'is-open' : ''}`}>
          <ul>
            <li>
              <Link to="/ayuda#envios">Envíos</Link>
            </li>
            <li>
              <Link to="/ayuda#cambios">Cambios y devoluciones</Link>
            </li>
            <li>
              <Link to="/ayuda#tallas">Guía de tallas</Link>
            </li>
            <li>
              <Link to="/ayuda#contacto">Contacto</Link>
            </li>
            <li>
              <Link to="/nosotros">Nosotros</Link>
            </li>
          </ul>
        </div>
      </header>

      {/* Menú móvil */}
      <div className={`mobile-menu ${mobile ? 'is-open' : ''}`} data-lenis-prevent>
        <ul>
          <li>
            <Link to="/coleccion/todo">Ver todo</Link>
          </li>
          {categories.map((c) => (
            <li key={c.id}>
              <Link to={`/coleccion/${c.slug}`}>{c.name}</Link>
            </li>
          ))}
          <li>
            <Link to="/coleccion/novedades">Novedades</Link>
          </li>
          <li>
            <Link to="/ofertas">Ofertas</Link>
          </li>
          <li>
            <Link to="/lookbook">Lookbook</Link>
          </li>
          <li>
            <Link to="/ayuda">Ayuda</Link>
          </li>
          <li>
            <Link to="/cuenta">{user ? 'Mi cuenta' : 'Ingresar / Registrarse'}</Link>
          </li>
        </ul>
      </div>
    </>
  )
}

const Chevron = () => (
  <svg width="8" height="5" viewBox="0 0 8 5" aria-hidden="true">
    <path d="M1 1l3 3 3-3" fill="none" stroke="currentColor" />
  </svg>
)
