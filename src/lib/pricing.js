// Reglas de precio (deben coincidir con la función SQL public.place_order):
// 1) se aplica la MEJOR oferta activa que corresponda al producto
// 2) si el usuario es miembro con correo verificado, se aplica además el % de miembro

export function isOfferLive(o, now = new Date()) {
  if (!o?.is_active) return false
  if (o.starts_at && new Date(o.starts_at) > now) return false
  if (o.ends_at && new Date(o.ends_at) < now) return false
  return true
}

export function offerApplies(o, product) {
  if (o.scope === 'all') return true
  if (o.scope === 'category') return o.category_id && o.category_id === product.category_id
  if (o.scope === 'products') return (o.product_ids || []).includes(product.id)
  return false
}

const offerAmount = (o, price) =>
  o.discount_type === 'fixed'
    ? Math.min(price, Number(o.discount_value))
    : (price * Number(o.discount_value)) / 100

export function priceFor(product, offers = [], { isMember = false, memberPercent = 0 } = {}) {
  const base = Number(product.price)
  let best = null
  let bestAmount = 0
  for (const o of offers) {
    if (!isOfferLive(o) || !offerApplies(o, product)) continue
    if (o.members_only && !isMember) continue
    const amount = offerAmount(o, base)
    if (amount > bestAmount) {
      best = o
      bestAmount = amount
    }
  }
  const afterOffer = round(base - bestAmount)
  const memberAmount = isMember && memberPercent > 0 ? round((afterOffer * memberPercent) / 100) : 0
  const final = round(afterOffer - memberAmount)
  // precio "tachado": el compare_at del producto o el precio base si hay descuento
  const compareAt =
    final < base ? base : product.compare_at_price && Number(product.compare_at_price) > base ? Number(product.compare_at_price) : null
  return { base, offer: best, afterOffer, memberAmount, final, compareAt }
}

// Mejor oferta "solo miembros" que el visitante NO tiene aún (para incentivar el registro)
export function memberTeaser(product, offers = []) {
  return offers.find((o) => o.members_only && isOfferLive(o) && offerApplies(o, product)) || null
}

export const round = (n) => Math.round(n * 100) / 100
