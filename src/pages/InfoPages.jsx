import { Link } from 'react-router-dom'
import { useStore } from '../context/StoreContext'
import { useConsent } from '../context/ConsentContext'
import './InfoPages.css'

// Textos de ejemplo: revísalos con tu asesor legal antes de publicar.
function TextPage({ kicker, title, children }) {
  return (
    <article className="textpage">
      <div className="textpage__head">
        <p className="t-xs">{kicker}</p>
        <h1 className="t-display">{title}</h1>
      </div>
      <div className="textpage__body">{children}</div>
    </article>
  )
}

const useBrand = () => {
  const { settings } = useStore()
  return { brand: settings?.brand_name || 'NIGO', email: settings?.contact_email || 'hola@tutienda.pe' }
}

export function About() {
  const { brand } = useBrand()
  return (
    <TextPage kicker="Nosotros" title="Hecho en la calle">
      <p className="lead">
        {brand} es una marca independiente de streetwear para una generación que se viste como vive: cómoda, ruidosa y sin pedir permiso.
      </p>
      <p>
        Diseñamos cortes amplios, telas pesadas y básicos que aguantan el uso diario. Producimos en lotes pequeños para no sobreproducir y reponemos
        lo que ustedes más usan.
      </p>
      <p>Cada drop nace en las calles, los skateparks y las noches de la ciudad. Este es nuestro uniforme.</p>
      <Link className="btn" to="/coleccion/todo">
        Ver la tienda
      </Link>
    </TextPage>
  )
}

export function Help() {
  const { email } = useBrand()
  const { settings } = useStore()
  return (
    <TextPage kicker="Ayuda" title="Preguntas frecuentes">
      <h2 id="envios">Envíos</h2>
      <p>Lima Metropolitana: 1 a 3 días hábiles. Provincias: 3 a 7 días hábiles vía courier. Envío gratis desde S/ {settings?.free_shipping_threshold ?? 250}; si no, la tarifa plana es S/ {settings?.shipping_flat_rate ?? 15}.</p>
      <h2 id="cambios">Cambios y devoluciones</h2>
      <p>Tienes 30 días desde que recibes tu pedido para cambiar talla o modelo. La prenda debe estar sin uso y con etiquetas. Escríbenos con tu número de pedido.</p>
      <h2 id="tallas">Guía de tallas</h2>
      <p>Nuestros cortes son oversize. Si prefieres un calce regular, elige una talla menos. Cada ficha de producto tiene su tabla de medidas.</p>
      <h2 id="miembros">Club de miembros</h2>
      <p>Regístrate y verifica tu correo para obtener {settings?.member_discount_percent ?? 10}% de descuento extra en todo y ofertas exclusivas. El descuento se aplica solo al iniciar sesión.</p>
      <h2 id="contacto">Contacto</h2>
      <p>
        Escríbenos a <a className="underline" href={`mailto:${email}`}>{email}</a>. Respondemos de lunes a sábado de 9:00 a 18:00.
      </p>
    </TextPage>
  )
}

export function Privacy() {
  const { brand, email } = useBrand()
  return (
    <TextPage kicker="Legal" title="Política de privacidad">
      <p>
        {brand} trata tus datos personales conforme a la Ley N.° 29733, Ley de Protección de Datos Personales, y su reglamento.
      </p>
      <h2>Qué datos recogemos</h2>
      <p>Nombre, correo, teléfono y dirección de envío cuando compras o creas una cuenta; tu correo si aceptas recibir notificaciones; y datos técnicos de navegación según tus preferencias de cookies.</p>
      <h2>Para qué los usamos</h2>
      <p>Para procesar pedidos, gestionar tu cuenta de miembro y aplicar descuentos, enviarte ofertas y campañas solo si lo aceptaste, y prevenir fraude (captcha).</p>
      <h2>Tus derechos</h2>
      <p>
        Puedes acceder, rectificar, cancelar u oponerte al tratamiento de tus datos (derechos ARCO) escribiendo a {email}. Puedes darte de baja de los correos con el enlace incluido en cada envío o desde tu cuenta.
      </p>
      <h2>Proveedores</h2>
      <p>Usamos Supabase (base de datos y autenticación), Resend (envío de correos) y Cloudflare Turnstile (captcha), que actúan como encargados del tratamiento.</p>
    </TextPage>
  )
}

export function CookiesPolicy() {
  const { setPrefsOpen } = useConsent()
  return (
    <TextPage kicker="Legal" title="Política de cookies">
      <p className="lead">Una cookie es un pequeño archivo que el sitio guarda en tu navegador. Aquí te contamos cuáles usamos y cómo controlarlas.</p>
      <table className="cookie-table">
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Tipo</th>
            <th>Finalidad</th>
            <th>Duración</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>nigo_cart</td>
            <td>Necesaria</td>
            <td>Guardar tu carrito</td>
            <td>Persistente</td>
          </tr>
          <tr>
            <td>sb-*-auth-token</td>
            <td>Necesaria</td>
            <td>Mantener tu sesión iniciada</td>
            <td>Sesión / 1 semana</td>
          </tr>
          <tr>
            <td>nigo_cookie_consent_v1</td>
            <td>Necesaria</td>
            <td>Recordar tu elección de cookies</td>
            <td>12 meses</td>
          </tr>
          <tr>
            <td>nigo_notify_choice_v1</td>
            <td>Necesaria</td>
            <td>Recordar si aceptaste las notificaciones</td>
            <td>12 meses</td>
          </tr>
          <tr>
            <td>cf_* (Cloudflare)</td>
            <td>Necesaria</td>
            <td>Captcha y protección contra bots</td>
            <td>Sesión</td>
          </tr>
          <tr>
            <td>_ga, _ga_*</td>
            <td>Analítica</td>
            <td>Estadísticas de uso (solo si aceptas)</td>
            <td>2 años</td>
          </tr>
          <tr>
            <td>_fbp</td>
            <td>Marketing</td>
            <td>Publicidad personalizada (solo si aceptas)</td>
            <td>3 meses</td>
          </tr>
        </tbody>
      </table>
      <p>Puedes cambiar tu elección en cualquier momento.</p>
      <button className="btn" onClick={() => setPrefsOpen(true)}>
        Configurar cookies
      </button>
    </TextPage>
  )
}

export function Terms() {
  const { brand } = useBrand()
  return (
    <TextPage kicker="Legal" title="Términos y condiciones">
      <p>Al comprar en {brand} aceptas estos términos. Los precios están en soles e incluyen IGV.</p>
      <h2>Ofertas y descuentos</h2>
      <p>Las ofertas son válidas en las fechas indicadas y hasta agotar stock. El descuento de miembro aplica solo a cuentas con correo verificado y se suma a la oferta vigente. El precio final se calcula al confirmar el pedido.</p>
      <h2>Pedidos</h2>
      <p>Un pedido se confirma al recibir el pago. Podemos cancelar pedidos con errores de precio evidentes o sospecha de fraude, reembolsando el importe pagado.</p>
      <h2>Libro de reclamaciones</h2>
      <p>Conforme al Código de Protección y Defensa del Consumidor, contamos con un Libro de Reclamaciones virtual.</p>
    </TextPage>
  )
}

export function NotFound() {
  return (
    <TextPage kicker="404" title="Esta página se fue de drop">
      <Link className="btn" to="/">
        Volver al inicio
      </Link>
    </TextPage>
  )
}
