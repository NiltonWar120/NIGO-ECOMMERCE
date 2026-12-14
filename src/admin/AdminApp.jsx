import { NavLink, Route, Routes, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import { DEMO_MODE } from '../lib/config'
import { api } from '../lib/api'
import Dashboard from './Dashboard'
import Products from './Products'
import ProductForm from './ProductForm'
import BulkImport from './BulkImport'
import { Categories, OffersAdmin, Banners, Videos } from './resources'
import Campaigns from './Campaigns'
import People from './People'
import Orders from './Orders'
import SettingsAdmin from './SettingsAdmin'
import './admin.css'

const NAV = [
  ['', 'Resumen'],
  ['productos', 'Prendas'],
  ['carga-masiva', 'Carga masiva'],
  ['categorias', 'Categorías'],
  ['ofertas', 'Ofertas'],
  ['banners', 'Portada (banners)'],
  ['videos', 'Videos'],
  ['campanas', 'Campañas email'],
  ['suscriptores', 'Suscriptores y miembros'],
  ['pedidos', 'Pedidos'],
  ['ajustes', 'Ajustes'],
]

export default function AdminApp() {
  const { ready, user, isAdmin, profile, signOut } = useAuth()
  const { settings } = useStore()

  if (!ready) return <div className="adm-center">Cargando…</div>
  if (!user || !isAdmin)
    return (
      <div className="adm-center">
        <h1>Panel de administración</h1>
        <p>{user ? 'Tu cuenta no tiene permisos de administrador.' : 'Inicia sesión con una cuenta de administrador.'}</p>
        {DEMO_MODE && !user && <p className="adm-muted">Modo demo: las credenciales de prueba están en el README.</p>}
        <Link className="adm-btn" to="/cuenta">
          Ir a iniciar sesión
        </Link>
      </div>
    )

  return (
    <div className="adm">
      <aside className="adm-side">
        <Link to="/" className="adm-brand">
          {(settings?.brand_name || 'nigo').toLowerCase()}® <span>admin</span>
        </Link>
        <nav>
          {NAV.map(([to, label]) => (
            <NavLink key={to} to={`/admin/${to}`} end={to === ''}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="adm-side__foot">
          <p>{profile?.email}</p>
          <Link to="/">Ver tienda ↗</Link>
          <button onClick={signOut}>Cerrar sesión</button>
          {DEMO_MODE && (
            <button
              onClick={() => {
                if (confirm('¿Restaurar los datos de prueba? Se perderán los cambios hechos en modo demo.')) {
                  api.resetDemo()
                  location.href = '/'
                }
              }}
            >
              Restaurar datos demo
            </button>
          )}
        </div>
      </aside>
      <main className="adm-main">
        {DEMO_MODE && <div className="adm-demo">Modo demo: los cambios se guardan solo en este navegador. Conecta Supabase para producción (ver docs/SUPABASE.md).</div>}
        <Routes>
          <Route index element={<Dashboard />} />
          <Route path="productos" element={<Products />} />
          <Route path="productos/nuevo" element={<ProductForm />} />
          <Route path="productos/:id" element={<ProductForm />} />
          <Route path="carga-masiva" element={<BulkImport />} />
          <Route path="categorias" element={<Categories />} />
          <Route path="ofertas" element={<OffersAdmin />} />
          <Route path="banners" element={<Banners />} />
          <Route path="videos" element={<Videos />} />
          <Route path="campanas" element={<Campaigns />} />
          <Route path="suscriptores" element={<People />} />
          <Route path="pedidos" element={<Orders />} />
          <Route path="ajustes" element={<SettingsAdmin />} />
        </Routes>
      </main>
    </div>
  )
}
