import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { AccessToken } from 'livekit-server-sdk'

/** Dev/preview-only token endpoint. Reads LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET from .env. The real product serves this from Odoo. */
function livekitToken(env: Record<string, string>): Plugin {
  const handler = async (req: any, res: any, next: () => void) => {
    if (!req.url?.startsWith('/api/token')) return next()
    const { LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET } = env
    if (!LIVEKIT_URL || !LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) { res.statusCode = 503; res.end('video not configured'); return }
    const u = new URL(req.url, 'http://x')
    const room = u.searchParams.get('room') || ''
    const identity = u.searchParams.get('identity') || ''
    const name = (u.searchParams.get('name') || identity).slice(0, 64)
    if (!/^(main|duo-\d{1,3})(-[a-z0-9]{1,16})?$/.test(room) || !/^[\w-]{1,64}$/.test(identity)) { res.statusCode = 400; res.end('bad room or identity'); return }
    const at = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, { identity, name, ttl: '2h' })
    at.addGrant({ roomJoin: true, room, canPublish: true, canSubscribe: true })
    res.setHeader('content-type', 'application/json')
    res.end(JSON.stringify({ token: await at.toJwt(), url: LIVEKIT_URL }))
  }
  return {
    name: 'livekit-token',
    configureServer(s) { s.middlewares.use(handler) },
    configurePreviewServer(s) { s.middlewares.use(handler) },
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), livekitToken(loadEnv(mode, process.cwd(), ''))],
}))
