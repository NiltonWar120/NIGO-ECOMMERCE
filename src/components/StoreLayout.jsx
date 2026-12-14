import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation, useSearchParams } from 'react-router-dom'
import LocomotiveScroll from 'locomotive-scroll'
import Header from './Header'
import Footer from './Footer'
import CartDrawer from './CartDrawer'
import SearchOverlay from './SearchOverlay'
import { CookieBanner, NotificationPrompt } from './ConsentUI'
import { useStore } from '../context/StoreContext'
import { DEMO_MODE } from '../lib/config'

// Locomotive Scroll v5 (construido sobre Lenis): scroll suave global,
// parallax con data-scroll-speed y clase .is-inview para animaciones de entrada.
// Las páginas que cargan contenido asíncrono llaman refreshScroll() para que
// Locomotive vuelva a detectar los nuevos [data-scroll].
export const refreshScroll = () => window.dispatchEvent(new Event('loco:refresh'))

function useLocomotive(deps, keepPositionRef) {
  useEffect(() => {
    if (!keepPositionRef.current) window.scrollTo(0, 0)
    keepPositionRef.current = false
    let loco
    // esperamos un frame para que React pinte los nodos [data-scroll]
    const id = requestAnimationFrame(() => {
      loco = new LocomotiveScroll({ lenisOptions: { lerp: 0.09, smoothWheel: true } })
      window.__loco = loco
    })
    return () => {
      cancelAnimationFrame(id)
      loco?.destroy()
      window.__loco = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}

// Mensajes al volver de los enlaces de correo (función "subscribe")
const SUB_MESSAGES = {
  confirmada: 'Suscripción confirmada. Te avisaremos de cada oferta y campaña.',
  baja: 'Listo, ya no recibirás nuestros correos de ofertas.',
  error: 'El enlace no es válido o ya expiró.',
}

function SubscriptionNotice() {
  const [params, setParams] = useSearchParams()
  const [msg] = useState(() => SUB_MESSAGES[params.get('suscripcion')] || '')
  useEffect(() => {
    if (!params.has('suscripcion')) return
    const next = new URLSearchParams(params)
    next.delete('suscripcion')
    setParams(next, { replace: true })
  }, [params, setParams])
  const [open, setOpen] = useState(true)
  useEffect(() => {
    if (!msg) return
    const t = setTimeout(() => setOpen(false), 7000)
    return () => clearTimeout(t)
  }, [msg])
  if (!msg || !open) return null
  return (
    <div className="sub-notice" role="status" onClick={() => setOpen(false)}>
      {msg}
    </div>
  )
}

export default function StoreLayout() {
  const { pathname, hash } = useLocation()
  const { loading } = useStore()
  const [search, setSearch] = useState(false)
  const [tick, setTick] = useState(0)
  const keepPositionRef = useRef(false)
  useEffect(() => {
    const onRefresh = () => {
      keepPositionRef.current = true
      setTick((t) => t + 1)
    }
    window.addEventListener('loco:refresh', onRefresh)
    return () => window.removeEventListener('loco:refresh', onRefresh)
  }, [])
  useLocomotive([pathname, loading, tick], keepPositionRef)

  // anclas tipo /ayuda#envios
  useEffect(() => {
    if (!hash || loading) return
    const t = setTimeout(() => {
      const el = document.querySelector(hash)
      if (el) window.__loco?.scrollTo(el, { offset: -60 })
    }, 300)
    return () => clearTimeout(t)
  }, [hash, loading, pathname])

  return (
    <>
      <Header onSearch={() => setSearch(true)} />
      <main>
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
      <SearchOverlay open={search} onClose={() => setSearch(false)} />
      <CookieBanner />
      <NotificationPrompt />
      <SubscriptionNotice />
      {DEMO_MODE && <span className="demo-flag">Modo demo · datos locales</span>}
    </>
  )
}
