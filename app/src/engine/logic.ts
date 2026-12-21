import { G, IDN, IDMAP, rng, hsh, people, isFake, now, fakeDone, wake, touch, pd, flag, condOf, identOf, setSH, owner, everyone } from "./state";
import { STEPS, st } from "./steps";
import type { RoundState } from "./types";
/* duo partners: in the live test the two real people meet in chapters 3 and 5; chapter 4 uses a simulated partner so 4 and 5 never repeat */
export const FDUOS: Record<number, string[]> = {3:["wei","marc","aicha","joana","pieter","lina","tomas"],4:["joana","marc","lina","aicha","tomas","wei","pieter"],5:["tomas","marc","pieter","aicha","lina","wei","joana"]};
/** Everyone who is really here, in an order every browser agrees on. */
const realIds = () => [G.ME.id, ...G.PEERS.map(p => p.id)].sort();

/** The duo rooms for chapter 3 or 5, identical in every browser: real people are paired first (chapter 5 shifts the order so they meet someone new), a leftover person gets a simulated partner, and simulated colleagues pair among themselves. */
export function pairs(ch: number){
  const real = realIds(), rot = ch === 5 && real.length > 2 ? 1 : 0;
  const all = real.slice(rot).concat(real.slice(0, rot));
  const fakes = G.FAKES.map(f => f.id);
  if (all.length % 2 && fakes.length) all.push(fakes.shift()!);
  const out: string[][] = [];
  for (const list of [all, fakes]) for (let i = 0; i < list.length; i += 2) out.push(list.slice(i, i + 2));
  return out;
}
/** The simulated colleague who is your partner in chapter 4 (real people never see each other's identity cards). */
const ch4Fake = () => (G.FAKES.find(f => f.id === "joana") || G.FAKES[0] || {}).id;
export function partner(ch: number): string{
  if (!G.PEERS.length) return FDUOS[ch][0];
  if (ch === 4 && ch4Fake()) return ch4Fake()!;
  const mine = pairs(ch === 4 ? 3 : ch).find(x => x.includes(G.ME.id));
  return mine ? (mine.find(x => x !== G.ME.id) || FDUOS[ch][0]) : FDUOS[ch][0];
}
/** Index (1-based) of my duo room among all rooms, the same number for both people in it; null if my partner is simulated. */
export function duoRoomNo(ch: number){
  const p = partner(ch);
  if (!G.PEERS.some(x => x.id === p)) return null;
  return pairs(ch).findIndex(x => x.includes(G.ME.id)) + 1;
}
/** Which of the two in my pair asks first in chapter 5 (the same answer in both browsers). */
export function firstAsker(){ const pr = pairs(5).find(x => x.includes(G.ME.id)); return pr ? pr[0] : G.ME.id; }
export function rooms(ch: number){
  if (!G.PEERS.length){ const p = partner(ch); const rest = people().map(x => x.id).filter(x => x !== G.ME.id && x !== p); const out = [[G.ME.id, p]]; for (let i = 0; i < rest.length; i += 2) out.push(rest.slice(i, i + 2)); return out; }
  if (ch === 4){ const p = partner(4); const rest = people().map(x => x.id).filter(x => x !== G.ME.id && x !== p); const out = [[G.ME.id, p]]; for (let i = 0; i < rest.length; i += 2) out.push(rest.slice(i, i + 2)); return out; }
  const all = pairs(ch), mine = all.find(x => x.includes(G.ME.id));
  return [mine || [G.ME.id], ...all.filter(x => x !== mine)];
}

/* ---------------- step changes (owner) ---------------- */
export function goStep(i: number){
  if (!owner()) return;
  i = Math.max(0, Math.min(STEPS.length - 1, i));
  setSH(s => { s.i = i; s.t0 = now(); s.ph = "silent"; s.qshown = false; s.flip = false; s.shownAt = 0; s.round = null; s.duo = null; s.poll = null; s.gal = null; s.ifr = null; s.code = false; s.extra = 0; s.missShown = false; s.closed = false; s.txt = false; s.ti = 0; s.tiAt = 0; s.open = false; s.fuShown = false;
    const k = STEPS[i].kind;
    if (k === "round") s.round = {speaker:null, card:null, cardT0:0, heard:[], spoken:[], doneAt:0, spT0:now(), done:false};
    if (k === "duo3") s.duo = {ph:"checkin", qn:0, until:0};
    if (k === "poll" || k === "thumbs") s.poll = {qi:0, qT0:now(), advAt:0};
    if (k === "common"){ s.com = {ph: STEPS[i].mode === "same" ? "closed" : "shown", t0:now(), shownAt:now(), auto:{}, mode:STEPS[i].mode ?? "same"}; }
    else s.com = null;
    if (k === "gallery") s.gal = {idx:0, started:false, slideT0:now(), order:people().map(p => p.id).sort((a, b) => hsh(a + "g") - hsh(b + "g"))};
    if (k === "ifduo") s.ifr = {ph:"arrive", until:0, t:now()};
  });
}

export function onStepChanged(){
  G.MY.f = {}; G.MY.fi = G.SH.i; G.MY.show = null; G.MY.req = null; G.MY.ans = null; G.MY.raised = {};
  const k = st().kind;
  if (k === "swipe"){ G.MY.deckPos = 0; G.MY.hist = []; G.MY.ident = []; G.MY.didSwipe = true; G.MY.swStarted = false; }
  if (["round","duo3","common","ifduo"].includes(k) && (!G.MY.cond || G.MY.cond.length < 3)) G.MY.cond = ["C1","C4","C7"];
  if (["sort","textcard","common","back","takeaway","gallery","brief","ifduo","missing","post"].includes(k) && G.SH.i > STEPS.findIndex(x => x.kind === "swipe") && !G.MY.didSwipe && !G.MY.ident.length){ const r = rng(11); G.MY.ident = IDN.filter(() => r() < .3).map(c => c.id); }
  touch();
}

/* ---------------- owner logic ---------------- */
export function surveyDone(id: string){ const d = pd(id); if (d) return !!d.svy; return fakeDone(id, "svy", 8, 40, G.SH.t0); }
export function ownerLogic(){
  const s = G.SH, k = st().kind, t = now();
  if (k === "round" && s.round && !s.round!.done){
    const r = s.round; if (!r.speaker) return;
    if (!r.card){
      const left = condOf(r.speaker).filter(c => !r.heard.includes(c));
      if (!left.length){
        const nx = people().map(p => p.id).find(id => !r.spoken.includes(id) && condOf(id).some(c => !r.heard.includes(c)));
        if (!nx){ setSH(s => { s.round!.done = true; }); return; }
        setSH(s => { s.round!.speaker = nx; s.round!.spoken.push(nx); s.round!.spT0 = t; }); return;
      }
      if (isFake(r.speaker)){ if (t >= r.spT0 + 2500) setSH(s => { s.round!.card = left[0]; s.round!.cardT0 = t; s.round!.doneAt = 0; }); else wake(r.spT0 + 2500); }
      else { const d = pd(r.speaker); if (d && d.show && left.includes(d.show)) setSH(s => { s.round!.card = d.show ?? null; s.round!.cardT0 = t; s.round!.doneAt = 0; }); }
      return;
    }
    const holders = people().map(p => p.id).filter(id => id !== r.speaker && condOf(id).includes(r.card!));
    if (holders.every(id => raisedHand(id, r)) && !r.doneAt) setSH(s => { s.round!.doneAt = t + 3000; });
    else if (r.doneAt && t >= r.doneAt) setSH(s => { s.round!.heard.push(s.round!.card!); s.round!.card = null; s.round!.spT0 = t; s.round!.doneAt = 0; });
    else if (r.doneAt) wake(r.doneAt);
  }
  if (k === "duo3" && s.duo){
    const d = s.duo, p = partner(3);
    if (d.ph === "checkin" && flag(G.ME.id, "respect") && flag(p, "respect", 1, 3)) setSH(s => { s.duo = {ph:"recto", qn:1, until:t + 10000, rt0:t}; });
    else if (d.ph === "recto" && (t >= d.until || (flag(G.ME.id, "ready" + d.qn) && flag(p, "ready" + d.qn, 1.5, 4, d.rt0)))) setSH(s => { s.duo = {ph:"think", qn:d.qn, until:t + 10000}; });
    else if (d.ph === "think" && t >= d.until) setSH(s => { s.duo = {ph:"q", qn:d.qn, until:t + 180000}; });
    else if (d.ph === "q" && t >= d.until) setSH(s => { s.duo = d.qn < 3 ? {ph:"recto", qn:d.qn + 1, until:t + 10000, rt0:t} : {ph:"back", qn:3, until:t + 15000}; });
    else if (d.ph === "back" && t >= d.until) goStep(G.SH.i + 1);
    else wake(d.until);
  }
  if (k === "poll" && s.poll){
    const p = s.poll, all = people().every(x => voteOf(x.id, p.qi));
    if (all && !p.advAt && p.qi < 3) setSH(s => { s.poll!.advAt = t + 4000; });
    else if (p.advAt && t >= p.advAt) setSH(s => { s.poll = {qi:p.qi + 1, qT0:t, advAt:0}; });
    else if (p.advAt) wake(p.advAt);
  }
  if (k === "common" && s.com){
    const c = s.com, p = partner(4), mode = st().mode;
    const revealed = flag(G.ME.id, "reveal") || (pd(p) && flag(p, "reveal")) || (!pd(p) && fakeDone(p, "reveal", 5, 9, c.t0));
    if (c.ph === "closed" && revealed) setSH(s => { s.com!.ph = "shown"; s.com!.shownAt = t; });
    if (c.ph === "shown"){
      const a = pickOf(G.ME.id), b = pickOf(p);
      if (a && b) setSH(s => { s.com!.ph = "talk"; s.com!.talkEnd = t + 120000; });
      else if (t >= c.t0 + 60000 && !c.autoDone) setSH(s => { s.com!.autoDone = true; [G.ME.id, p].forEach(id => { const set = pickSet(mode, id); if (!pickOf(id) && set.length) s.com!.auto[id] = set[Math.floor(hsh(id + G.SH.i) * set.length)]; }); if (!pickSet(mode, G.ME.id).length && !pickSet(mode, p).length){ s.com!.ph = "talk"; s.com!.talkEnd = t + 120000; } });
      else wake(c.t0 + 60000);
    }
    if (c.ph === "talk"){ if (t >= (c.talkEnd ?? 0)){ if (mode === "diff") setSH(s => { s.com!.ph = "thanks"; s.com!.until = t + 30000; }); else goStep(G.SH.i + 1); } else wake(c.talkEnd ?? 0); }
    if (c.ph === "thanks"){ if (t >= (c.until ?? 0)) goStep(G.SH.i + 1); else wake(c.until ?? 0); }
  }
  if (k === "gallery" && s.gal && s.gal!.started){ const g = s.gal; if (g.idx < g.order.length && t >= g.slideT0 + s.galS * 1000) setSH(s => { s.gal!.idx++; s.gal!.slideT0 = t; }); else if (g.idx < g.order.length) wake(g.slideT0 + s.galS * 1000); }
  if (k === "ifduo" && s.ifr){
    const r = s.ifr, p = partner(5);
    if (r.ph === "arrive" && (flag(G.ME.id, "showcards") || (pd(p) && flag(p, "showcards")) || (!pd(p) && fakeDone(p, "showcards", 8, 14, r.t)))) setSH(s => { s.ifr = {ph:"ask1", until:t + 180000, t}; });
    else if (r.ph === "ask1" && t >= r.until) setSH(s => { s.ifr = {ph:"ask2", until:t + 180000, t}; });
    else if (r.ph === "ask2" && t >= r.until) setSH(s => { s.ifr = {ph:"thanks", until:t + 30000, t}; });
    else if (r.ph === "thanks" && t >= r.until) goStep(G.SH.i + 1);
    else if (r.until) wake(r.until);
  }
}
export function raisedHand(id: string, r: RoundState){ const d = pd(id); if (d) return !!(d.raised && d.raised[r.card ?? ""]); return fakeDone(id, "r" + r.card, 1.5, 5, r.cardT0); }
export function voteOf(id: string, qi: number){ const d = pd(id); const k = st().kind; if (d) return k === "thumbs" ? d.thumb : (d.votes && d.votes[qi]);
  if (!G.SH.poll || !fakeDone(id, (k === "thumbs" ? "th" : "v") + qi, 1, 6, G.SH.poll.qT0)) return null;
  return k === "thumbs" ? ["up","up","mid","up","down"][Math.floor(hsh(id + "th") * 5)] : (hsh(id + "vv" + qi) < .85 ? "up" : "down"); }
export function comSet(mode: string | undefined, p: string){ const a = new Set(identOf(G.ME.id)), b = new Set(identOf(p));
  return mode === "same" ? [...a].filter(i => b.has(i)) : [...[...a].filter(i => !b.has(i)), ...[...b].filter(i => !a.has(i))]; }
/* the cards a person may pick: in common (same), or the other person's cards they don't have (diff) */
export function pickSet(mode: string | undefined, id: string){ const p = partner(4), other = id === G.ME.id ? p : G.ME.id; const mine = new Set(identOf(id)), theirs = identOf(other);
  return mode === "same" ? theirs.filter(i => mine.has(i)) : theirs.filter(i => !mine.has(i)); }
export function pickOf(id: string){ const d = pd(id), key = "pick" + G.SH.i; const auto = G.SH.com && G.SH.com.auto && G.SH.com.auto[id];
  if (d) return (d.pick && d.pick[key]) || auto || null;
  const set = pickSet(st().mode, id); if (!G.SH.com || G.SH.com.ph === "closed" || !set.length) return auto || null;
  return fakeDone(id, key, 8, 25, G.SH.com.shownAt) ? set[Math.floor(hsh(id + key) * set.length)] : (auto || null); }
export function chooseCount(id: string){ const d = pd(id); if (d) return (d.cond || []).length; const base = G.SH.t0; return [1,2,3].filter(n => fakeDone(id, "c" + n, 4 + n * 8, 14 + n * 18, base)).length; }
export function swipePos(id: string){ const d = pd(id); if (d) return d.deckPos || 0; const rate = 1.6 + hsh(id + "rate") * 1.6; const p = Math.floor((now() - G.SH.t0) / 1000 / rate); return Math.min(IDN.length, Math.max(0, p)); }
export function isOut(id: string){ const d = pd(id); return d ? !!(d.out && d.out[G.SH.i]) : false; }
export function xOf(id: string){ const d = pd(id); if (d){ const x = d.x && d.x[G.SH.i]; return x == null ? hsh(id + "x" + G.SH.i) : x; }
  const truth = hsh(id + "truth" + G.SH.i), start = hsh(id + "x" + G.SH.i); if (!G.SH.qshown) return start; if (G.SH.ph === "check") return truth;
  const bucket = 2500, b = Math.floor(now() / bucket); wake((b + 1) * bucket);
  const k = Math.min(1, (now() - (G.SH.qT ?? 0)) / 25000); return start + (truth - start) * k + (1 - k) * (hsh(id + "n" + b) - .5) * .4; }
export function rowOrder(){ return everyone().filter(id => !isOut(id)).sort((a, b) => xOf(a) - xOf(b)); }

export function answerTo(p: string, req: { n: number; t: number }){ const d = pd(p); if (d) return d.ans && d.ans.n === req.n ? d.ans.ans : null; return fakeDone(p, "ans" + req.n, 2, 4, req.t) ? (req.n === 1 ? "no" : "yes") : null; }
export function incomingReq(p: string, r: { t: number }){ const d = pd(p); if (d) return d.req || null; const mine = identOf(G.ME.id).filter(i => IDMAP[i].colour !== "yellow"); if (!mine.length) return null;
  return fakeDone(p, "ask", 6, 12, r.t) ? {card: mine[Math.floor(hsh(p + "ask") * mine.length)], n:1} : null; }


export const COMPANY = "Demo company";
export function allMsgs(){ const out: { name: string; company: string; text: string }[] = []; if (G.MY.msg) out.push({name:G.ME.name, company:COMPANY, text:G.MY.msg}); for (const p of G.PEERS){ const d = G.PEERD[p.id]; if (d && d.msg) out.push({name:p.name, company:COMPANY, text:d.msg}); } return out; }
