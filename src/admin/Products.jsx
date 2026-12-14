import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Papa from 'papaparse'
import { api } from '../lib/api'
import { useStore } from '../context/StoreContext'
import { formatPrice, img } from '../lib/format'
import { priceFor } from '../lib/pricing'

export default function Products() {
  const store = useStore()
  const [rows, setRows] = useState([])
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [selected, setSelected] = useState([])

  const load = () => api.list('products', { order: 'created_at', asc: false }).then(setRows)
  useEffect(() => {
    load()
  }, [])

  const list = useMemo(
    () => rows.filter((r) => (!cat || r.category_id === cat) && r.name.toLowerCase().includes(q.toLowerCase())),
    [rows, q, cat],
  )

  const patchMany = async (patch) => {
    for (const id of selected) await api.update('products', id, patch)
    setSelected([])
    await load()
    store.reload()
  }
  const removeMany = async () => {
    if (!confirm(`¿Eliminar ${selected.length} prenda(s)? No se puede deshacer.`)) return
    for (const id of selected) await api.remove('products', id)
    setSelected([])
    await load()
    store.reload()
  }

  const exportCsv = () => {
    const csv = Papa.unparse(
      rows.map((r) => ({
        nombre: r.name,
        slug: r.slug,
        categoria: store.categoryById(r.category_id)?.slug || '',
        precio: r.price,
        precio_antes: r.compare_at_price ?? '',
        stock: r.stock,
        tallas: (r.sizes || []).join('|'),
        colores: (r.colors || []).join('|'),
        etiqueta: r.badge || '',
        tags: (r.tags || []).join('|'),
        publicado: r.is_published ? 'si' : 'no',
        destacado: r.is_featured ? 'si' : 'no',
        nuevo: r.is_new ? 'si' : 'no',
        descripcion: r.description || '',
        material_cuidado: r.material_care || '',
        imagenes: (r.images || []).filter((u) => !u.startsWith('data:')).join('|'),
      })),
    )
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }))
    a.download = `prendas-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
  }

  const allSel = list.length > 0 && list.every((r) => selected.includes(r.id))

  return (
    <div>
      <div className="adm-head">
        <div>
          <h1>Prendas</h1>
          <p>{rows.length} prendas en el catálogo</p>
        </div>
        <div className="adm-actions">
          <button className="adm-btn adm-btn--ghost" onClick={exportCsv}>
            Exportar CSV
          </button>
          <Link className="adm-btn adm-btn--ghost" to="/admin/carga-masiva">
            Carga masiva
          </Link>
          <Link className="adm-btn" to="/admin/productos/nuevo">
            + Nueva prenda
          </Link>
        </div>
      </div>

      <div className="adm-toolbar">
        <input className="adm-input" placeholder="Buscar por nombre…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="adm-input" style={{ maxWidth: 200 }} value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">Todas las categorías</option>
          {store.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        {selected.length > 0 && (
          <span className="adm-actions">
            <b>{selected.length} seleccionadas:</b>
            <button className="adm-btn adm-btn--ghost adm-btn--sm" onClick={() => patchMany({ is_published: true })}>
              Publicar
            </button>
            <button className="adm-btn adm-btn--ghost adm-btn--sm" onClick={() => patchMany({ is_published: false })}>
              Ocultar
            </button>
            <button className="adm-btn adm-btn--danger adm-btn--sm" onClick={removeMany}>
              Eliminar
            </button>
          </span>
        )}
      </div>

      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead>
            <tr>
              <th>
                <input type="checkbox" checked={allSel} onChange={() => setSelected(allSel ? [] : list.map((r) => r.id))} />
              </th>
              <th />
              <th>Prenda</th>
              <th>Categoría</th>
              <th>Precio</th>
              <th>Precio público hoy</th>
              <th>Stock</th>
              <th>Estado</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {list.map((r) => {
              // precio público (sin descuento de miembro), para que el admin vea lo que ve un visitante
              const pr = priceFor(r, store.offers, { isMember: false })
              return (
                <tr key={r.id}>
                  <td>
                    <input type="checkbox" checked={selected.includes(r.id)} onChange={() => setSelected((s) => (s.includes(r.id) ? s.filter((x) => x !== r.id) : [...s, r.id]))} />
                  </td>
                  <td>
                    <img className="adm-thumb" src={img(r.images?.[0], 120)} alt="" />
                  </td>
                  <td>
                    <b>{r.name}</b>
                    <div className="adm-muted">
                      {r.badge && <span className="pill">{r.badge}</span>} /{r.slug}
                    </div>
                  </td>
                  <td>{store.categoryById(r.category_id)?.name || '—'}</td>
                  <td>{formatPrice(r.price)}</td>
                  <td>
                    {formatPrice(pr.final)}
                    {pr.offer && <div className="adm-muted">{pr.offer.title}</div>}
                  </td>
                  <td>
                    <span className={`pill ${r.stock <= 0 ? 'pill--off' : r.stock <= 5 ? 'pill--warn' : ''}`}>{r.stock}</span>
                  </td>
                  <td>
                    <span className={`pill ${r.is_published ? 'pill--ok' : 'pill--off'}`}>{r.is_published ? 'Publicado' : 'Oculto'}</span>
                  </td>
                  <td>
                    <Link className="adm-btn adm-btn--ghost adm-btn--sm" to={`/admin/productos/${r.id}`}>
                      Editar
                    </Link>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
