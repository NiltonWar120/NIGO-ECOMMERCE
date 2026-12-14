// Datos de prueba (streetwear / ropa juvenil).
// Imágenes: Unsplash (licencia Unsplash, uso comercial libre).
// Videos: Pexels (licencia Pexels, uso comercial libre).
// Este mismo archivo genera supabase/seed.sql (npm run seed:sql).

const U = (id) => `https://images.unsplash.com/photo-${id}`
const uuid = (prefix, n) => `00000000-0000-4000-${prefix}-${String(n).padStart(12, '0')}`
const daysFromNow = (d) => new Date(Date.now() + d * 86400000).toISOString()

export const categories = [
  { id: uuid('a000', 1), name: 'Casacas', slug: 'casacas', sort: 1, image_url: U('1523398002811-999ca8dec234') },
  { id: uuid('a000', 2), name: 'Polerones', slug: 'polerones', sort: 2, image_url: U('1576775068951-d4983d253497') },
  { id: uuid('a000', 3), name: 'Polos', slug: 'polos', sort: 3, image_url: U('1780566759827-b3314b9fc55e') },
  { id: uuid('a000', 4), name: 'Pantalones', slug: 'pantalones', sort: 4, image_url: U('1766575696324-5b65330f23c2') },
  { id: uuid('a000', 5), name: 'Accesorios', slug: 'accesorios', sort: 5, image_url: U('1581932930148-a5fba5ff8a40') },
]
const cat = (slug) => categories.find((c) => c.slug === slug).id

const SIZES = ['S', 'M', 'L', 'XL']
const p = (n, name, catSlug, price, images, extra = {}) => ({
  id: uuid('b000', n),
  name,
  slug: name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, ''),
  category_id: cat(catSlug),
  price,
  compare_at_price: null,
  images: images.map(U),
  sizes: catSlug === 'accesorios' ? ['Única'] : SIZES,
  colors: [],
  stock: 10 + ((n * 7) % 25),
  badge: null,
  tags: [],
  is_published: true,
  is_featured: false,
  is_new: false,
  material_care:
    'Algodón peinado 100% de 420 g/m². Lavar a máquina en frío, del revés. No usar secadora. Planchar a baja temperatura sin tocar los estampados.',
  created_at: daysFromNow(-n),
  ...extra,
})

const D = {
  puffer: 'Silueta boxy con relleno térmico de alto volumen, cuello alto y bolsillos frontales con cierre. Pensada para las noches frías de la ciudad.',
  hoodie: 'Polerón de felpa pesada con capucha doble, hombro caído y puños acanalados. Corte oversize: si prefieres un calce regular, pide una talla menos.',
  tee: 'Polo de algodón grueso con cuello acanalado reforzado y corte boxy. Lavado enzimático para un tacto suave desde el primer uso.',
  pants: 'Pantalón de pierna amplia con bolsillos cargo laterales, cintura ajustable con cordón y bastas con stopper para cambiar la caída.',
  acc: 'Accesorio de punto con doblez ancho y etiqueta bordada. Talla única que se adapta a todo tipo de cabeza.',
}

export const products = [
  // Casacas
  p(1, 'Puffer Boxy Negro', 'casacas', 389, ['1769689387719-f11faac08cbe', '1769689388217-c3c8fec7099d'], { badge: 'BESTSELLER', is_featured: true, description: D.puffer }),
  p(2, 'Casaca Acolchada Utility', 'casacas', 349, ['1769689387681-42b8a41fa2de', '1769689387719-f11faac08cbe'], { description: D.puffer, is_featured: true }),
  p(3, 'Bomber Rojo Varsity', 'casacas', 299, ['1608113562252-b320e7628e17'], { badge: 'NUEVO', is_new: true, description: 'Bomber con forro acolchado, cuello y puños de rib en contraste y bolsillos de ojal. Un clásico universitario reinterpretado en clave urbana.' }),
  p(4, 'Windbreaker Zip Negro', 'casacas', 259, ['1614031679232-0dae776a72ee'], { description: 'Cortavientos repelente al agua con cierre frontal completo, capucha guardable en el cuello y ajustes elásticos.', is_featured: true }),
  p(5, 'Puffer Cropped Mujer', 'casacas', 329, ['1611025504703-8c143abe6996', '1614079290101-0c2181ac8ea3'], { badge: 'BESTSELLER', description: D.puffer, is_featured: true }),
  p(6, 'Casaca Color Block', 'casacas', 279, ['1613422448762-c13f05ae758a'], { compare_at_price: 329, description: 'Casaca ligera con paneles en contraste naranja y negro, cierre metálico y forro de malla transpirable.' }),
  p(7, 'Casaca Rain Amarilla', 'casacas', 239, ['1548624313-0396c75e4b1a'], { description: 'Impermeable de nylon con costuras selladas, capucha amplia y bolsillos de parche. Perfecta para la garúa limeña.' }),
  // Polerones
  p(8, 'Polerón Boxy Gris Melange', 'polerones', 189, ['1564557287817-3785e38ec1f5', '1611817757591-c3f345024273'], { badge: 'BESTSELLER', description: D.hoodie, is_featured: true }),
  p(9, 'Polerón Heavy Blanco', 'polerones', 199, ['1615397587950-3cbb55f95b77', '1773864930485-affd6039a939'], { badge: 'NUEVO', is_new: true, description: D.hoodie, is_featured: true }),
  p(10, 'Polerón Oversize Negro', 'polerones', 189, ['1619708443838-df616a72bb74', '1618924250113-e162305ac8cd'], { description: D.hoodie, is_featured: true }),
  p(11, 'Polerón Two-Tone', 'polerones', 209, ['1595175131454-8eba9a7e1997', '1614214191247-5b2d3a734f1b'], { badge: 'REPUESTO', description: D.hoodie }),
  p(12, 'Polerón Café Tostado', 'polerones', 199, ['1578768079052-aa76e52ff62e'], { description: D.hoodie, is_new: true }),
  p(13, 'Hoodie Utility Verde', 'polerones', 219, ['1565978771542-0db9ab9ad3de'], { badge: 'REPUESTO', description: D.hoodie }),
  p(14, 'Polerón Off-White Mujer', 'polerones', 179, ['1508216310976-c518daae0cdc'], { description: D.hoodie, is_new: true }),
  // Polos
  p(15, 'Polo Heavy Blanco', 'polos', 79, ['1627225924765-552d49cf47ad', '1627225793904-a2f900a6e4cf'], { badge: 'BESTSELLER', description: D.tee, is_featured: true }),
  p(16, 'Polo Boxy Crudo', 'polos', 85, ['1593278641722-49b1047ede21'], { description: D.tee }),
  p(17, 'Polo Oversize Mujer', 'polos', 89, ['1780566759823-6ab515d86760', '1780566759999-4dbaa4218959'], { badge: 'NUEVO', is_new: true, description: D.tee, is_featured: true }),
  p(18, 'Polo Gráfico Negro', 'polos', 99, ['1775817104298-522393e1d72b'], { description: D.tee, is_new: true }),
  p(19, 'Polo Tie-Dye', 'polos', 95, ['1780565595413-16c7bc95af74'], { compare_at_price: 119, description: D.tee }),
  // Pantalones
  p(20, 'Cargo Parachute Negro', 'pantalones', 179, ['1766575696324-5b65330f23c2', '1584302052177-2e90841dad6a'], { badge: 'BESTSELLER', description: D.pants, is_featured: true }),
  p(21, 'Cargo Beige Wide', 'pantalones', 169, ['1791987936864-dbdc75123db5'], { description: D.pants, badge: 'REPUESTO' }),
  p(22, 'Jogger Balloon Gris', 'pantalones', 149, ['1789110520495-8f1b8545c0ff'], { description: D.pants }),
  p(23, 'Cargo Lavanda', 'pantalones', 169, ['1789110520465-efc5ff05c95e'], { badge: 'NUEVO', is_new: true, description: D.pants }),
  p(24, 'Cargo Mujer Rayas', 'pantalones', 159, ['1789110853303-b90571472139'], { description: D.pants, is_new: true }),
  p(25, 'Pantalón Wide Rosa', 'pantalones', 159, ['1594633312681-425c7b97ccd1'], { description: D.pants }),
  // Accesorios
  p(26, 'Beanie Rib Azul', 'accesorios', 59, ['1571864838730-8388a3d6817c'], { description: D.acc, badge: 'REPUESTO' }),
  p(27, 'Beanie Crema', 'accesorios', 59, ['1595501817643-829c7c5db0bb', '1595501818143-e06dc095bc5c'], { description: D.acc, is_featured: true }),
  p(28, 'Beanie Carbón', 'accesorios', 59, ['1642667226859-a2d0f9e74a21'], { description: D.acc }),
  p(29, 'Gorra 6 Paneles Denim', 'accesorios', 69, ['1581932930148-a5fba5ff8a40', '1606029043427-59c8822cfdf6'], { description: 'Gorra de seis paneles en denim lavado, visera curva y cierre metálico ajustable.' }),
  p(30, 'Beanie Bicolor', 'accesorios', 65, ['1580390058870-56b3920b2c72'], { description: D.acc, stock: 0 }),
]

export const offers = [
  {
    id: uuid('c000', 1),
    title: 'Semana del Frío',
    description: '20% en todas las casacas. Solo por tiempo limitado.',
    discount_type: 'percent',
    discount_value: 20,
    scope: 'category',
    category_id: cat('casacas'),
    product_ids: [],
    members_only: false,
    banner_url: U('1768492263063-b980dc76e582'),
    starts_at: daysFromNow(-2),
    ends_at: daysFromNow(12),
    is_active: true,
    created_at: daysFromNow(-2),
  },
  {
    id: uuid('c000', 2),
    title: 'Drop exclusivo miembros',
    description: '15% extra en polerones para miembros registrados con correo verificado.',
    discount_type: 'percent',
    discount_value: 15,
    scope: 'category',
    category_id: cat('polerones'),
    product_ids: [],
    members_only: true,
    banner_url: U('1730724619953-f3682dad2403'),
    starts_at: daysFromNow(-1),
    ends_at: daysFromNow(20),
    is_active: true,
    created_at: daysFromNow(-1),
  },
  {
    id: uuid('c000', 3),
    title: 'Accesorios a S/ 10 menos',
    description: 'Descuento fijo en gorros y gorras. Se activa la próxima semana.',
    discount_type: 'fixed',
    discount_value: 10,
    scope: 'category',
    category_id: cat('accesorios'),
    product_ids: [],
    members_only: false,
    banner_url: U('1574427797991-b086946fa9e7'),
    starts_at: daysFromNow(7),
    ends_at: daysFromNow(21),
    is_active: true,
    created_at: daysFromNow(0),
  },
]

const PX = (id, file) => `https://videos.pexels.com/video-files/${id}/${file}`
const PXP = (id) => `https://images.pexels.com/videos/${id}/pexels-photo-${id}.jpeg?auto=compress&w=1600`

// Bloques de portada (hero y llamados): imagen o video, administrables
export const banners = [
  {
    id: uuid('d000', 1),
    placement: 'hero',
    title: "Invierno Urbano '26",
    subtitle: 'La colección completa ya está disponible.',
    image_url: PXP(10378788),
    video_url: PX(10378788, '10378788-hd_2048_1080_25fps.mp4'),
    cta_label: 'Ver novedades',
    cta_url: '/coleccion/novedades',
    sort: 1,
    is_active: true,
  },
  {
    id: uuid('d000', 2),
    placement: 'hero',
    title: 'Cargo Season',
    subtitle: 'Pierna amplia, bolsillos de sobra.',
    image_url: U('1635650804060-bb009bcb2ea5'),
    video_url: null,
    cta_label: 'Ver pantalones',
    cta_url: '/coleccion/pantalones',
    sort: 2,
    is_active: true,
  },
  {
    id: uuid('d000', 3),
    placement: 'look',
    title: 'Arma el look',
    subtitle: 'Mateo mide 1.80 m y usa talla L en tops y M en pantalones.',
    image_url: U('1660486044177-45cd45bb5e99'),
    video_url: null,
    cta_label: 'Ver colección',
    cta_url: '/coleccion/todo',
    sort: 1,
    is_active: true,
  },
  {
    id: uuid('d000', 4),
    placement: 'callout',
    title: 'Se viene el frío…',
    subtitle: 'Puffers y casacas con relleno térmico para las noches de la ciudad.',
    image_url: U('1768492263063-b980dc76e582'),
    video_url: null,
    cta_label: 'Ver casacas',
    cta_url: '/coleccion/casacas',
    sort: 1,
    is_active: true,
  },
  {
    id: uuid('d000', 5),
    placement: 'feature',
    title: 'Lookbook',
    subtitle: 'Calle, skate y noches largas: mira las campañas de la temporada.',
    image_url: PXP(4824368),
    video_url: PX(4824368, '4824368-hd_1920_1080_30fps.mp4'),
    cta_label: 'Ver lookbook',
    cta_url: '/lookbook',
    sort: 1,
    is_active: true,
  },
]

export const videos = [
  { id: uuid('e000', 1), title: 'Noche en la ciudad', subtitle: 'Campaña Invierno Urbano', video_url: PX(10378788, '10378788-hd_1366_720_25fps.mp4'), poster_url: PXP(10378788), orientation: 'landscape', show_on_home: true, sort: 1, is_active: true },
  { id: uuid('e000', 2), title: 'Crew', subtitle: 'Lookbook Polerones', video_url: PX(9512077, '9512077-hd_720_1366_25fps.mp4'), poster_url: null, orientation: 'portrait', show_on_home: true, sort: 2, is_active: true },
  { id: uuid('e000', 3), title: 'Skate session', subtitle: 'Cargo Season', video_url: PX(4824368, '4824368-hd_1280_720_30fps.mp4'), poster_url: PXP(4824368), orientation: 'landscape', show_on_home: false, sort: 3, is_active: true },
  { id: uuid('e000', 4), title: 'Street fit', subtitle: 'Drop Mujer', video_url: PX(18156298, '18156298-hd_720_1280_25fps.mp4'), poster_url: PXP(18156298), orientation: 'portrait', show_on_home: true, sort: 4, is_active: true },
  { id: uuid('e000', 5), title: 'Ollie', subtitle: 'Behind the scenes', video_url: PX(7645087, '7645087-hd_1366_720_24fps.mp4'), poster_url: 'https://images.pexels.com/videos/7645087/pictures/preview-0.jpg', orientation: 'landscape', show_on_home: false, sort: 5, is_active: true },
]

export const settings = [
  {
    id: 1,
    brand_name: 'NIGO',
    announcement: 'Envíos a todo el Perú · Precios con IGV incluido · Cambios gratis en 30 días',
    member_discount_percent: 10,
    free_shipping_threshold: 250,
    shipping_flat_rate: 15,
    contact_email: 'hola@tutienda.pe',
    instagram_url: 'https://instagram.com/',
    tiktok_url: 'https://tiktok.com/',
  },
]

export const campaigns = [
  {
    id: uuid('f000', 1),
    subject: 'Semana del Frío: 20% en casacas',
    preheader: 'Puffers, bombers y windbreakers con descuento.',
    body_html:
      '<h1>Semana del Frío</h1><p>Durante 12 días, todas las casacas tienen <strong>20% de descuento</strong>.</p><p>Si eres miembro, sumas tu descuento adicional.</p>',
    offer_id: uuid('c000', 1),
    cta_label: 'Comprar casacas',
    cta_url: '/coleccion/casacas',
    status: 'draft',
    recipients_count: 0,
    sent_at: null,
    created_at: daysFromNow(0),
  },
]

export const subscribers = [
  { id: uuid('9000', 1), email: 'valeria.demo@example.com', confirmed: true, source: 'popup', created_at: daysFromNow(-6), unsubscribed_at: null },
  { id: uuid('9000', 2), email: 'diego.demo@example.com', confirmed: true, source: 'registro', created_at: daysFromNow(-3), unsubscribed_at: null },
  { id: uuid('9000', 3), email: 'camila.demo@example.com', confirmed: false, source: 'footer', created_at: daysFromNow(-1), unsubscribed_at: null },
]

export const seedTables = { categories, products, offers, banners, videos, settings, campaigns, subscribers, orders: [], profiles: [] }
