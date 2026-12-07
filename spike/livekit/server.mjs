// Spike: token server + static page. Run: node --env-file=.env server.mjs
import http from "node:http";
import fs from "node:fs";
import { AccessToken } from "livekit-server-sdk";

const { LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET } = process.env;
if (!LIVEKIT_URL || !LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) { console.error("Set LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET in .env"); process.exit(1); }

const files = {
  "/": ["index.html", "text/html"],
  "/lk.mjs": ["node_modules/livekit-client/dist/livekit-client.esm.mjs", "text/javascript"],
};

http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://x");
  if (u.pathname === "/token") {
    const room = (u.searchParams.get("room") || "").slice(0, 64);
    const identity = (u.searchParams.get("identity") || "").slice(0, 64);
    const name = (u.searchParams.get("name") || identity).slice(0, 64);
    if (!/^[\w-]+$/.test(room) || !/^[\w-]+$/.test(identity)) { res.writeHead(400).end("bad room/identity"); return; }
    const at = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, { identity, name, ttl: "2h" });
    at.addGrant({ roomJoin: true, room, canPublish: true, canSubscribe: true });
    res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ token: await at.toJwt(), url: LIVEKIT_URL }));
    return;
  }
  const f = files[u.pathname];
  if (!f) { res.writeHead(404).end("not found"); return; }
  res.writeHead(200, { "content-type": f[1] }).end(fs.readFileSync(f[0]));
}).listen(3000, () => console.log("http://localhost:3000"));
