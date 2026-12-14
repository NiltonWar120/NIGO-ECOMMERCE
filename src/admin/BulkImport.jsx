import { useState } from 'react'
import Papa from 'papaparse'
import { api } from '../lib/api'
import { useStore } from '../context/StoreContext'
import { slugify, toList, img } from '../lib/format'
import { useUploader } from './MediaInput'

const yes = (v) => ['si', 'sí', 'true', '1', 'x', 'yes'].includes(String(v ?? '').trim().toLowerCase())

// Convierte una fila del CSV al formato de la tabla products
function mapRow(r, categories) {
  const errors = []
  const name = (r.nombre || '').trim()
  if (!name) errors.push('Falta nombre')
  const price = Number(String(r.precio || '').replace(',', '.'))
  if (!(price >= 0) || r.precio === '' || r.precio == null) errors.push('Precio inválido')
  const cat = categories.find((c) => c.slug === slugify(r.categoria || '') || c.name.toLowerCase() === String(r.categoria || '').trim().toLowerCase())
  if (r.categoria && !cat) errors.push(`Categoría "${r.categoria}" no existe`)
  const product = {
    name,
    slug: slugify(r.slug || name),
    category_id: cat?.id || null,
    price,
    compare_at_price: r.precio_antes ? Number(String(r.precio_antes).replace(',', '.')) : null,
    stock: parseInt(r.stock || '0', 10) || 0,
    sizes: toList(r.tallas),
    colors: toList(r.colores),
    tags: toList(r.tags),
    badge: (r.etiqueta || '').trim().toUpperCase() || null,
    is_published: r.publicado === undefined || r.publicado === '' ? true : yes(r.publicado),
    is_featured: yes(r.destacado),
    is_new: yes(r.nuevo),
    description: r.descripcion || '',
    material_care: r.material_cuidado || '',
    images: toList((r.imagenes || '').replace(/,/g, '|')).filter((u) => /^https?:\/\//.test(u)),
  }
  return { product, errors }
}

export default function BulkImport() {
  const store = useStore()
  const [rows, setRows] = useState([])
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const [fileName, setFileName] = useState('')
  // imágenes en lote
  const { upload, busy: uploading, error: upError } = useUploader('productos')
  const [imgReport, setImgReport] = useState(null)

  const onCsv = (file) => {
    setResult(null)
    setFileName(file.name)
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => slugify(h).replace(/-/g, '_'),
      complete: (res) => setRows(res.data.map((r) => mapRow(r, store.categories))),
    })
  }

  const valid = rows.filter((r) => !r.errors.length)

  const importAll = async () => {
    setBusy(true)
    try {
      // si una fila no trae imágenes, se conservan las que la prenda ya tenía
      const existing = await api.list('products')
      const rowsToSave = valid.map(({ product }) => {
        const prev = existing.find((e) => e.slug === product.slug)
        return product.images.length || !prev ? product : { ...product, images: prev.images || [] }
      })
      const res = await api.upsertMany('products', rowsToSave, 'slug')
      setResult(res)
      setRows([])
      store.reload()
    } catch (e) {
      setResult({ error: e.message })
    }
    setBusy(false)
  }

  // Sube muchas fotos y las asocia a la prenda cuyo slug coincide con el inicio del nombre de archivo:
  // "polo-heavy-blanco_1.jpg", "polo-heavy-blanco-2.webp" -> prenda con slug "polo-heavy-blanco"
  const onImages = async (files) => {
    const products = await api.list('products')
    const bySlug = [...products].sort((a, b) => b.slug.length - a.slug.length)
    const plan = files.map((f) => {
      const base = slugify(f.name.replace(/\.[^.]+$/, ''))
      return { file: f, product: bySlug.find((p) => base === p.slug || base.startsWith(p.slug + '-') || base.startsWith(p.slug + '_')) }
    })
    const matched = plan.filter((x) => x.product).sort((a, b) => a.file.name.localeCompare(b.file.name, undefined, { numeric: true }))
    const added = {}
    for (const m of matched) {
      const [url] = await upload([m.file])
      if (!url) continue
      ;(added[m.product.id] ||= { product: m.product, urls: [] }).urls.push(url)
    }
    for (const { product, urls } of Object.values(added)) {
      await api.update('products', product.id, { images: [...(product.images || []), ...urls] })
    }
    store.reload()
    setImgReport({ ok: Object.values(added), missing: plan.filter((x) => !x.product).map((x) => x.file.name) })
  }

  return (
    <div>
      <div className="adm-head">
        <div>
          <h1>Carga masiva</h1>
          <p>Crea o actualiza muchas prendas a la vez desde un CSV (Excel → Guardar como CSV UTF-8). Si el slug ya existe, la prenda se actualiza.</p>
        </div>
        <a className="adm-btn adm-btn--ghost" href="/plantilla-prendas.csv" download>
          Descargar plantilla CSV
        </a>
      </div>

      <div className="adm-card" style={{ marginBottom: 20 }}>
        <h3 style={{ marginBottom: 8 }}>1. Datos de las prendas (CSV)</h3>
        <p className="adm-muted" style={{ marginBottom: 10 }}>
          Columnas: nombre, slug, categoria, precio, precio_antes, stock, tallas (S|M|L), colores, etiqueta, tags, publicado (si/no), destacado, nuevo, descripcion, material_cuidado, imagenes (URLs separadas por |).
        </p>
        <label className="adm-drop">
          {fileName ? `Archivo: ${fileName} — elegir otro` : 'Haz clic para elegir el archivo .csv'}
          <input type="file" accept=".csv,text/csv" hidden onChange={(e) => e.target.files[0] && onCsv(e.target.files[0])} />
        </label>

        {rows.length > 0 && (
          <>
            <p style={{ margin: '14px 0 8px' }}>
              <b>{rows.length}</b> filas · <span className="pill pill--ok">{valid.length} válidas</span>{' '}
              {rows.length - valid.length > 0 && <span className="pill pill--off">{rows.length - valid.length} con errores (se omitirán)</span>}
            </p>
            <div className="adm-table-wrap" style={{ maxHeight: 380, overflow: 'auto' }}>
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Img</th>
                    <th>Nombre</th>
                    <th>Slug</th>
                    <th>Categoría</th>
                    <th>Precio</th>
                    <th>Stock</th>
                    <th>Tallas</th>
                    <th>Validación</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ product: p, errors }, i) => (
                    <tr key={i}>
                      <td>{i + 1}</td>
                      <td>{p.images[0] ? <img className="adm-thumb" src={img(p.images[0], 100)} alt="" /> : '—'}</td>
                      <td>{p.name}</td>
                      <td>{p.slug}</td>
                      <td>{store.categoryById(p.category_id)?.name || '—'}</td>
                      <td>{p.price}</td>
                      <td>{p.stock}</td>
                      <td>{p.sizes.join(' ')}</td>
                      <td>{errors.length ? <span className="adm-error">{errors.join(', ')}</span> : <span className="pill pill--ok">OK</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="adm-actions" style={{ marginTop: 12 }}>
              <button className="adm-btn" disabled={!valid.length || busy} onClick={importAll}>
                {busy ? 'Importando…' : `Importar ${valid.length} prendas`}
              </button>
              <button className="adm-btn adm-btn--ghost" onClick={() => setRows([])}>
                Cancelar
              </button>
            </div>
          </>
        )}
        {result &&
          (result.error ? (
            <p className="adm-error">{result.error}</p>
          ) : (
            <p className="adm-ok" style={{ marginTop: 12 }}>
              Listo: {result.inserted} prendas nuevas y {result.updated} actualizadas.
            </p>
          ))}
      </div>

      <div className="adm-card">
        <h3 style={{ marginBottom: 8 }}>2. Fotos en lote (opcional)</h3>
        <p className="adm-muted" style={{ marginBottom: 10 }}>
          Nombra cada archivo empezando por el slug de la prenda: <code>polo-heavy-blanco_1.jpg</code>, <code>polo-heavy-blanco_2.jpg</code>. Se suben y se agregan en orden a la galería de esa prenda.
        </p>
        <label className="adm-drop">
          {uploading ? 'Subiendo fotos…' : 'Haz clic para elegir varias fotos'}
          <input type="file" accept="image/*" multiple hidden onChange={(e) => e.target.files.length && onImages([...e.target.files])} />
        </label>
        {upError && <p className="adm-error">{upError}</p>}
        {imgReport && (
          <div style={{ marginTop: 12 }}>
            {imgReport.ok.map(({ product, urls }) => (
              <p key={product.id}>
                ✓ {product.name}: {urls.length} foto(s)
              </p>
            ))}
            {imgReport.missing.length > 0 && <p className="adm-error">Sin prenda coincidente: {imgReport.missing.join(', ')}</p>}
          </div>
        )}
      </div>
    </div>
  )
}
