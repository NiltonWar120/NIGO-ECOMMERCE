# NIGO — E-commerce streetwear

Tienda de ropa streetwear/juvenil con panel de administración, base de datos Supabase, club de miembros con descuento, ofertas programables, videos administrables, notificaciones por correo, política de cookies y captcha.

Diseño inspirado en el lenguaje visual de estudioniksen.com (blanco/negro, tipografía grotesca, grillas a sangre, hero a pantalla completa, "arma el look", mega menú) con marca, textos y fotos propios.

## Stack

| Pieza | Uso |
|---|---|
| **React 19 + Vite** | Frontend (tienda + admin, el admin se carga en un bundle aparte) |
| **Locomotive Scroll 5.0.0** | Scroll suave global, parallax (`data-scroll-speed`) y animaciones de entrada (`.is-inview`) |
| **Lenis 1.3.17** | Motor de Locomotive 5 + instancia propia para el scroll interno del carrito |
| **Swiper** | Carrusel del hero, carrusel "Recién repuesto", galería móvil del producto |
| **core-js** | Polyfills para navegadores antiguos (`import 'core-js/stable'`) |
| **Supabase** | Postgres, Auth, Storage, Edge Functions |
| **Cloudflare Turnstile** | Captcha |
| **Resend** | Envío de correos (verificación y campañas) |

## Arrancar en local

```powershell
npm install
```
```powershell
npm run dev
```

Abre http://localhost:5173. Sin `.env.local` la tienda corre en **modo demo**: todos los datos de prueba viven en el `localStorage` del navegador, y todo funciona (registro, verificación simulada, carrito, pedidos, admin, carga masiva, campañas simuladas).

**Admin en modo demo:** entra a `/cuenta` con `admin@nigo.demo` / `admin123` y luego a `/admin`. Estas credenciales solo existen en el modo demo. En "Restaurar datos demo" (menú del admin) vuelves a los datos de prueba.

Para pasar a producción con Supabase sigue **[docs/SUPABASE.md](docs/SUPABASE.md)**.

## Qué incluye

**Tienda**
- Portada: hero con video/imagen (carrusel), novedades, "arma el look", llamado con productos, bloque de video a pantalla completa, carrusel de reposiciones, categorías, club de miembros y videos.
- Colección con filtro por talla, orden y vista 2/4/6 columnas. Búsqueda instantánea.
- Ficha de producto con galería, tallas, stock, guía de tallas y precio de miembro.
- Carrito lateral con barra de envío gratis, checkout con captcha.
- Ofertas (públicas y exclusivas para miembros, programadas por fecha) y lookbook de videos.
- Cuenta: registro con correo verificado → descuento automático; preferencias de notificaciones; historial de pedidos.
- Banner de cookies con preferencias por categoría, política de cookies, privacidad y términos.
- Aviso "¿Te avisamos de ofertas?": si acepta, se suscribe por correo (con captcha y doble opt-in).

**Admin (`/admin`)**
- Resumen (ventas, stock bajo, últimos pedidos).
- Prendas: crear/editar con varias imágenes (subir o URL), tallas, colores, etiquetas, stock; acciones en lote; exportar CSV.
- **Carga masiva**: CSV con validación y vista previa (plantilla en `/plantilla-prendas.csv`) + subida de fotos en lote asociadas por nombre de archivo.
- Categorías, Ofertas (%, monto fijo, por categoría o prendas, solo miembros, fechas), Portada (banners con video), Videos.
- Campañas por correo con vista previa, creadas desde una oferta y enviadas a suscriptores confirmados.
- Suscriptores (exportar CSV) y miembros (asignar rol admin), Pedidos (cambiar estado), Ajustes (marca, anuncio, % de miembro, envío).

## Estructura

```
src/
  lib/          api.js (Supabase o demo), pricing.js, seed.js (datos de prueba), config.js
  context/      Auth, Store, Cart, Consent
  components/   Header, Footer, CartDrawer, SearchOverlay, ConsentUI, Captcha, Media, ProductCard…
  pages/        Home, Collection, Product, Checkout, Account, Offers, Lookbook, InfoPages
  admin/        AdminApp, Products, ProductForm, BulkImport, resources, Campaigns, People, Orders…
supabase/
  migrations/   esquema, RLS, triggers, place_order(), storage
  seed.sql      datos de prueba (npm run seed:sql)
  functions/    subscribe, send-campaign
docs/SUPABASE.md
```

## Créditos de contenido de prueba

- Fotos: [Unsplash](https://unsplash.com/license) (uso comercial libre). No se usó Pinterest: sus imágenes tienen derechos de sus autores y no permite enlazarlas.
- Videos: [Pexels](https://www.pexels.com/license/) (uso comercial libre).
- Tipografía: Inter Tight (Google Fonts), en lugar de la tipografía comercial del sitio de referencia.

Reemplaza las fotos y videos de prueba por las de tus propias prendas antes de publicar. Revisa los textos legales con un asesor.
