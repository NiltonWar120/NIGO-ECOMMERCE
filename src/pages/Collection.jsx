import { useMemo, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useStore } from '../context/StoreContext'
import { ProductGrid } from '../components/ProductCard'
import './Collection.css'

const SPECIAL = {
  todo: { title: 'Todo', filter: () => true },
  novedades: { title: 'Novedades', filter: (p) => p.is_new || p.badge === 'NUEVO' },
  'mas-vendidos': { title: 'Más vendidos', filter: (p) => p.badge === 'BESTSELLER' },
  repuestos: { title: 'Recién repuesto', filter: (p) => p.badge === 'REPUESTO' },
}

export default function Collection() {
  const { slug } = useParams()
  const { products, categories, priceOf, loading } = useStore()
  const [cols, setCols] = useState(4)
  const [sort, setSort] = useState('recientes')
  const [size, setSize] = useState('')

  const category = categories.find((c) => c.slug === slug)
  const title = category?.name || (slug === 'ofertas' ? 'En oferta' : SPECIAL[slug]?.title) || 'Colección'

  const list = useMemo(() => {
    let l = products
    if (category) l = l.filter((p) => p.category_id === category.id)
    else if (slug === 'ofertas') l = l.filter((p) => priceOf(p).compareAt)
    else if (SPECIAL[slug]) l = l.filter(SPECIAL[slug].filter)
    if (size) l = l.filter((p) => (p.sizes || []).includes(size))
    const price = (p) => priceOf(p).final
    if (sort === 'precio-asc') l = [...l].sort((a, b) => price(a) - price(b))
    if (sort === 'precio-desc') l = [...l].sort((a, b) => price(b) - price(a))
    if (sort === 'nombre') l = [...l].sort((a, b) => a.name.localeCompare(b.name))
    return l
  }, [products, category, slug, size, sort, priceOf])

  const allSizes = [...new Set(products.flatMap((p) => p.sizes || []))]

  return (
    <div className="collection">
      <h1 className="t-display collection__title">{title}</h1>
      <div className="collection__bar t-xs">
        <div className="collection__cats">
          <Link to="/coleccion/todo" className={slug === 'todo' ? 'is-active' : ''}>
            Todo
          </Link>
          {categories.map((c) => (
            <Link key={c.id} to={`/coleccion/${c.slug}`} className={slug === c.slug ? 'is-active' : ''}>
              {c.name}
            </Link>
          ))}
        </div>
        <div className="collection__tools">
          <select value={size} onChange={(e) => setSize(e.target.value)} aria-label="Filtrar talla">
            <option value="">Talla</option>
            {allSizes.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <span>
            Vista{' '}
            {[2, 4, 6].map((n) => (
              <button key={n} className={cols === n ? 'is-active' : ''} onClick={() => setCols(n)}>
                {n}
              </button>
            ))}
          </span>
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Ordenar">
            <option value="recientes">Ordenar: recientes</option>
            <option value="precio-asc">Precio: menor a mayor</option>
            <option value="precio-desc">Precio: mayor a menor</option>
            <option value="nombre">Nombre</option>
          </select>
        </div>
      </div>
      {!loading && list.length === 0 && <p className="wrap t-body">No hay productos aquí todavía.</p>}
      <ProductGrid products={list} cols={cols} />
    </div>
  )
}
