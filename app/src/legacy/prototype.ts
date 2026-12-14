// @ts-nocheck
// Stage 1 of the port: the prototype script lifted as-is. Each step kind is migrated to React under src/steps and removed from here.
import { IMG, GIFTPDF, DATA } from "../content/images";
import { saveBlob } from "../lib/download";
import { hooks, G, F, COND, IDMAP, CODE, hsh, ALLFAKES, people, person, isFake, now, fakeDone, wake, touch, pd, flag, condOf, identOf, owner, setSH, everyone, IDN, CMAP } from "../engine/state";
import { STEPS, CHNAME, TONE, st, scriptOf } from "../engine/steps";
import { allMsgs, COMPANY, partner, rooms, goStep, onStepChanged, surveyDone, ownerLogic, raisedHand, voteOf, pickSet, pickOf, chooseCount, swipePos, isOut, xOf, rowOrder } from "../engine/logic";
import { notify, ui } from "../engine/store";
import { allSurvey, actions, callFirst, readyOf, allReady } from "../engine/actions";
hooks.publish = () => notify();
hooks.render = () => render();
const $ = (s: string) => document.querySelector(s) as any;
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

/* ---------------- renderers ---------------- */
const mmss = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`; };
function tlText(rem, o){ return (o.pre || "") + (o.fmt === "s" ? Math.ceil(Math.max(0, rem)) + " s" : o.fmt === "mmss" ? mmss(rem) : ""); }
/* ---------------- participant screen ---------------- */
/* ---------------- facilitator console ---------------- */
function statusOf(id){ const S = st(); const f = (k, lo, hi, base) => flag(id, k, lo, hi, base);
  switch (S.kind){
    case "survey": return surveyDone(id) ? ["Answered", true] : ["Answering", false];
    case "noscreens": return f("noshot", 1, 6) ? ["Agreed", true] : ["—", false];
    case "row": return f("inrow", 1, 6) ? ["Standing", true] : ["—", false];
    case "lineup": return isOut(id) ? ["Prefers not to", false] : ["In the line-up", true];
    case "choose3": { const n = chooseCount(id); return [n + " / 3 cards", n === 3]; }
    case "swipe": { const n = swipePos(id); return [n + " / " + IDN.length, n >= IDN.length]; }
    case "card": if (S.ready && (G.SH.ti || 0) === S.texts.length) return readyOf(id) ? ["Ready", true] : ["Not ready yet", false]; return S.commit ? (f("commit", 1, 5) ? ["Committed", true] : ["—", false]) : ["Connected", true];
    case "post": { const d = pd(id); const ok = d ? !!d.svy2 : fakeDone(id, "svy2", 10, 40, G.SH.t0); return ok ? ["Answered", true] : ["Answering", false]; }
    case "round": { const r = G.SH.round; if (!r) return ["—", false]; if (r.done) return f("agree", 1, 5, r.doneT || G.SH.t0) ? ["Agreed", true] : ["—", false]; if (!r.card) return [r.speaker === id ? "Called" : "—", r.speaker === id];
      return id === r.speaker ? ["Showing", true] : raisedHand(id, r) && condOf(id).includes(r.card) ? ["Hand up", true] : condOf(id).includes(r.card) ? ["Has this card", false] : ["—", false]; }
    default: return ["Connected", true];
  }
}
function facilitator(){
  const S = st(), nx = STEPS[G.SH.i + 1];
  const vis = S.vis === "S" ? `<span class="pill s">Card on screen</span>` : S.vis === "Q" ? `<span class="pill q">Question cards in rooms</span>` : `<span class="pill r">Read aloud</span>`;
  let extra = "";
  if (["duo3","common","ifduo"].includes(S.kind)){ const ch = S.kind === "duo3" ? 3 : S.kind === "common" ? 4 : 5;
    extra = `<div class="pane"><h3>Rooms</h3><div class="rooms">${rooms(ch).map((d, i) => `<div class="roomrow"><span>Room ${i+1} · ${d.map(x => esc(person(x).name)).join(" & ")}</span><div class="bar"><i style="width:${Math.round(progress()*100)}%"></i></div></div>`).join("")}</div></div>`; }
  if (S.kind === "choose3"){ const end = G.SH.t0 + 120000; extra = `<div class="pane"><h3>Time</h3><p class="note">Time left: ${mmss((end - now())/1000)}</p></div>`; }
  if (S.kind === "swipe"){ const end = G.SH.t0 + 240000 + G.SH.extra; extra = `<div class="pane"><h3>Swiping</h3><span class="note">Time left: ${mmss((end - now())/1000)}</span>${everyone().map(id => { const n = swipePos(id); return `<div class="prog"><span>${esc(person(id).name)}</span><div class="bar"><i style="width:${n/IDN.length*100}%"></i></div><span>${n}</span></div>`; }).join("")}</div>`; }
  if (S.kind === "gallery") extra = `<div class="pane"><h3>Gallery</h3><div class="setting"><label for="gs">Seconds per person</label><input id="gs" type="range" min="20" max="60" step="5" value="${G.SH.galS}" ${G.SH.gal && G.SH.gal.started ? "disabled" : ""}><b>${G.SH.galS} s</b><span class="note">≈ ${Math.round(G.SH.galS*everyone().length/6)/10} min in total</span></div><p class="note">${G.SH.gal && G.SH.gal.started ? "The carousel is running." : "Set the time per person before you start the carousel (maximum 1 minute)."}</p></div>`;
  if (S.kind === "round" && G.SH.round && !G.SH.round.speaker) extra = `<div class="pane"><h3>Call the first person</h3><div class="fbtns">${everyone().map(id => `<button type="button" class="fbtn" data-call="${esc(id)}">${esc(person(id).name)}</button>`).join("")}</div></div>`;
  if (S.kind === "survey" || S.kind === "post") extra = `<div class="pane"><h3>Code for the six questions</h3><p class="note">Type the code you received by email and send it to everyone's screen.</p><div class="setting"><input id="fcode" class="fcode" maxlength="12" autocomplete="off" value="${esc(FCODE)}" aria-label="Code from your email"><button type="button" class="fbtn primary" id="fsend">${G.SH.code ? "Sent · send again" : "Send to screens"}</button></div><p class="note">Prototype code: ${CODE}</p></div>`;
  if (S.kind === "end"){ const msgs = allMsgs(); extra = `<div class="pane"><h3>Messages received</h3>${msgs.length ? `<div class="msgs">${msgs.map(m => `<div class="msg"><b>${esc(m.name)} · ${esc(m.company)}</b> ${esc(m.text)}</div>`).join("")}</div><button type="button" class="fbtn primary" id="onepager">Download the one-pager</button><p class="note" id="opnote"></p>` : `<p class="note">No messages yet.</p>`}</div>`; }
  const script = S.kind === "round" && G.SH.round && G.SH.round.done ? F.F16 : scriptOf(S);
  return `<div class="console"><div class="pane"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="mono">${esc(S.id)} · ${esc(CHNAME[S.ch])}</span>${vis}</div>
      <h3>Say</h3><div class="script">${esc(script)}</div>${actHint(S) ? `<p class="act"><b>Action</b> ${esc(actHint(S))}</p>` : ""}<p class="tone">Tone: ${esc(S.kind==="takeaway" ? "Read slowly and seriously. No space for comments." : TONE[S.ch])}</p>
      <div class="next"><b>Next card · ${nx ? esc(nx.id) : "—"}</b><div class="script" style="font-size:.92rem;margin-top:4px">${nx ? esc(scriptOf(nx)) : "End of session"}</div></div></div>
    ${extra}<div class="pane"><h3>Room board</h3><div class="people">${everyone().map(id => { const [tx, ok] = statusOf(id); return `<div class="person"><span>${esc(person(id).name)}${id===G.ME.id?" (you)":""}${G.PEER && id===G.PEER.id?" · live":""}</span><span class="st ${ok?"ok":""}">${esc(tx)}</span></div>`; }).join("")}</div>
      <p class="note">You see progress, never which identity cards someone takes.</p></div></div>`;
}
const ACT = {
  survey:"Type the code from your email and send it to the screens. You can go on once everyone is in the circle.",
  noscreens:"Wait until everyone has agreed.",
  lineup:"Press “Show the question” when you have read it aloud. Press “Switch to Check” when the row is complete.",
  takeaway:"Press “Turn the card” to show the text side, then read it slowly.",
  choose3:"Press “Show the sentence and cards” when you are ready. Go on when everyone has 3 cards or the time is up.",
  round:"Call the first person. The tool calls the next people by itself.",
  duo3:"The rooms run on their own. Close them early only if needed.",
  poll:"Ask each question aloud. The next one appears when everyone has answered.",
  swipe:"Give everyone an extra minute if needed. Reshuffle a deck if someone wants to start over.",
  brieftext:"Press “Show the text on screen” when you want participants to read it.",
  common:"The rooms run on their own. Close them early only if needed.",
  gallery:"Read the text aloud, then press “Start the carousel” when everyone is ready to focus.",
  ifduo:"The rooms run on their own. Close them early only if needed.",
  missing:"Press “Show the cards nobody took”, then explain them.",
  post:"Type the code from your email and send it to the screens.",
  end:"Close the session when everyone has written their message.",
  follow:"Explain the follow-ups, then press \u201cShow the follow-up cards\u201d."};
function actHint(S){ if (S.act) return S.act; if (S.kind === "card" && S.commit) return "Wait until everyone has committed.";
  if (S.id === "4.1") return "Press \u201cShow the text\u201d three times, one text at a time. Go on when everyone has clicked \u201cI'm ready\u201d.";
  if (S.kind === "card" && S.texts) return "Read the card, then press \u201cShow the text\u201d: the text replaces the card in the circle.";
  if (S.kind === "gallery") return "Read the text aloud and press \u201cStart the carousel\u201d when everyone is ready to focus. When everyone's cards have been seen, press \u201cShow the text\u201d for the duo-room instructions.";
  if (S.kind === "choose3") return "The cards appear on everyone's screen. Go on when everyone has 3 cards or the time is up.";
  if (S.kind === "missing") return "Explain the cards nobody took.";
  if (S.kind === "reflect") return "Ask the question. Press \u201cUnmute everyone\u201d if you want to hear reactions.";
  if (S.kind === "takeaway") return "Press \u201cTurn the card\u201d to show the text side, then read it slowly. Microphones stay open."; return ACT[S.kind] || ""; }
function progress(){ const t = now(), k = st().kind;
  if (k === "duo3" && G.SH.duo){ const d = G.SH.duo; if (d.ph === "q") return ((d.qn - 1) + (1 - (d.until - t) / 180000)) / 3; if (d.ph === "recto" || d.ph === "think") return (d.qn - 1) / 3; return d.ph === "back" ? 1 : 0; }
  if (k === "common" && G.SH.com){ const c = G.SH.com; return c.ph === "thanks" ? 1 : c.ph === "talk" ? .33 + .67 * (1 - (c.talkEnd - t) / 120000) : Math.min(.33, (t - c.t0) / 180000); }
  if (k === "ifduo" && G.SH.ifr){ const r = G.SH.ifr; return r.ph === "ask1" ? (1 - (r.until - t) / 180000) / 2 : r.ph === "ask2" ? .5 + (1 - (r.until - t) / 180000) / 2 : r.ph === "thanks" ? 1 : 0; }
  return 0; }

/* ---------------- facilitator actions ---------------- */
/* ---------------- render ---------------- */
let ENTER = true, lastI = -1;
let dragging = false, FRESH = true, FRESH2 = true, lastAk = "", lastAk2 = "";
let HOLD = 0, HOLDI = -1, holdT = null;
function renderMain(){
  G.nextFake = Infinity;
  const c = $("#con"); if (c) c.innerHTML = facilitator();
}
function renderConsole(){ const c = $("#con"); if (!c) return; c.innerHTML = facilitator(); wire(); }
function typing(){ const a = document.activeElement; if (!a || !(a.tagName === "INPUT" || a.tagName === "TEXTAREA")) return null; if (a.closest(".screen")) return "screen"; if (a.closest("#con")) return "console"; return null; }
function render(){
  if (dragging || !G.MODE) return;
  const ty = typing(); if (ty === "console") return; if (ty === "screen"){ renderConsole(); return; }
  const S = st();
  if (performance.now() < HOLD && G.SH.i === HOLDI){ renderConsole(); clearTimeout(holdT); holdT = setTimeout(render, HOLD - performance.now() + 30); return; }
  renderMain(); wire(); notify();
}
const on = (sel, fn) => { const el = $(sel); if (el) el.onclick = fn; };
function setF(k){ G.MY.f[k] = true; touch(); render(); }
let FCODE = "";
const DL = { save: async ({ filename, data }) => saveBlob(filename, data) };
function wire(){
  const fc = $("#fcode"); if (fc) fc.oninput = () => { FCODE = fc.value; };
  on("#fsend", () => { const v = (FCODE || "").trim(); if (v) setSH(s => s.code = v); if (fc) fc.blur(); });
  on("#onepager", onePager);
  document.querySelectorAll("[data-call]").forEach(b => b.onclick = () => callFirst(b.dataset.call));
  const gs = $("#gs"); if (gs) gs.oninput = () => setSH(s => s.galS = +gs.value);
}

function wrapText(ctx, text, maxW){ const words = text.split(/\s+/), lines = []; let line = ""; for (const w of words){ const t = line ? line + " " + w : w; if (ctx.measureText(t).width > maxW && line){ lines.push(line); line = w; } else line = t; } if (line) lines.push(line); return lines; }
async function onePager(){
  const note = $("#opnote"), msgs = allMsgs(); if (!msgs.length) return;
  const W = 1240, H = 1754, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
  x.fillStyle = "#1D2252"; x.fillRect(0, 0, W, H); x.fillStyle = "#FFFFFF"; x.font = "800 54px 'Libre Franklin', sans-serif"; x.fillText("What our team said", 90, 150);
  x.font = "500 26px 'Libre Franklin', sans-serif"; x.fillStyle = "#A9AFDA"; x.fillText("iN-Clue Kick-off · " + COMPANY + " · " + new Date().toLocaleDateString(), 90, 200);
  const cols = [["#F2D52A","#2d2600"],["#E2452F","#FFFFFF"],["#11905A","#FFFFFF"],["#3B4A9A","#FFFFFF"]]; let y = 270;
  msgs.forEach((m, i) => { const [bg, fg] = cols[i % 4]; x.font = "600 30px 'Libre Franklin', sans-serif"; const lines = wrapText(x, "“" + m.text + "”", W - 260); const h = 70 + lines.length * 42 + 40;
    if (y + h > H - 80) return; x.fillStyle = bg; x.beginPath(); x.roundRect(90, y, W - 180, h, 24); x.fill(); x.fillStyle = fg; lines.forEach((l, k) => x.fillText(l, 130, y + 70 + k * 42));
    x.font = "700 24px 'Libre Franklin', sans-serif"; x.fillText(m.name + " · " + m.company, 130, y + 70 + lines.length * 42 + 14); y += h + 28; });
  x.font = "800 34px 'Libre Franklin', sans-serif"; x.fillStyle = "#FFFFFF"; x.fillText("iN·Clue", 90, H - 80);
  const blob = await new Promise(r => c.toBlob(r, "image/png"));
  try { if (!DL) throw {code:"unavailable"}; await DL.save({filename:"iN-Clue Kick-off messages.png", data:blob}); if (note) note.textContent = "Saved."; }
  catch (e) { if (note) note.textContent = e && e.code === "declined" ? "Download cancelled." : "Download is not available in this view."; }
}

/* ---------------- clock loop ---------------- */
let sigLast = "", lastConsole = 0;
function tick(){
  const p = performance.now(), dt = p - G.lastPerf; G.lastPerf = p;
  if (G.MODE){
    if (G.MODE === "solo") G.simNow += dt * G.SPEED;
    if (G.SH.i !== G.lastStepSeen){ G.lastStepSeen = G.SH.i; onStepChanged(); }
    if (st().kind === "swipe" && G.SH.resh && G.SH.resh[G.ME.id] && G.SH.resh[G.ME.id] !== G.MY.resh){ G.MY.resh = G.SH.resh[G.ME.id]; G.MY.deckPos = 0; G.MY.hist = []; G.MY.ident = []; touch(); }
    if (owner()) ownerLogic();
    const sig = G.SH.seq + ":" + G.MYv + ":" + G.peerV + ":" + ui.VIEW;
    if (sig !== sigLast || now() >= G.nextFake){ sigLast = sig; render(); }
    else updateTimers();
  }
  requestAnimationFrame(tick);
}
function updateTimers(){
  document.querySelectorAll(".tlw[data-until]").forEach(w => { const o = {pre:w.dataset.pre, fmt:w.dataset.fmt}; const rem = (+w.dataset.until - now()) / 1000 - +w.dataset.sub;
    const i = w.querySelector("i"); const red = !!w.querySelector(".tl.red"); if (i && (!red || rem > 0)) i.style.width = Math.max(0, Math.min(100, rem / +w.dataset.total * 100)) + "%"; const l = w.querySelector(".lbl"); if (l && w.dataset.fmt) l.textContent = tlText(rem, o); });
  document.querySelectorAll("[data-cu]").forEach(e => e.textContent = Math.ceil(Math.max(0, (+e.dataset.cu - now()) / 1000)));
  if (owner() && ui.VIEW === "b" && performance.now() - lastConsole > 1000 && !dragging && typing() !== "console"){ lastConsole = performance.now(); renderConsole(); }
}


requestAnimationFrame(tick);
export {};
