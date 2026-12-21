// Facilitator actions and readiness helpers, moved out of the legacy renderers.
import { G, everyone, person, setSH, now, pd, fakeDone, isFake } from "./state";
import { goStep, surveyDone } from "./logic";
import { ui } from "./store";
import { st } from "./steps";
import { CODE } from "./state";

export function readyOf(id: string){ const d = pd(id); if (d) return !!(d.f && d.fi === G.SH.i && d.f.ready41); return fakeDone(id, "ready41", 2, 9, G.SH.tiAt || G.SH.t0); }
export function allReady(){ return everyone().every(readyOf); }

export function allSurvey(){ return everyone().every(surveyDone); }
export function actions(): [string, () => void][]{
  const S = st(), a: [string, () => void][] = [];
  if ((S.kind === "survey" || S.kind === "post") && ui.VIEW === "p") a.push([G.SH.code ? "Code is on screen" : "Send code " + CODE, () => setSH(s => s.code = CODE)]);
  if (S.kind === "brieftext") a.push([G.SH.txt ? "Hide the text" : "Show the text on screen", () => setSH(s => s.txt = !s.txt)]);
  if (S.kind === "gallery" && G.SH.gal && !G.SH.gal.started) a.push(["Start the carousel", () => setSH(s => { s.gal!.started = true; s.gal!.slideT0 = now(); })]);
  if (S.kind === "lineup"){ if (!G.SH.qshown) a.push(["Show the question", () => setSH(s => { s.qshown = true; s.qT = now(); })]); else a.push(G.SH.ph === "silent" ? ["Switch to Check", () => setSH(s => s.ph = "check")] : ["Back to Silent", () => setSH(s => s.ph = "silent")]); }
  if (S.kind === "takeaway") a.push([G.SH.flip ? "Show the front" : "Turn the card", () => setSH(s => s.flip = !s.flip)]);
  if (S.texts && (G.SH.ti || 0) < S.texts.length && (S.kind !== "gallery" || (G.SH.gal && G.SH.gal.started && G.SH.gal.idx >= G.SH.gal.order.length))) a.push([(G.SH.ti || 0) ? "Show the next text" : "Show the text", () => setSH(s => { s.ti = (s.ti || 0) + 1; s.tiAt = now(); })]);
  if (S.kind === "follow" && !G.SH.fuShown) a.push(["Show the follow-up cards", () => setSH(s => s.fuShown = true)]);
  if (S.kind === "reflect") a.push([G.SH.open ? "Mute everyone" : "Unmute everyone", () => setSH(s => s.open = !s.open)]);
  if (S.kind === "round" && G.SH.round && !G.SH.round.speaker) a.push(["Call " + person(everyone()[1]).name, () => callFirst(everyone()[1])]);
  if (S.kind === "round" && G.SH.round && G.SH.round.card) a.push(["Skip waiting", () => setSH(s => { s.round!.heard.push(s.round!.card!); s.round!.card = null; s.round!.spT0 = now(); s.round!.doneAt = 0; })]);
  if (S.kind === "poll" && G.SH.poll && G.SH.poll.qi < 3) a.push(["Next question", () => setSH(s => { s.poll = {qi:s.poll!.qi + 1, qT0:now(), advAt:0}; })]);
  if (S.kind === "swipe"){ a.push(["+1 minute for everyone", () => setSH(s => s.extra += 60000)]); everyone().filter(id => !isFake(id)).forEach(id => a.push(["Reshuffle " + person(id).name, () => setSH(s => { s.resh[id] = (s.resh[id] || 0) + 1; })])); }
  if (["duo3","common","ifduo"].includes(S.kind)) a.push(["Close rooms now", () => goStep(G.SH.i + 1)]);
  if (S.kind === "end") a.push([G.SH.closed ? "Session closed" : "Close the session", () => setSH(s => s.closed = true)]);
  return a;
}
export function callFirst(id: string){ setSH(s => { s.round!.speaker = id; s.round!.spoken = [id]; s.round!.spT0 = now(); }); }

