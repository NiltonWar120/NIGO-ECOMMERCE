import { useRef, useState } from 'react'
import { api } from '../lib/api'
import { img } from '../lib/format'

// Subida de archivos a Supabase Storage (o dataURL en demo) + opción de pegar URL.
export function useUploader(folder) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const upload = async (files) => {
    setBusy(true)
    setError('')
    const urls = []
    try {
      for (const f of files) urls.push(await api.upload(f, folder))
    } catch (e) {
      setError(e.message)
    }
    setBusy(false)
    return urls
  }
  return { upload, busy, error }
}

function DropZone({ accept, multiple, onFiles, busy, label }) {
  const input = useRef(null)
  const [over, setOver] = useState(false)
  return (
    <div
      className={`adm-drop ${over ? 'is-over' : ''}`}
      onClick={() => input.current.click()}
      onDragOver={(e) => (e.preventDefault(), setOver(true))}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        onFiles([...e.dataTransfer.files])
      }}
    >
      {busy ? 'Subiendo…' : label}
      <input ref={input} type="file" hidden accept={accept} multiple={multiple} onChange={(e) => (onFiles([...e.target.files]), (e.target.value = ''))} />
    </div>
  )
}

// Galería de varias imágenes (productos): subir, pegar URL, ordenar y quitar
export function ImageListInput({ value = [], onChange, folder = 'productos' }) {
  const { upload, busy, error } = useUploader(folder)
  const [url, setUrl] = useState('')
  const move = (i, d) => {
    const a = [...value]
    const j = i + d
    if (j < 0 || j >= a.length) return
    ;[a[i], a[j]] = [a[j], a[i]]
    onChange(a)
  }
  return (
    <div className="adm-field full">
      <span>Imágenes (la primera es la portada; la segunda se ve al pasar el mouse)</span>
      <div className="adm-images">
        {value.map((src, i) => (
          <div className="adm-img" key={src + i}>
            <img src={img(src, 200)} alt="" />
            <div className="adm-img__tools">
              <button type="button" onClick={() => move(i, -1)} title="Mover a la izquierda">
                ←
              </button>
              <button type="button" onClick={() => onChange(value.filter((_, k) => k !== i))} title="Quitar">
                ✕
              </button>
              <button type="button" onClick={() => move(i, 1)} title="Mover a la derecha">
                →
              </button>
            </div>
          </div>
        ))}
      </div>
      <DropZone accept="image/*" multiple busy={busy} label="Arrastra imágenes aquí o haz clic para subir (JPG, PNG, WEBP)" onFiles={async (f) => onChange([...value, ...(await upload(f))])} />
      <div className="adm-actions">
        <input className="adm-input" placeholder="…o pega la URL de una imagen" value={url} onChange={(e) => setUrl(e.target.value)} />
        <button type="button" className="adm-btn adm-btn--ghost" onClick={() => url && (onChange([...value, url.trim()]), setUrl(''))}>
          Agregar URL
        </button>
      </div>
      {error && <p className="adm-error">{error}</p>}
    </div>
  )
}

// Un solo archivo (imagen o video): subir o URL
export function SingleMediaInput({ label, value, onChange, kind = 'image', folder = 'contenido', hint }) {
  const { upload, busy, error } = useUploader(folder)
  return (
    <div className="adm-field">
      <span>{label}</span>
      {value &&
        (kind === 'video' ? (
          <video src={value} muted controls style={{ width: 220, maxHeight: 140, background: '#000' }} />
        ) : (
          <img src={img(value, 300)} alt="" style={{ width: 160, height: 100, objectFit: 'cover' }} />
        ))}
      <input value={value || ''} placeholder={kind === 'video' ? 'URL del video (.mp4)' : 'URL de la imagen'} onChange={(e) => onChange(e.target.value)} />
      <DropZone
        accept={kind === 'video' ? 'video/mp4,video/webm' : 'image/*'}
        busy={busy}
        label={kind === 'video' ? 'Subir video (MP4/WEBM, máx. 100 MB)' : 'Subir imagen'}
        onFiles={async (f) => {
          const [u] = await upload(f.slice(0, 1))
          if (u) onChange(u)
        }}
      />
      {hint && <small>{hint}</small>}
      {error && <p className="adm-error">{error}</p>}
    </div>
  )
}
