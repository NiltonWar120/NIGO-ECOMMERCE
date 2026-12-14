const money = new Intl.NumberFormat('es-PE', {
  style: 'currency',
  currency: 'PEN',
  minimumFractionDigits: 2,
})

export const formatPrice = (n) => money.format(Number(n || 0)).replace('PEN', 'S/')

export const slugify = (s = '') =>
  s
    .toString()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')

// Imágenes de Unsplash: se piden ya recortadas y comprimidas al ancho necesario
export const img = (url, w = 900) => {
  if (!url) return ''
  if (url.includes('images.unsplash.com')) {
    const base = url.split('?')[0]
    return `${base}?auto=format&fit=crop&w=${w}&q=75`
  }
  return url
}

export const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'

export const toList = (v) =>
  Array.isArray(v)
    ? v
    : String(v || '')
        .split(/[|,]/)
        .map((s) => s.trim())
        .filter(Boolean)
