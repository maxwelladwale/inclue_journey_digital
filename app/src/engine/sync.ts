import { G, hooks, refillFakes } from "./state";
import { STEPS } from "./steps";
import { notify, subscribe } from "./store";
import { followRoom } from "./rooms";
import { video } from "../video";

/**
 * Live test between two real people (host = session leader, guest = follower), carried over the video room's data channel.
 * The host owns the shared session state (G.SH) and sends it; both send their own participant state (G.MY).
 * Later this moves behind SessionApi (Odoo + server clock); the callers do not change.
 */
const TOPIC = "kickoff";
let timer: ReturnType<typeof setTimeout> | undefined;
let beat: ReturnType<typeof setInterval> | undefined;
let off: Array<() => void> = [];
let known = "";
/** When each peer last sent anything. Data always travels in the main room, so silence means they left (people in a duo room are not visible from the main room). */
const SEEN: Record<string, number> = {};
const STALE_MS = 12000;

function forgetStale() {
  const gone = G.PEERS.filter(q => Date.now() - (SEEN[q.id] ?? 0) > STALE_MS);
  if (!gone.length) return;
  G.PEERS = G.PEERS.filter(q => !gone.includes(q));
  gone.forEach(q => { delete G.PEERD[q.id]; delete SEEN[q.id]; });
  refillFakes(); G.peerV++; notify();
}

function snapshot() {
  const m = G.MY;
  const d = { f: m.f, fi: m.fi, cond: m.cond, ident: m.ident, x: { [G.SH.i]: m.x[G.SH.i] }, out: { [G.SH.i]: m.out[G.SH.i] || false }, votes: m.votes, thumb: m.thumb, pick: m.pick, req: m.req, ans: m.ans, show: m.show, raised: m.raised, svy: !!m.svy, svy2: !!m.svy2, deckPos: m.deckPos || 0, msg: m.msg || null };
  return { id: G.ME.id, role: G.MODE, name: G.ME.name, hue: G.ME.hue, ts: Date.now(), d, ...(G.MODE === "host" ? { sh: G.SH } : {}) };
}

export function publishNow() {
  const a = video.adapter;
  if (!a || G.MODE === "solo" || !G.MODE) return;
  a.sendData(TOPIC, snapshot());
}

function publishSoon() {
  clearTimeout(timer);
  timer = setTimeout(publishNow, 60);
}

export function startSync() {
  stopSync();
  const a = video.adapter;
  if (!a) return;
  hooks.sync = publishSoon;
  off.push(a.onData((from, topic, msg: any) => {
    if (topic !== TOPIC || !msg || typeof msg.id !== "string" || msg.id === G.ME.id || (msg.role !== "host" && msg.role !== "guest")) return;
    // Everyone is in the room as a peer: the leader and every guest. Unknown senders are added on their first message.
    let p = G.PEERS.find((q: { id: string }) => q.id === msg.id);
    if (!p) {
      p = { id: msg.id, name: "", hue: /^#[0-9a-f]{6}$/i.test(msg.hue) ? msg.hue : "#555555" };
      G.PEERS.push(p);
      refillFakes();
    }
    p.identity = from.identity;
    SEEN[msg.id] = Date.now();
    p.name = String(msg.name || (msg.role === "host" ? "Leader" : "Guest")).slice(0, 30);
    G.PEERD[msg.id] = msg.d || {};
    G.peerV++;
    if (G.MODE === "guest" && msg.role === "host") {
      if (typeof msg.ts === "number") { const skew = msg.ts - Date.now(); G.skew = G.skew ? 0.8 * G.skew + 0.2 * skew : skew; }
      const sh = msg.sh;
      if (sh && typeof sh.i === "number" && sh.i >= 0 && sh.i < STEPS.length) G.SH = sh;
    }
    notify();
  }));
  // Tell newcomers where we are: resend whenever someone new appears, and every few seconds as a safety net.
  off.push(a.subscribe(() => {
    const here = a.participants().filter(p => !p.local).map(p => p.identity);
    const ids = here.sort().join(",");
    if (ids !== known) { known = ids; publishNow(); }
  }));
  off.push(subscribe(followRoom));
  beat = setInterval(() => { publishNow(); forgetStale(); }, 3000);
  publishNow();
}

export function stopSync() {
  off.forEach(f => f()); off = [];
  clearInterval(beat); clearTimeout(timer);
  hooks.sync = () => {};
  known = "";
}
