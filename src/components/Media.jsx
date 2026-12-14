import { useEffect, useRef } from 'react'
import { img } from '../lib/format'

// Muestra un video (autoplay silencioso, solo mientras está visible) o una imagen.
export default function Media({ image, video, alt = '', width = 1600, className = '', eager = false, parallax }) {
  const ref = useRef(null)

  useEffect(() => {
    const v = ref.current
    if (!video || !v) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) v.play().catch(() => {})
        else v.pause()
      },
      { threshold: 0.1 },
    )
    io.observe(v)
    return () => io.disconnect()
  }, [video])

  const scrollProps = parallax ? { 'data-scroll': true, 'data-scroll-speed': parallax } : {}

  return video ? (
    <video ref={ref} className={className} src={video} poster={image ? img(image, width) : undefined} muted loop playsInline preload={eager ? 'auto' : 'metadata'} {...scrollProps} />
  ) : (
    <img className={className} src={img(image, width)} alt={alt} loading={eager ? 'eager' : 'lazy'} {...scrollProps} />
  )
}
