import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api'
import { useStore } from '../context/StoreContext'
import { SingleMediaInput } from './MediaInput'

// CRUD genérico: lista + formulario modal a partir de una definición de campos.
// Tipos de campo: text, textarea, number, select, checkbox, datetime, image, video, category, products
export default function ResourceManager({ table, title, description, fields, columns, defaults = {}, order = 'created_at', asc = false, extraActions }) {
  const store = useStore()
  const [rows, setRows] = useState([])
  const [editing, setEditing] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(() => api.list(table, { order, asc }).then(setRows), [table, order, asc])
  useEffect(() => {
    load()
  }, [load])

  const save = async (row) => {
    setError('')
    try {
      const { id, created_at, updated_at, ...data } = row
      // las fechas vacías deben ir como null
      for (const f of fields) if (f.type === 'datetime' || f.type === 'category') data[f.name] = data[f.name] || null
      if (id) await api.update(table, id, data)
      else await api.insert(table, data)
      setEditing(null)
      await load()
      store.reload()
    } catch (e) {
      setError(e.message)
    }
  }

  const remove = async (row) => {
    if (!confirm('¿Eliminar este elemento? Esta acción no se puede deshacer.')) return
    await api.remove(table, row.id)
    await load()
    store.reload()
  }

  const toggle = async (row, key) => {
    await api.update(table, row.id, { [key]: !row[key] })
    await load()
    store.reload()
  }

  return (
    <div>
      <div className="adm-head">
        <div>
          <h1>{title}</h1>
          {description && <p>{description}</p>}
        </div>
        <button className="adm-btn" onClick={() => setEditing({ ...defaults })}>
          + Nuevo
        </button>
      </div>
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.label}>{c.label}</th>
              ))}
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                {columns.map((c) => (
                  <td key={c.label}>{c.render ? c.render(r, { toggle: (k) => toggle(r, k), store }) : r[c.key]}</td>
                ))}
                <td style={{ whiteSpace: 'nowrap', textAlign: 'right' }}>
                  {extraActions?.(r, load)}
                  <button className="adm-btn adm-btn--ghost adm-btn--sm" onClick={() => setEditing(r)}>
                    Editar
                  </button>{' '}
                  <button className="adm-btn adm-btn--danger adm-btn--sm" onClick={() => remove(r)}>
                    Eliminar
                  </button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={columns.length + 1} className="adm-muted">
                  Sin elementos todavía.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {editing && <EditModal title={title} fields={fields} initial={editing} onCancel={() => setEditing(null)} onSave={save} error={error} />}
    </div>
  )
}

function EditModal({ title, fields, initial, onCancel, onSave, error }) {
  const [row, setRow] = useState(initial)
  const set = (k, v) => setRow((r) => ({ ...r, [k]: v }))
  return (
    <>
      <div className="adm-modal-bg" onClick={onCancel} />
      <form
        className="adm-modal"
        onSubmit={(e) => {
          e.preventDefault()
          onSave(row)
        }}
      >
        <h2>
          {initial.id ? 'Editar' : 'Nuevo'} · {title}
        </h2>
        <div className="adm-form">
          {fields.map((f) => (f.showIf && !f.showIf(row) ? null : <Field key={f.name} f={f} value={row[f.name]} onChange={(v) => set(f.name, v)} />))}
        </div>
        {error && <p className="adm-error">{error}</p>}
        <div className="adm-modal__foot">
          <button type="button" className="adm-btn adm-btn--ghost" onClick={onCancel}>
            Cancelar
          </button>
          <button className="adm-btn">Guardar</button>
        </div>
      </form>
    </>
  )
}

// <input type="datetime-local"> trabaja en hora local, no en UTC
const toLocal = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export function Field({ f, value, onChange }) {
  const { categories, products } = useStore()
  const cls = `adm-field ${f.full ? 'full' : ''}`
  switch (f.type) {
    case 'textarea':
      return (
        <label className={cls}>
          <span>{f.label}</span>
          <textarea value={value || ''} onChange={(e) => onChange(e.target.value)} rows={f.rows || 4} />
          {f.hint && <small>{f.hint}</small>}
        </label>
      )
    case 'number':
      return (
        <label className={cls}>
          <span>{f.label}</span>
          <input type="number" step={f.step || 'any'} required={f.required} value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))} />
        </label>
      )
    case 'select':
      return (
        <label className={cls}>
          <span>{f.label}</span>
          <select value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
            {f.options.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
      )
    case 'category':
      return (
        <label className={cls}>
          <span>{f.label}</span>
          <select value={value || ''} onChange={(e) => onChange(e.target.value)}>
            <option value="">—</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      )
    case 'products': {
      const sel = value || []
      return (
        <div className={`${cls} full`}>
          <span>{f.label}</span>
          <div className="adm-chips">
            {products.map((p) => (
              <button type="button" key={p.id} className={`adm-chip ${sel.includes(p.id) ? 'is-on' : ''}`} onClick={() => onChange(sel.includes(p.id) ? sel.filter((x) => x !== p.id) : [...sel, p.id])}>
                {p.name}
              </button>
            ))}
          </div>
        </div>
      )
    }
    case 'checkbox':
      return (
        <label className={`${cls} adm-check`}>
          <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
          <span>{f.label}</span>
        </label>
      )
    case 'datetime':
      return (
        <label className={cls}>
          <span>{f.label}</span>
          <input type="datetime-local" value={toLocal(value)} onChange={(e) => onChange(e.target.value ? new Date(e.target.value).toISOString() : null)} />
        </label>
      )
    case 'image':
    case 'video':
      return <SingleMediaInput label={f.label} kind={f.type} value={value} onChange={onChange} hint={f.hint} />
    default:
      return (
        <label className={cls}>
          <span>{f.label}</span>
          <input required={f.required} value={value ?? ''} onChange={(e) => onChange(e.target.value)} placeholder={f.placeholder} />
          {f.hint && <small>{f.hint}</small>}
        </label>
      )
  }
}
