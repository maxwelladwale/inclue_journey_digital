import { G } from "../engine/state";
import { video } from "./index";
import type { VideoParticipant } from "./types";

/** The live participant shown in this tile: me, or the Nth other person who joined the room taking over the Nth simulated colleague. */
export function liveFor(id: string): VideoParticipant | null {
  const a = video.adapter;
  if (!a) return null;
  const ps = a.participants();
  const local = ps.find(p => p.local) ?? null;
  const peerOf = (pid: string) => { const q = G.PEERS.find((x: { id: string; identity?: string }) => x.id === pid); return q?.identity ? ps.find(p => p.identity === q.identity) ?? null : null; };
  if (id === "fac") return G.MODE === "host" || (G.MODE === "solo" && G.FACME) ? local : G.MODE === "guest" ? peerOf("host") : null;
  if (id === G.ME.id) return G.MODE === "solo" && G.FACME ? null : local;
  if (G.PEERS.some((x: { id: string }) => x.id === id)) return peerOf(id);
  if (G.MODE !== "solo") return null;
  const k = G.FAKES.findIndex((f: { id: string }) => f.id === id);
  if (k < 0) return null;
  return ps.filter(p => !p.local).sort((x, y) => x.identity.localeCompare(y.identity))[k] ?? null;
}
