import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import Media from '../components/Media'
import { refreshScroll } from '../components/StoreLayout'
import './Lookbook.css'

export default function Lookbook() {
  const [videos, setVideos] = useState(null)
  const [active, setActive] = useState(null)

  useEffect(() => {
    api.list('videos', { eq: { is_active: true }, order: 'sort' }).then((v) => {
      setVideos(v)
      requestAnimationFrame(refreshScroll)
    })
  }, [])

  return (
    <div className="lookbook">
      <h1 className="t-display lookbook__title">Lookbook</h1>
      <p className="t-body wrap lookbook__lead">Campañas, behind the scenes y la calle como pasarela.</p>
      <div className="lookbook__grid">
        {(videos || []).map((v, i) => (
          <figure key={v.id} className={`lb lb--${v.orientation} reveal`} data-scroll style={{ transitionDelay: `${(i % 3) * 80}ms` }} onClick={() => setActive(v)}>
            <Media image={v.poster_url} video={v.video_url} width={1200} />
            <figcaption>
              <span className="t-xs">{v.title}</span>
              <span className="muted">{v.subtitle}</span>
            </figcaption>
          </figure>
        ))}
      </div>

      {active && (
        <>
          <div className="backdrop" onClick={() => setActive(null)} />
          <div className="lb-player">
            <button className="modal-close" style={{ color: '#fff' }} onClick={() => setActive(null)}>
              Cerrar
            </button>
            <video src={active.video_url} poster={active.poster_url} controls autoPlay playsInline />
          </div>
        </>
      )}
    </div>
  )
}
