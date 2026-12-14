import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { useStore } from '../context/StoreContext'
import { slugify, toList } from '../lib/format'
import { ImageListInput } from './MediaInput'
import { Field } from './ResourceManager'

const EMPTY = {
  name: '',
  slug: '',
  description: '',
  material_care: '',
  price: 0,
  compare_at_price: null,
  category_id: '',
  images: [],
  sizes: ['S', 'M', 'L', 'XL'],
  colors: [],
  tags: [],
  stock: 0,
  badge: '',
  is_published: true,
  is_featured: false,
  is_new: true,
}

// Texto libre separado por comas; se convierte a lista al salir del campo
function ListInput({ label, value = [], onChange }) {
  const [text, setText] = useState(value.join(', '))
  useEffect(() => setText(value.join(', ')), [value])
  return (
    <label className="adm-field">
      <span>{label}</span>
      <input value={text} onChange={(e) => setText(e.target.value)} onBlur={() => onChange(toList(text))} />
    </label>
  )
}

export default function ProductForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const store = useStore()
  const [p, setP] = useState(EMPTY)
  const [autoSlug, setAutoSlug] = useState(!id)
  const [state, setState] = useState({ saving: false, error: '', ok: '' })

  useEffect(() => {
    if (id) api.get('products', id).then((r) => r && setP({ ...EMPTY, ...r }))
  }, [id])

  const set = (k, v) => setP((x) => ({ ...x, [k]: v, ...(k === 'name' && autoSlug ? { slug: slugify(v) } : {}) }))

  const save = async (e) => {
    e.preventDefault()
    setState({ saving: true, error: '', ok: '' })
    try {
      const { id: _id, created_at, updated_at, ...data } = p
      data.category_id = data.category_id || null
      data.badge = data.badge || null
      data.slug = slugify(data.slug || data.name)
      if (!data.images.length) throw new Error('Agrega al menos una imagen.')
      if (id) await api.update('products', id, data)
      else {
        const created = await api.insert('products', data)
        navigate(`/admin/productos/${created.id}`, { replace: true })
      }
      store.reload()
      setState({ saving: false, error: '', ok: 'Guardado ✓' })
    } catch (err) {
      setState({ saving: false, error: err.message.includes('duplicate') ? 'Ya existe una prenda con ese slug.' : err.message, ok: '' })
    }
  }

  const remove = async () => {
    if (!confirm('¿Eliminar esta prenda? No se puede deshacer.')) return
    await api.remove('products', id)
    store.reload()
    navigate('/admin/productos')
  }

  return (
    <form onSubmit={save}>
      <div className="adm-head">
        <div>
          <Link to="/admin/productos" className="adm-muted">
            ← Prendas
          </Link>
          <h1>{id ? p.name || 'Editar prenda' : 'Nueva prenda'}</h1>
        </div>
        <div className="adm-actions">
          {id && (
            <a className="adm-btn adm-btn--ghost" href={`/producto/${p.slug}`} target="_blank" rel="noreferrer">
              Ver en tienda ↗
            </a>
          )}
          {id && (
            <button type="button" className="adm-btn adm-btn--danger" onClick={remove}>
              Eliminar
            </button>
          )}
          <button className="adm-btn" disabled={state.saving}>
            {state.saving ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </div>
      {state.error && <p className="adm-error">{state.error}</p>}
      {state.ok && <p className="adm-ok">{state.ok}</p>}

      <div className="adm-form">
        <Field f={{ name: 'name', label: 'Nombre', required: true }} value={p.name} onChange={(v) => set('name', v)} />
        <label className="adm-field">
          <span>Slug (URL)</span>
          <input
            value={p.slug}
            onChange={(e) => {
              setAutoSlug(false)
              set('slug', e.target.value)
            }}
          />
          <small>/producto/{p.slug || '…'}</small>
        </label>
        <Field f={{ label: 'Descripción', type: 'textarea', full: true }} value={p.description} onChange={(v) => set('description', v)} />
        <Field f={{ label: 'Material y cuidado', type: 'textarea', full: true, rows: 2 }} value={p.material_care} onChange={(v) => set('material_care', v)} />
        <ImageListInput value={p.images} onChange={(v) => set('images', v)} />
        <Field f={{ label: 'Precio (S/)', type: 'number', required: true }} value={p.price} onChange={(v) => set('price', v)} />
        <Field f={{ label: 'Precio anterior (tachado, opcional)', type: 'number' }} value={p.compare_at_price} onChange={(v) => set('compare_at_price', v)} />
        <Field f={{ label: 'Categoría', type: 'category' }} value={p.category_id} onChange={(v) => set('category_id', v)} />
        <Field f={{ label: 'Stock', type: 'number', step: 1 }} value={p.stock} onChange={(v) => set('stock', v ?? 0)} />
        <ListInput label="Tallas (separadas por coma)" value={p.sizes} onChange={(v) => set('sizes', v)} />
        <ListInput label="Colores (separados por coma)" value={p.colors} onChange={(v) => set('colors', v)} />
        <Field
          f={{
            label: 'Etiqueta',
            type: 'select',
            options: [
              ['', 'Ninguna'],
              ['NUEVO', 'Nuevo'],
              ['BESTSELLER', 'Bestseller'],
              ['REPUESTO', 'Recién repuesto'],
              ['EDICIÓN LIMITADA', 'Edición limitada'],
            ],
          }}
          value={p.badge || ''}
          onChange={(v) => set('badge', v)}
        />
        <ListInput label="Tags de búsqueda (coma)" value={p.tags} onChange={(v) => set('tags', v)} />
        <Field f={{ label: 'Publicado en la tienda', type: 'checkbox' }} value={p.is_published} onChange={(v) => set('is_published', v)} />
        <Field f={{ label: 'Destacado en portada', type: 'checkbox' }} value={p.is_featured} onChange={(v) => set('is_featured', v)} />
        <Field f={{ label: 'Aparece en "Novedades"', type: 'checkbox' }} value={p.is_new} onChange={(v) => set('is_new', v)} />
      </div>
    </form>
  )
}
