# Backend con Supabase — paso a paso

Supabase te da, en un solo servicio, todo lo que la tienda necesita:

| Necesidad de la tienda | Pieza de Supabase | Dónde está en este proyecto |
|---|---|---|
| Base de datos (prendas, ofertas, videos, pedidos…) | Postgres | `supabase/migrations/20261212000000_schema.sql` |
| Registro de miembros con correo verificado | Auth (email + confirmación) | `src/lib/api.js` → `auth.signUp / signIn` |
| Panel admin protegido | RLS + `profiles.role = 'admin'` | políticas al final del SQL |
| Subir imágenes y videos | Storage (bucket `media`) | `api.upload()` |
| Precios/descuentos imposibles de manipular | Función SQL `place_order()` | calcula el total en el servidor |
| Captcha | Auth Captcha (Turnstile) + Edge Function | `Captcha.jsx`, `functions/subscribe` |
| Correos de ofertas/campañas | Edge Functions + Resend | `functions/send-campaign` |

```
Navegador (React + Vite)
   │  supabase-js (clave pública "anon")
   ▼
Supabase ── Auth ──────────── correo de verificación (SMTP Resend)
   ├── Postgres + RLS ─────── catálogo público, admin escribe
   ├── Storage "media" ────── fotos y videos subidos desde el admin
   └── Edge Functions
        ├── subscribe ─────── valida captcha → guarda suscriptor → correo de confirmación
        └── send-campaign ─── (solo admin) envía la campaña a suscriptores confirmados
```

---

## 1. Crear el proyecto

1. Entra a https://supabase.com → **New project**.
2. Región: **South America (São Paulo)** — la más cercana a Perú.
3. Guarda la contraseña de la base de datos en tu gestor de contraseñas.
4. En **Project Settings → API** copia `Project URL` y la clave `anon public`.
5. En la raíz del proyecto crea `.env.local` (a partir de `.env.example`):

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

> La clave `anon` es pública por diseño (va en el navegador). La seguridad la dan las políticas RLS.
> La clave `service_role` **nunca** va en el frontend: solo la usan las Edge Functions (Supabase la inyecta sola).

## 2. Crear las tablas y cargar los datos de prueba

**Opción A — desde el panel (más simple):**
1. **SQL Editor → New query** → pega todo `supabase/migrations/20261212000000_schema.sql` → **Run**.
2. Nueva query → pega `supabase/seed.sql` → **Run** (30 prendas, 5 categorías, 3 ofertas, banners y 5 videos).

**Opción B — con la CLI:**
```powershell
npx supabase login
npx supabase link --project-ref TU_REF
npx supabase db push --remote --include-seed
```
(`--include-seed` también carga `supabase/seed.sql`). La configuración de la CLI está en `supabase/config.jsonc`.

> `seed.sql` se genera desde `src/lib/seed.js` con `npm run seed:sql` (los mismos datos del modo demo).

## 3. Autenticación y correo verificado

1. **Authentication → Providers → Email**: activo, con **Confirm email = ON**. Así nadie puede iniciar sesión sin verificar el correo, y `is_verified_member()` en SQL solo da el descuento a correos confirmados.
2. **Authentication → URL Configuration**:
   - Site URL: `http://localhost:5173` (luego tu dominio).
   - Redirect URLs: `http://localhost:5173/**` y `https://tudominio.pe/**`.
3. **Authentication → Emails → SMTP Settings**: el SMTP incluido de Supabase solo sirve para pruebas (muy pocos correos por hora). Configura **Resend**:
   - Host `smtp.resend.com`, puerto `465`, usuario `resend`, contraseña = tu API key de Resend.
   - Remitente: `no-reply@tudominio.pe` (debes verificar el dominio en Resend).
4. **Authentication → Emails → Templates**: traduce al español "Confirm signup" y "Reset password".

## 4. Captcha (Cloudflare Turnstile, gratis)

1. En https://dash.cloudflare.com → **Turnstile → Add widget**, dominio `localhost` + tu dominio.
2. Copia la **Site key** a `.env.local` → `VITE_TURNSTILE_SITE_KEY`.
3. Supabase → **Authentication → Attack Protection → Enable Captcha protection** → proveedor **Turnstile** → pega la **Secret key**. Desde ese momento registro, login y "olvidé mi contraseña" exigen captcha válido.
4. La misma secret key va como secreto de las funciones (paso 5) para proteger el formulario de notificaciones.

## 5. Edge Functions (notificaciones por correo)

Crea una cuenta en https://resend.com (3.000 correos/mes gratis), verifica tu dominio y genera una API key. Luego:

```powershell
npx supabase secrets set RESEND_API_KEY=re_xxx FROM_EMAIL="NIGO <ofertas@tudominio.pe>" SITE_URL=https://tudominio.pe TURNSTILE_SECRET_KEY=0x4AAA...
```
```powershell
npx supabase functions deploy subscribe send-campaign --use-api
```

- `--use-api` empaqueta las funciones en los servidores de Supabase (no necesita Docker).
- `subscribe` no exige JWT (lo indica `supabase/config.jsonc`) porque la usan visitantes sin cuenta y los enlaces "confirmar" / "darse de baja" de los correos.
- `send-campaign` exige sesión y comprueba que el usuario sea admin.

**Flujo de notificaciones**
1. El sitio muestra el aviso "¿Te avisamos de ofertas y drops?" (después de decidir sobre cookies).
2. Si acepta: correo + casilla de consentimiento + captcha → `subscribe` → correo de confirmación (doble opt-in).
3. Al confirmar, queda `confirmed = true`. Los miembros que marcan la casilla al registrarse quedan confirmados al verificar su cuenta (trigger `handle_user_confirmed`).
4. En **Admin → Ofertas → "Crear campaña"** se genera un borrador; en **Campañas → Enviar** se manda a todos los confirmados, cada correo con su enlace de baja.

## 6. Crear tu usuario administrador

1. Regístrate en la tienda (`/cuenta`) y verifica tu correo.
2. En el SQL Editor:
```sql
update public.profiles set role = 'admin' where email = 'tu-correo@dominio.pe';
```
3. Entra a `/admin`. Desde **Suscriptores y miembros** puedes dar rol admin a otras personas.

## 7. Publicar la tienda

- **Vercel**: importa el repo, framework Vite, agrega las 3 variables `VITE_*`. `vercel.json` ya redirige las rutas al `index.html`.
- **Netlify**: igual; `public/_redirects` ya está incluido.
- Agrega el dominio final en: Supabase (Site URL y Redirect URLs), Turnstile (dominios) y `SITE_URL` de las funciones.

## Seguridad: qué protege cada cosa

- **RLS**: cualquiera lee el catálogo publicado; solo `role = 'admin'` escribe. Un usuario no puede cambiarse el rol (trigger `protect_profile_role`).
- **Pedidos**: el navegador solo envía `product_id`, talla y cantidad. `place_order()` busca el precio real, aplica la mejor oferta vigente y el % de miembro solo si el correo está verificado, descuenta stock y guarda el pedido.
- **Suscriptores**: la tabla no es accesible desde el navegador; las altas pasan por la función con captcha.
- **Storage**: lectura pública, subida/borrado solo admin.

## Próximos pasos recomendados

- Pasarela de pago peruana (Culqi, Mercado Pago o Izipay): crear el cargo en una Edge Function y marcar el pedido como `pagado` vía webhook.
- Correo de confirmación de pedido (otra Edge Function con Resend, disparada tras `place_order`).
- Analítica (GA4 / Meta Pixel) cargada **solo** si `cookies.analytics` / `cookies.marketing` es `true` (ver `ConsentContext`).
