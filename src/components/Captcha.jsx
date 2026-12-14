import { Turnstile } from '@marsidev/react-turnstile'
import { TURNSTILE_SITE_KEY } from '../lib/config'

// Captcha de Cloudflare Turnstile (gratis, sin rompecabezas de imágenes).
// Supabase Auth lo valida de forma nativa en registro/login (captchaToken),
// y la Edge Function "subscribe" lo valida para el alta de notificaciones.
export default function Captcha({ onToken, compact = false }) {
  return (
    <div className="captcha">
      <Turnstile
        siteKey={TURNSTILE_SITE_KEY}
        options={{ theme: 'light', size: compact ? 'compact' : 'flexible', language: 'es' }}
        onSuccess={onToken}
        onExpire={() => onToken('')}
        onError={() => onToken('')}
      />
    </div>
  )
}
