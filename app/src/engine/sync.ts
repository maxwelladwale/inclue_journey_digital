import { G, hooks } from "./state";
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

function snapshot() {
  const m = G.MY;
  const d = { f: m.f, fi: m.fi, cond: m.cond, ident: m.ident, x: { [G.SH.i]: m.x[G.SH.i] }, out: { [G.SH.i]: m.out[G.SH.i] || false }, votes: m.votes, thumb: m.thumb, pick: m.pick, req: m.req, ans: m.ans, show: m.show, raised: m.raised, svy: !!m.svy, svy2: !!m.svy2, deckPos: m.deckPos || 0, msg: m.msg || null };
  return { role: G.MODE, name: G.ME.name, ts: Date.now(), d, ...(G.MODE === "host" ? { sh: G.SH } : {}) };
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
  const want = G.MODE === "host" ? "guest" : "host";
  off.push(a.onData((from, topic, msg: any) => {
    if (topic !== TOPIC || !msg || msg.role !== want) return;
    if (!G.PEER) G.PEER = { id: want, name: "", hue: want === "host" ? "#2F7BB6" : "#2F9C8F" };
    G.PEER.identity = from.identity;
    G.PEER.name = String(msg.name || (want === "host" ? "Leader" : "Guest")).slice(0, 30);
    G.PEERD = msg.d || {};
    G.peerV++;
    if (G.MODE === "guest") {
      if (typeof msg.ts === "number") { const skew = msg.ts - Date.now(); G.skew = G.skew ? 0.8 * G.skew + 0.2 * skew : skew; }
      const sh = msg.sh;
      if (sh && typeof sh.i === "number" && sh.i >= 0 && sh.i < STEPS.length) G.SH = sh;
    }
    notify();
  }));
  // Tell newcomers where we are: resend whenever someone new appears, and every few seconds as a safety net.
  off.push(a.subscribe(() => {
    const ids = a.participants().filter(p => !p.local).map(p => p.identity).sort().join(",");
    if (ids !== known) { known = ids; publishNow(); }
  }));
  off.push(subscribe(followRoom));
  beat = setInterval(publishNow, 3000);
  publishNow();
}

export function stopSync() {
  off.forEach(f => f()); off = [];
  clearInterval(beat); clearTimeout(timer);
  hooks.sync = () => {};
  known = "";
}
