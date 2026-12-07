import { Hono } from "hono";
import { AccessToken } from "livekit-server-sdk";

// Token endpoint for the video room. Public path: /api/token (the prefix reaches this service unchanged).
// Demo-grade: no authentication. The Odoo version must check that the caller is a registered participant first.
// Env (Vercel project settings): LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET.
const app = new Hono();

app.get("/api/token", async c => {
  const { LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET } = process.env;
  if (!LIVEKIT_URL || !LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) return c.text("video not configured", 503);
  const room = c.req.query("room") || "";
  const identity = c.req.query("identity") || "";
  const name = (c.req.query("name") || identity).slice(0, 64);
  if (!/^(main|duo-\d{1,3})(-[a-z0-9]{1,16})?$/.test(room) || !/^[\w-]{1,64}$/.test(identity)) return c.text("bad room or identity", 400);
  const at = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, { identity, name, ttl: "2h" });
  at.addGrant({ roomJoin: true, room, canPublish: true, canSubscribe: true });
  return c.json({ token: await at.toJwt(), url: LIVEKIT_URL });
});

export default app;
