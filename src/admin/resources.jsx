import { useNavigate } from 'react-router-dom'
import ResourceManager from './ResourceManager'
import { api } from '../lib/api'
import { isOfferLive } from '../lib/pricing'
import { formatDate, img } from '../lib/format'

const Active = (key, on = 'Activo', off = 'Inactivo') => ({
  label: 'Estado',
  render: (r, { toggle }) => (
    <button className={`pill ${r[key] ? 'pill--ok' : 'pill--off'}`} onClick={() => toggle(key)} title="Clic para cambiar">
      {r[key] ? on : off}
    </button>
  ),
})

/* --------------------------- Categorías --------------------------- */
export function Categories() {
  return (
    <ResourceManager
      table="categories"
      title="Categorías"
      description="Secciones de la tienda (aparecen en el menú, filtros y portada)."
      order="sort"
      asc
      defaults={{ sort: 10 }}
      columns={[
        { label: '', render: (r) => <img className="adm-thumb" src={img(r.image_url, 120)} alt="" /> },
        { label: 'Nombre', key: 'name' },
        { label: 'Slug (URL)', render: (r) => `/coleccion/${r.slug}` },
        { label: 'Orden', key: 'sort' },
      ]}
      fields={[
        { name: 'name', label: 'Nombre', required: true },
        { name: 'slug', label: 'Slug', required: true, hint: 'Solo minúsculas y guiones, p. ej. "polerones"' },
        { name: 'sort', label: 'Orden', type: 'number' },
        { name: 'image_url', label: 'Imagen de la categoría', type: 'image' },
      ]}
    />
  )
}

/* ----------------------------- Ofertas ---------------------------- */
export function OffersAdmin() {
  const navigate = useNavigate()
  const status = (o) => {
    if (!o.is_active) return ['Pausada', 'off']
    if (o.starts_at && new Date(o.starts_at) > new Date()) return ['Programada', 'warn']
    if (o.ends_at && new Date(o.ends_at) < new Date()) return ['Finalizada', 'off']
    return isOfferLive(o) ? ['Publicada', 'ok'] : ['—', '']
  }
  return (
    <ResourceManager
      table="offers"
      title="Ofertas"
      description="Descuentos por % o monto fijo, para toda la tienda, una categoría o prendas puntuales. Puedes programarlas por fecha y hacerlas exclusivas para miembros."
      defaults={{ discount_type: 'percent', discount_value: 10, scope: 'all', product_ids: [], members_only: false, is_active: true }}
      columns={[
        { label: '', render: (r) => r.banner_url && <img className="adm-thumb adm-thumb--wide" src={img(r.banner_url, 200)} alt="" /> },
        { label: 'Oferta', render: (r) => <b>{r.title}</b> },
        { label: 'Descuento', render: (r) => (r.discount_type === 'percent' ? `${Number(r.discount_value)}%` : `S/ ${Number(r.discount_value)}`) },
        {
          label: 'Aplica a',
          render: (r, { store }) =>
            r.scope === 'all' ? 'Toda la tienda' : r.scope === 'category' ? store.categoryById(r.category_id)?.name : `${r.product_ids?.length || 0} prendas`,
        },
        { label: 'Público', render: (r) => (r.members_only ? <span className="pill pill--accent">Solo miembros</span> : 'Todos') },
        { label: 'Vigencia', render: (r) => `${formatDate(r.starts_at)} → ${formatDate(r.ends_at)}` },
        {
          label: 'Estado',
          render: (r, { toggle }) => {
            const [t, c] = status(r)
            return (
              <button className={`pill pill--${c}`} onClick={() => toggle('is_active')} title="Clic para publicar/pausar">
                {t}
              </button>
            )
          },
        },
      ]}
      extraActions={(r) => (
        <button
          className="adm-btn adm-btn--ghost adm-btn--sm"
          style={{ marginRight: 4 }}
          onClick={async () => {
            await api.insert('campaigns', {
              subject: r.title,
              preheader: r.description,
              body_html: `<h1>${r.title}</h1><p>${r.description || ''}</p>`,
              offer_id: r.id,
              cta_label: 'Ver oferta',
              cta_url: '/ofertas',
              status: 'draft',
              recipients_count: 0,
            })
            navigate('/admin/campanas')
          }}
        >
          Crear campaña
        </button>
      )}
      fields={[
        { name: 'title', label: 'Título', required: true },
        { name: 'is_active', label: 'Publicada (visible en la tienda)', type: 'checkbox' },
        { name: 'description', label: 'Descripción', type: 'textarea', full: true, rows: 2 },
        {
          name: 'discount_type',
          label: 'Tipo de descuento',
          type: 'select',
          options: [
            ['percent', 'Porcentaje (%)'],
            ['fixed', 'Monto fijo (S/)'],
          ],
        },
        { name: 'discount_value', label: 'Valor', type: 'number', required: true },
        {
          name: 'scope',
          label: 'Aplica a',
          type: 'select',
          options: [
            ['all', 'Toda la tienda'],
            ['category', 'Una categoría'],
            ['products', 'Prendas específicas'],
          ],
        },
        { name: 'category_id', label: 'Categoría', type: 'category', showIf: (r) => r.scope === 'category' },
        { name: 'product_ids', label: 'Prendas', type: 'products', showIf: (r) => r.scope === 'products' },
        { name: 'members_only', label: 'Exclusiva para miembros verificados', type: 'checkbox' },
        { name: 'starts_at', label: 'Empieza', type: 'datetime' },
        { name: 'ends_at', label: 'Termina', type: 'datetime' },
        { name: 'banner_url', label: 'Banner de la oferta', type: 'image', hint: 'Horizontal, mínimo 1800 px de ancho' },
      ]}
    />
  )
}

/* ------------------------ Banners de portada ----------------------- */
const PLACEMENTS = [
  ['hero', 'Hero (carrusel principal)'],
  ['look', 'Arma el look'],
  ['callout', 'Llamado con productos'],
  ['feature', 'Bloque a pantalla completa'],
]
export function Banners() {
  return (
    <ResourceManager
      table="banners"
      title="Portada"
      description="Bloques de la página de inicio. Cada uno puede llevar imagen o video. Si hay varios 'Hero', se muestran como carrusel."
      order="sort"
      asc
      defaults={{ placement: 'hero', is_active: true, sort: 1 }}
      columns={[
        { label: '', render: (r) => <img className="adm-thumb adm-thumb--wide" src={img(r.image_url, 200)} alt="" /> },
        { label: 'Ubicación', render: (r) => PLACEMENTS.find((p) => p[0] === r.placement)?.[1] },
        { label: 'Título', key: 'title' },
        { label: 'Video', render: (r) => (r.video_url ? '▶ Sí' : '—') },
        { label: 'Orden', key: 'sort' },
        Active('is_active', 'Visible', 'Oculto'),
      ]}
      fields={[
        { name: 'placement', label: 'Ubicación', type: 'select', options: PLACEMENTS },
        { name: 'sort', label: 'Orden', type: 'number' },
        { name: 'title', label: 'Título' },
        { name: 'subtitle', label: 'Subtítulo' },
        { name: 'cta_label', label: 'Texto del botón' },
        { name: 'cta_url', label: 'Enlace del botón', placeholder: '/coleccion/polerones' },
        { name: 'image_url', label: 'Imagen (o póster del video)', type: 'image' },
        { name: 'video_url', label: 'Video (opcional, reemplaza la imagen)', type: 'video', hint: 'MP4 horizontal, ideal < 10 MB, sin audio' },
        { name: 'is_active', label: 'Visible', type: 'checkbox' },
      ]}
    />
  )
}

/* ------------------------------ Videos ----------------------------- */
export function Videos() {
  return (
    <ResourceManager
      table="videos"
      title="Videos"
      description="Videos del Lookbook. Marca 'Mostrar en inicio' para que aparezcan en la sección 'En movimiento'."
      order="sort"
      asc
      defaults={{ orientation: 'landscape', is_active: true, show_on_home: false, sort: 10 }}
      columns={[
        { label: '', render: (r) => <img className="adm-thumb adm-thumb--wide" src={img(r.poster_url, 200)} alt="" /> },
        { label: 'Título', render: (r) => <b>{r.title}</b> },
        { label: 'Subtítulo', key: 'subtitle' },
        { label: 'Formato', render: (r) => (r.orientation === 'portrait' ? 'Vertical' : 'Horizontal') },
        { label: 'Inicio', render: (r, { toggle }) => <button className={`pill ${r.show_on_home ? 'pill--accent' : ''}`} onClick={() => toggle('show_on_home')}>{r.show_on_home ? 'En inicio' : 'No'}</button> },
        Active('is_active', 'Publicado', 'Oculto'),
      ]}
      fields={[
        { name: 'title', label: 'Título', required: true },
        { name: 'subtitle', label: 'Subtítulo' },
        { name: 'video_url', label: 'Video', type: 'video', hint: 'MP4 (H.264). Vertical 9:16 o horizontal 16:9.' },
        { name: 'poster_url', label: 'Póster (imagen de portada)', type: 'image' },
        {
          name: 'orientation',
          label: 'Formato',
          type: 'select',
          options: [
            ['landscape', 'Horizontal'],
            ['portrait', 'Vertical'],
          ],
        },
        { name: 'sort', label: 'Orden', type: 'number' },
        { name: 'show_on_home', label: 'Mostrar en inicio', type: 'checkbox' },
        { name: 'is_active', label: 'Publicado', type: 'checkbox' },
      ]}
    />
  )
}
