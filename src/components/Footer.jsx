import { Link } from 'react-router-dom'
import { useStore } from '../context/StoreContext'
import { useConsent } from '../context/ConsentContext'
import SubscribeForm from './SubscribeForm'
import './Footer.css'

export default function Footer() {
  const { settings, categories } = useStore()
  const { setPrefsOpen } = useConsent()
  const brand = settings?.brand_name || 'NIGO'
  return (
    <footer className="footer">
      <div className="footer__join">
        <div />
        <div>
          <h2 className="t-h1">Únete al crew</h2>
          <p className="t-body footer__lead">
            Acceso anticipado a los drops, ofertas exclusivas para miembros y novedades. Sin spam.
          </p>
          <SubscribeForm source="footer" />
        </div>
      </div>

      <div className="footer__cols t-xs">
        <div>
          <p className="footer__h">Tienda</p>
          {categories.map((c) => (
            <Link key={c.id} to={`/coleccion/${c.slug}`}>
              {c.name}
            </Link>
          ))}
        </div>
        <div>
          <p className="footer__h">Explora</p>
          <Link to="/coleccion/novedades">Novedades</Link>
          <Link to="/ofertas">Ofertas</Link>
          <Link to="/lookbook">Lookbook</Link>
          <Link to="/nosotros">Nosotros</Link>
        </div>
        <div>
          <p className="footer__h">Redes</p>
          <a href={settings?.instagram_url || '#'} target="_blank" rel="noreferrer">
            Instagram
          </a>
          <a href={settings?.tiktok_url || '#'} target="_blank" rel="noreferrer">
            TikTok
          </a>
        </div>
        <div>
          <p className="footer__h">Ayuda</p>
          <Link to="/ayuda#envios">Envíos</Link>
          <Link to="/ayuda#cambios">Cambios y devoluciones</Link>
          <Link to="/ayuda#tallas">Guía de tallas</Link>
          <Link to="/ayuda#contacto">Contacto</Link>
        </div>
        <div>
          <p className="footer__h">Legal</p>
          <Link to="/privacidad">Política de privacidad</Link>
          <Link to="/cookies">Política de cookies</Link>
          <Link to="/terminos">Términos y condiciones</Link>
          <button className="footer__btn" onClick={() => setPrefsOpen(true)}>
            Preferencias de cookies
          </button>
          <a href="https://www.consumidor.gob.pe/libro-de-reclamaciones" target="_blank" rel="noreferrer">
            Libro de reclamaciones
          </a>
        </div>
      </div>
      <p className="footer__copy t-xs">
        © {new Date().getFullYear()} {brand}. Todos los derechos reservados.
      </p>
    </footer>
  )
}
