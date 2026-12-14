import { useEffect, useState } from 'react'
import Papa from 'papaparse'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { formatDate } from '../lib/format'

export default function People() {
  const { user } = useAuth()
  const [tab, setTab] = useState('subs')
  const [subs, setSubs] = useState([])
  const [members, setMembers] = useState([])

  const load = async () => {
    setSubs(await api.list('subscribers', { order: 'created_at', asc: false }))
    setMembers(await api.list('profiles', { order: 'created_at', asc: false }))
  }
  useEffect(() => {
    load()
  }, [])

  const exportCsv = () => {
    const csv = Papa.unparse(
      subs.map((s) => ({ email: s.email, confirmado: s.confirmed ? 'si' : 'no', baja: s.unsubscribed_at ? 'si' : 'no', origen: s.source, fecha: s.created_at })),
    )
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }))
    a.download = 'suscriptores.csv'
    a.click()
  }

  const active = subs.filter((s) => s.confirmed && !s.unsubscribed_at).length

  return (
    <div>
      <div className="adm-head">
        <div>
          <h1>Suscriptores y miembros</h1>
          <p>
            {active} suscriptores activos · {members.length} cuentas registradas
          </p>
        </div>
        <div className="adm-actions">
          <button className={`adm-btn ${tab === 'subs' ? '' : 'adm-btn--ghost'}`} onClick={() => setTab('subs')}>
            Suscriptores
          </button>
          <button className={`adm-btn ${tab === 'members' ? '' : 'adm-btn--ghost'}`} onClick={() => setTab('members')}>
            Miembros
          </button>
          {tab === 'subs' && (
            <button className="adm-btn adm-btn--ghost" onClick={exportCsv}>
              Exportar CSV
            </button>
          )}
        </div>
      </div>

      {tab === 'subs' ? (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Correo</th>
                <th>Estado</th>
                <th>Origen</th>
                <th>Alta</th>
              </tr>
            </thead>
            <tbody>
              {subs.map((s) => (
                <tr key={s.id}>
                  <td>{s.email}</td>
                  <td>
                    {s.unsubscribed_at ? (
                      <span className="pill pill--off">Baja</span>
                    ) : s.confirmed ? (
                      <span className="pill pill--ok">Confirmado</span>
                    ) : (
                      <span className="pill pill--warn">Pendiente de confirmar</span>
                    )}
                  </td>
                  <td>{s.source}</td>
                  <td>{formatDate(s.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Correo</th>
                <th>Notificaciones</th>
                <th>Rol</th>
                <th>Registro</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id}>
                  <td>{m.full_name || '—'}</td>
                  <td>{m.email}</td>
                  <td>{m.notify_opt_in ? <span className="pill pill--ok">Sí</span> : 'No'}</td>
                  <td>
                    <select
                      className="adm-input"
                      style={{ width: 130 }}
                      value={m.role}
                      disabled={m.id === user.id}
                      onChange={async (e) => {
                        if (!confirm(`¿Cambiar el rol de ${m.email} a "${e.target.value}"?`)) return
                        await api.update('profiles', m.id, { role: e.target.value })
                        load()
                      }}
                    >
                      <option value="customer">Cliente</option>
                      <option value="admin">Administrador</option>
                    </select>
                  </td>
                  <td>{formatDate(m.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
