import { Fragment, useEffect, useState } from 'react'
import { api } from '../lib/api'
import { formatDate, formatPrice } from '../lib/format'

const STATUS = ['pendiente', 'pagado', 'enviado', 'entregado', 'cancelado']

export default function Orders() {
  const [rows, setRows] = useState([])
  const [open, setOpen] = useState(null)
  const load = () => api.list('orders', { order: 'created_at', asc: false }).then(setRows)
  useEffect(() => {
    load()
  }, [])

  return (
    <div>
      <div className="adm-head">
        <div>
          <h1>Pedidos</h1>
          <p>{rows.length} pedidos</p>
        </div>
      </div>
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Fecha</th>
              <th>Cliente</th>
              <th>Prendas</th>
              <th>Descuento</th>
              <th>Total</th>
              <th>Estado</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((o) => (
              <Fragment key={o.id}>
                <tr>
                  <td>#{o.number}</td>
                  <td>{formatDate(o.created_at)}</td>
                  <td>
                    {o.shipping?.name || '—'}
                    <div className="adm-muted">{o.email}</div>
                  </td>
                  <td>{o.items.reduce((s, i) => s + i.qty, 0)}</td>
                  <td>{o.discount > 0 ? `− ${formatPrice(o.discount)}` : '—'}</td>
                  <td>
                    <b>{formatPrice(o.total)}</b>
                  </td>
                  <td>
                    <select
                      className="adm-input"
                      style={{ width: 130 }}
                      value={o.status}
                      onChange={async (e) => {
                        await api.update('orders', o.id, { status: e.target.value })
                        load()
                      }}
                    >
                      {STATUS.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <button className="adm-btn adm-btn--ghost adm-btn--sm" onClick={() => setOpen(open === o.id ? null : o.id)}>
                      {open === o.id ? 'Ocultar' : 'Detalle'}
                    </button>
                  </td>
                </tr>
                {open === o.id && (
                  <tr>
                    <td colSpan={8} style={{ background: '#fafafa' }}>
                      <p>
                        <b>Envío:</b> {o.shipping?.address}, {o.shipping?.district}, {o.shipping?.department} · Tel. {o.shipping?.phone} · Pago: {o.shipping?.payment}
                        {o.shipping?.notes && ` · Notas: ${o.shipping.notes}`}
                      </p>
                      <ul>
                        {o.items.map((i) => (
                          <li key={i.product_id + i.size}>
                            {i.qty} × {i.name} (talla {i.size}) — {formatPrice(i.unit_price)} c/u{i.offer ? ` · ${i.offer}` : ''}
                          </li>
                        ))}
                      </ul>
                      <p>
                        Subtotal {formatPrice(o.subtotal)} · Descuento {formatPrice(o.discount)} · Envío {formatPrice(o.shipping_cost)} · <b>Total {formatPrice(o.total)}</b>
                      </p>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={8} className="adm-muted">
                  Aún no hay pedidos. Haz una compra de prueba desde la tienda.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
