import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { StoreProvider } from './context/StoreContext'
import { CartProvider } from './context/CartContext'
import { ConsentProvider } from './context/ConsentContext'
import StoreLayout from './components/StoreLayout'
import Home from './pages/Home'
import Collection from './pages/Collection'
import Product from './pages/Product'
import Account from './pages/Account'
import Checkout from './pages/Checkout'
import Offers from './pages/Offers'
import Lookbook from './pages/Lookbook'
import { About, Help, Privacy, CookiesPolicy, Terms, NotFound } from './pages/InfoPages'

// El panel admin se carga en un bundle aparte (no pesa en la tienda)
const AdminApp = lazy(() => import('./admin/AdminApp'))

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <StoreProvider>
          <ConsentProvider>
            <CartProvider>
              <Routes>
                <Route
                  path="/admin/*"
                  element={
                    <Suspense fallback={<div style={{ padding: 20 }}>Cargando panel…</div>}>
                      <AdminApp />
                    </Suspense>
                  }
                />
                <Route element={<StoreLayout />}>
                  <Route index element={<Home />} />
                  <Route path="coleccion/:slug" element={<Collection />} />
                  <Route path="producto/:slug" element={<Product />} />
                  <Route path="ofertas" element={<Offers />} />
                  <Route path="lookbook" element={<Lookbook />} />
                  <Route path="cuenta" element={<Account />} />
                  <Route path="checkout" element={<Checkout />} />
                  <Route path="nosotros" element={<About />} />
                  <Route path="ayuda" element={<Help />} />
                  <Route path="privacidad" element={<Privacy />} />
                  <Route path="cookies" element={<CookiesPolicy />} />
                  <Route path="terminos" element={<Terms />} />
                  <Route path="*" element={<NotFound />} />
                </Route>
              </Routes>
            </CartProvider>
          </ConsentProvider>
        </StoreProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
