// @ts-nocheck
// Stage 1 of the port: the prototype script lifted as-is. Each step kind is migrated to React under src/steps and removed from here.
import { IMG, GIFTPDF, DATA } from "../content/images";
import { saveBlob } from "../lib/download";
import { MIGRATED } from "../steps/Participant";
import { decorateFaces } from "../video/bridge";
import { hooks, G, F, COND, IDMAP, CODE, hsh, ALLFAKES, people, person, isFake, now, fakeDone, wake, touch, pd, flag, condOf, identOf, owner, setSH, everyone, IDN, CMAP } from "../engine/state";
import { STEPS, CHNAME, TONE, st, scriptOf } from "../engine/steps";
import { partner, rooms, goStep, onStepChanged, surveyDone, ownerLogic, raisedHand, voteOf, pickSet, pickOf, chooseCount, swipePos, isOut, xOf, rowOrder } from "../engine/logic";
import { notify, ui } from "../engine/store";
import { allSurvey, actions, callFirst, readyOf, allReady } from "../engine/actions";
hooks.publish = () => notify();
hooks.render = () => render();
const $ = (s: string) => document.querySelector(s) as any;
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

/* ---------------- renderers ---------------- */
const MIC = `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M6 1.5a1.6 1.6 0 0 1 1.6 1.6v2.2M4.4 3.6v1.6A1.6 1.6 0 0 0 7 6.6M3 5.5a3 3 0 0 0 5 2.2M6 8.6V10.5" stroke="#fff" stroke-width="1.2" fill="none" stroke-linecap="round"/></svg>`;
const THUMB = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 21h4V9H2v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z"/></svg>`;
const THUMBD = THUMB.replace('<svg ', '<svg style="transform:rotate(180deg)" ');
const THUMBM = THUMB.replace('<svg ', '<svg style="transform:rotate(-90deg)" ');
function face(id, o = {}){ const p = person(id); const me = id === G.ME.id; const real = G.PEER && id === G.PEER.id;
  return `<div class="face ${me?"me":""} ${o.hi?"hi":""} ${o.drag?"drag":""}" data-id="${esc(id)}" style="background:linear-gradient(140deg, ${p.hue}, ${p.hue}99)">
    <span class="ini">${esc(p.name.slice(0, 1))}</span><span class="nm">${esc(p.name)}${me?" (you)":""}</span>
    ${real ? `<span class="call">live</span>` : ""}${o.badge ? `<span class="badge ${o.bc||""}">${esc(o.badge)}</span>` : ""}${o.muted ? `<span class="mute">${MIC}</span>` : ""}</div>`; }
function faces(ids, o = {}){ return `<div class="faces ${o.size||""}">${ids.map(id => face(id, o.each ? o.each(id) : {})).join("")}</div>`; }
const cimg = (key, cls = "", extra = "") => `<div class="cw ${cls}" ${extra}><img class="cimg" src="${IMG[key]}" alt=""></div>`;
const facSide = (inner, note) => `<div class="withfac">${inner}<div class="facbox">${face("fac")}${note ? `<small>${esc(note)}</small>` : ""}</div></div>`;
function textcard(art, text, box, cls = "md", align = ""){ return `<div class="cw ${cls} tc ${align}"><img class="cimg" src="${IMG[art]}" alt=""><div class="tbox" style="left:${box[0]}%;top:${box[1]}%;width:${box[2]}%;height:${box[3]}%">${esc(text)}</div></div>`; }
const BOX1 = [9.7, 36, 80.6, 28], BOX19 = [9.7, 44.4, 80.6, 11.5], BOX206 = [9.7, 17, 80.6, 66];
const SEENM = new Map(); let APN = 0;
function phaseKey(){ return [G.SH.i, G.SH.com && G.SH.com.ph, G.SH.ifr && G.SH.ifr.ph, G.SH.duo && G.SH.duo.ph, G.SH.ti, G.SH.gal && G.SH.gal.idx, G.SH.round && G.SH.round.done].join(","); }
function appearStyle(id){ const k = phaseKey() + "|" + id, p = performance.now(); let s = SEENM.get(k); if (s == null){ s = p + Math.min(APN++, 20) * 60; SEENM.set(k, s); }
  return p - s < 900 ? {cls:"appear", style:`animation-delay:${((s - p) / 1000).toFixed(3)}s`} : {cls:"", style:""}; }
function mini(id, o = {}){ const c = IDMAP[id] || CMAP[id]; const tag = o.btn || o.rm ? "button" : "div"; const ap = o.style ? {cls:"", style:""} : appearStyle(id);
  return `<${tag} ${o.btn?`type="button" data-pick="${id}"`:""}${o.rm?`type="button" data-rm="${id}" aria-label="Take out: ${esc(c.text)}"`:""} class="mini ${c.colour} ${ap.cls} ${o.pick?"pick":""} ${o.dim?"dim":""}" style="${o.style || ap.style}">${esc(c.text)}</${tag}>`; }
function spread(ids, magic){ ids = [...ids].sort((a, b) => IDMAP[a].number - IDMAP[b].number); let n = 0;
  return `<div class="spread">${["green","red","yellow"].map(col => `<div class="rowc ${magic?"magic":""}">${ids.filter(i => IDMAP[i].colour === col).map(i => mini(i, {style: magic ? `animation-delay:${(n++)*.07}s` : ""})).join("")}</div>`).join("")}</div>`; }
const ownSpread = () => `<div class="ownspread"><b>Your cards</b>${spread(G.MY.ident)}</div>`;
const mmss = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`; };
function tlText(rem, o){ return (o.pre || "") + (o.fmt === "s" ? Math.ceil(Math.max(0, rem)) + " s" : o.fmt === "mmss" ? mmss(rem) : ""); }
function timeline(until, totalS, o = {}){ const rem = (until - now()) / 1000 - (o.sub || 0); const pct = Math.max(0, Math.min(100, rem / totalS * 100));
  return `<div class="tlw" data-until="${until}" data-total="${totalS}" data-sub="${o.sub||0}" data-pre="${esc(o.pre||"")}" data-fmt="${o.fmt||""}"><div class="tl ${o.red?"red":""}"><i style="width:${o.red && o.full ? 100 : pct}%"></i></div>${o.fmt||o.pre?`<span class="lbl">${esc(tlText(rem,o))}</span>`:""}</div>`; }
const cu = until => `<span data-cu="${until}">${Math.ceil(Math.max(0, (until - now()) / 1000))}</span>`;
function circle(center, o = {}){ const ids = ["fac", ...everyone()], n = ids.length;
  return `<div class="circle ${o.row?"torow":""} ${o.under?"tall":""}">${ids.map((id, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; const x = 50 + 41 * Math.cos(a), y = 50 + (o.under ? 37 : 39.5) * Math.sin(a); const e = o.each ? (o.each(id) || {}) : {};
    const tg = o.row ? rowTarget(id) : null;
    return `<div class="seat ${e.away?"away":""}" style="${n > 9 ? "width:14%;" : ""}left:${x.toFixed(2)}%;top:${y.toFixed(2)}%" ${tg ? `data-tx="${tg[0]}" data-ty="${tg[1]}" data-tw="${tg[2]}"` : ""}>${face(id, e)}${o.under && id !== "fac" ? `<div class="under">${o.under(id)}</div>` : ""}</div>`; }).join("")}<div class="ccenter ${o.wide?"wide":""}">${center}</div></div>`; }
function textCenter(S, base){ const ti = G.SH.ti || 0; if (!S.texts || !ti) return base;
  const out = ti === 1 && base ? `<div class="out">${base}</div>` : "";
  return `<div class="xfade" data-k="${ti}">${out}<div class="in panel-txt" style="animation-delay:${out ? ".9s" : "0s"}">${S.texts[ti - 1].split("\n").map(p => `<p>${esc(p)}</p>`).join("")}</div></div>`; }
function rowTarget(id){ const o = rowOrder(), n = o.length, two = n > 8; if (id === "fac") return [50, 17, two ? 14 : 20];
  const i = o.indexOf(id); if (!two) return [(7 + i * (86 / Math.max(1, n - 1))).toFixed(2), 74, 11];
  const per = Math.ceil(n / 2), r = Math.floor(i / per), c = i % per; return [(7 + c * (86 / Math.max(1, per - 1))).toFixed(2), r ? 86 : 66, 11]; }
function animateRow(){ const seats = document.querySelectorAll(".circle.torow .seat[data-tx]"); if (!seats.length) return;
  const go = () => seats.forEach(s => { s.style.left = s.dataset.tx + "%"; s.style.top = s.dataset.ty + "%"; s.style.width = s.dataset.tw + "%"; });
  if (ROWDONE === G.SH.i){ seats.forEach(s => s.style.transition = "none"); go(); return; }
  ROWDONE = G.SH.i; requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(go, 700))); }
let ROWDONE = -1;
function partnerCondBox(p){ const c = condOf(p) || []; if (!c.length) return ""; return `<aside class="mycond" aria-label="Conversation conditions of ${esc(person(p).name)}"><b>${esc(person(p).name)}'s conditions</b>${c.map(x => mini(x)).join("")}</aside>`; }
function fallSpread(ids, anim, rm){ ids = [...ids].sort((a, b) => IDMAP[a].number - IDMAP[b].number); const by = col => ids.filter(i => IDMAP[i].colour === col);
  const order = [...by("yellow"), ...by("red"), ...by("green")]; const delay = id => (order.indexOf(id) * .09).toFixed(2);
  return `<div class="spread ${anim?"fall":""}">${["green","red","yellow"].map(col => `<div class="rowc">${by(col).map(i => mini(i, {rm, style: anim ? `animation-delay:${delay(i)}s` : "animation:none"})).join("")}</div>`).join("")}</div>`; }
function bigSpread(ids, anim){ ids = [...ids].sort((a, b) => IDMAP[a].number - IDMAP[b].number); let n = 0;
  return `<div class="spread big ${anim?"sparkle":""}">${["green","red","yellow"].map(col => `<div class="rowc">${ids.filter(i => IDMAP[i].colour === col).map(i => mini(i, {style:`animation-delay:${(n++ * .08).toFixed(2)}s`})).join("")}</div>`).join("")}</div>`; }
const COMPANY = "Demo company";
function msgWall(){ const m = allMsgs(); if (!m.length) return ""; const cols = ["yellow","red","green","blue"];
  return `<div class="msgwall">${m.map((x, i) => `<div class="bubble ${cols[i % 4]}"><p>${esc(x.text)}</p><b>${esc(x.name)} · ${esc(x.company)}</b></div>`).join("")}</div>`; }
function myCondBox(){ const c = G.MY.cond || []; if (!c.length) return ""; return `<aside class="mycond" aria-label="Your conversation conditions"><b>Your conditions</b>${c.map(x => mini(x)).join("")}</aside>`; }
function head(where, meta){ const chs = ["1","2","3","4","5","6"], cur = st().ch, ci = chs.indexOf(cur);
  return `<div class="screen-head"><div><div class="where">${esc(where)}</div><div class="meta">${esc(meta||"")}</div></div><div class="chapters" aria-label="Journey">${chs.map((c, i) => `<i class="${i<ci||cur==="C"?"done":""} ${c===cur?"now":""}"></i>`).join("")}</div></div>`; }
const chTitle = S => S.ch !== "L" && S.ch !== "C" ? `<div class="chtitle">Chapter ${S.ch}</div>` : "";

/* ---------------- participant screen ---------------- */
function participant(){
  const S = st(), t = now(); let h = "", where = CHNAME[S.ch], meta = "Main room · everyone", corner = "";
  if (G.SH.closed) return `<section class="screen">${head("Closed", "")}<div class="body"><div class="center"><span class="bigsay">The session is closed. Thank you.</span></div></div></section>`;
  switch (S.kind){
   case "survey": meta = "Six questions";
    { const inner = G.MY.svy ? `<span class="bigsay" style="font-size:1.15rem">Thank you for answering the six questions.</span><span class="meter">${everyone().filter(surveyDone).length} of ${everyone().length} in the circle</span>`
      : G.MY.svyStep === "q" ? `<div class="lob compact"><b>Six short questions</b><p class="hint">In the real version the six questions from eco.in-clue.me appear here.</p><button class="btn" type="button" id="surveydone">I have answered the 6 questions</button></div>`
      : `<div class="lob compact"><b>Open the six questions</b>${G.SH.code ? `<div class="codebox"><span>Your code</span><b>${esc(G.SH.code)}</b></div>` : `<p class="hint">The facilitator will show the code on your screen.</p>`}<label class="hint" for="code">Enter the code</label><input id="code" inputmode="numeric" autocomplete="off" maxlength="8" value="${esc(G.MY.codeTry||"")}"><button class="btn" type="button" id="codego">Continue</button>${G.MY.codeErr?`<p class="err">This code is not right. Check it with your facilitator.</p>`:""}</div>`;
      h = `<div class="center">${circle(inner, {wide:true, each:id => id === "fac" ? {} : (surveyDone(id) ? {} : {away:true, badge:"answering", bc:"grey"})})}</div>`; } break;
   case "row": { const n = everyone().filter(id => flag(id, "inrow", 1, 6)).length;
    h = `<div class="center"><p class="hint">Please stand up behind your camera.</p>${faces(everyone(), {each:id => ({badge: flag(id, "inrow", 1, 6) ? "standing" : null})})}
      <button class="btn" type="button" id="inrow" ${G.MY.f.inrow?"disabled":""}>I'm standing</button><span class="meter">${n} of ${everyone().length} standing</span></div>`; } break;
   case "torow": h = `<div class="center">${circle(`<span class="bigsay fadein" style="font-size:1.15rem;animation-delay:1.8s">Find yourself in the row.</span>`, {wide:true, row:true})}</div>`; break;
   case "greet": { const order = rowOrder(); const mi = order.indexOf(G.ME.id); const L = order[mi - 1], Rr = order[mi + 1];
    h = `<div class="center"><span class="banner">Everyone's microphone is open. Greet the people on your left and your right in your own way.</span>
      <div class="faces lg" style="grid-template-columns:repeat(3,minmax(0,1fr));max-width:1000px">${L ? face(L, {badge:"on your left", bc:"hand"}) : "<div></div>"}${face(G.ME.id)}${Rr ? face(Rr, {badge:"on your right", bc:"hand"}) : "<div></div>"}</div></div>`; } break;
   case "lineup": { meta = G.SH.ph === "silent" ? "Silent line-up · microphones off" : "Check · talk and adjust"; const order = rowOrder(); const out = everyone().filter(id => isOut(id)); const meOut = isOut(G.ME.id);
    const two = order.length > 8, cols = two ? Math.ceil(order.length / 2) : order.length;
    h = `<div class="center"><div class="facbig ${two?"small":""}">${face("fac")}</div>
      ${G.SH.qshown ? `<span class="banner ${G.SH.ph==="silent"?"silent":""}">${G.SH.ph==="silent"?"Without talking. Drag your own face into place.":"Now talk with each other and check the order."}</span><div class="lineup-ends"><span>← ${esc(S.ends[0])}</span><span>${esc(S.ends[1])} →</span></div>` : `<span class="banner">Listen to the facilitator.</span>`}
      <div class="faces" id="lineup" style="grid-template-columns:repeat(${Math.max(1,cols)},minmax(0,1fr))">${order.map(id => face(id, {drag:id===G.ME.id && G.SH.qshown, muted:G.SH.ph==="silent"})).join("")}</div>
      ${meOut || !G.SH.qshown ? "" : `<div class="row-btns"><button class="btn ghost" type="button" id="mvL">← Move</button><button class="btn ghost" type="button" id="mvR">Move →</button></div>`}
      ${out.length ? `<p class="hint">Not in this line-up: ${out.map(id => esc(person(id).name)).join(", ")}</p>` : ""}
      <button class="btn ghost" type="button" id="optout">${meOut ? "Join the line-up again" : "I prefer not to do this one"}</button></div>`; } break;
   case "choose3": { const sel = new Set(G.MY.cond || []);
    const cardsAt = G.SH.t0, end = cardsAt + 120000, over = t >= end; wake(cardsAt); wake(end);
    h = `<div class="center"><h2 style="font-size:1.5rem">${esc(F.F14)}</h2>
      ${t < cardsAt ? `<p class="hint">The cards are coming…</p>` : `${over ? timeline(end, 1, {red:true, full:true, pre:"Time is up · finish your choice"}) : timeline(end, 120, {fmt:"mmss"})}<p class="hint">Choose 3 cards · ${sel.size} / 3</p>
      <div class="deal ${FRESH2?"anim":""}">${COND.map((c, i) => `<button type="button" class="pickable ${sel.has(c.id)?"on":""} ${!sel.has(c.id)&&sel.size>=3?"off":""}" data-c="${c.id}" aria-pressed="${sel.has(c.id)}" style="animation-delay:${i*.1}s"><img class="cimg" src="${IMG[c.id]}" alt="${esc(c.text)}"></button>`).join("")}</div>`}</div>`; } break;
   case "round": h = roundView(); break;
   case "brief": h = `<div class="center">${circle(`<div class="xfade">${S.from ? `<div class="out">${cimg(S.from)}</div>` : ""}<div class="in panel-txt" style="animation-delay:${S.from ? ".9s" : "0s"}">${S.id === "3.2" ? `<p>In a moment you go into a duo room with one other person. Your 3 conversation conditions go with you. Before you can start, you'll have to accept each other's conversation conditions.</p><p>You get three questions, 3 minutes each. Share the time equally.</p><p><b>Share at your own comfort level.</b></p>` : `<p>New duos. You will see each other's red and green cards.</p><p>Click one card that intrigues you and ask <b>if</b> the person wants to share how this card affects their daily life or work. They can refuse and ask you to choose another card.</p><p>3 minutes each, then you change roles.</p><p><b>It is a conversation: feel free to ask questions or to refuse them. Being quiet is also okay.</b></p>`}</div></div>`, {wide:true})}</div>`; break;
   case "duo3": { const d = G.SH.duo || {}, p = partner(3); where = "Chapter 3 · Duo room"; meta = `With ${person(p).name}`; corner = partnerCondBox(p);
    if (d.ph === "checkin") h = `<div class="center">${faces([G.ME.id, p], {size:"lg"})}<div class="minis"><b class="hint" style="width:100%">${esc(person(p).name)}'s conditions</b>${condOf(p).map(c => mini(c)).join("")}</div>
      <p class="hint">You can only move on when you both respect each other's conditions.</p><button class="btn" type="button" id="respect" ${G.MY.f.respect?"disabled":""}>${G.MY.f.respect ? "Waiting for " + esc(person(p).name) : "I'll respect your conditions"}</button></div>`;
    else if (d.ph === "recto") h = `<div class="center">${cimg(["F51","F53","F55"][d.qn-1], "md")}<button class="btn" type="button" id="qready" ${G.MY.f["ready"+d.qn]?"disabled":""}>${G.MY.f["ready"+d.qn]?"Ready":"Ready for the "+(d.qn>1?"next ":"")+"question?"}</button>${timeline(d.until, 10, {pre:"The question appears in ", fmt:"s"})}</div>`;
    else if (d.ph === "think") h = `<div class="center"><div class="qbar">${esc(F[["F23","F25","F27"][d.qn-1]])}</div><span class="think">Think time · ${cu(d.until)} s</span><p class="convnote">This is a real conversation. Feel free to ask questions, feel free not to answer, and keep an eye on the time.</p>${faces([G.ME.id, p], {size:"lg"})}</div>`;
    else if (d.ph === "q"){ const half = (d.until - t) <= 90000; if (!half) wake(d.until - 90000);
      h = `<div class="center"><div class="qbar">${esc(F[["F23","F25","F27"][d.qn-1]])}</div>${timeline(d.until, 180, {fmt:"mmss"})}${half ? `<div class="say">Time to switch turns</div>` : ""}${faces([G.ME.id, p], {size:"lg"})}<p class="convnote">Feel free to ask questions, feel free not to answer, and keep an eye on the time.</p></div>`; }
    else h = `<div class="center">${faces([G.ME.id, p], {size:"lg"})}<span class="bigsay">Thank each other.</span><span class="meter">Back to the full room in ${cu(d.until)} s</span></div>`; } break;
   case "poll": { const qs = ["Did you like this?","Did you learn something new?","Did you have something in common?","Did you notice any differences?"]; const qi = G.SH.poll ? G.SH.poll.qi : 0;
    const ids = everyone(), up = ids.filter(id => voteOf(id, qi) === "up"), dn = ids.filter(id => voteOf(id, qi) === "down");
    h = `<div class="center">${circle(`<h2 style="font-size:1.3rem">${qs[qi]}</h2>
      <div class="row-btns"><button class="btn thumbbtn ${G.MY.votes[qi]==="up"?"ok":"ghost"}" type="button" data-vote="up">${THUMB}Up</button><button class="btn thumbbtn ${G.MY.votes[qi]==="down"?"ok":"ghost"}" type="button" data-vote="down">${THUMBD}Down</button></div>
      <span class="meter">${up.length} up · ${dn.length} down</span>`, {wide:true, each:id => id === "fac" ? {} : ({badge: voteOf(id, qi) === "up" ? "up" : voteOf(id, qi) === "down" ? "down" : null, bc: voteOf(id, qi) === "down" ? "grey" : ""})})}
      </div>`; } break;
   case "swipe": { meta = "Private · only you see this"; const end = G.SH.t0 + 240000 + G.SH.extra, rem = end - t, red = rem <= 60000, done = (G.MY.deckPos||0) >= IDN.length || rem <= 0;
    if (!red) wake(end - 60000); wake(end);
    if (false){ h = `<div class="center"><div class="panel-txt"><p>You can take as many cards as you want: all the cards that are part of who you are.</p><p><b>Do this at your own comfort level, as we will share afterwards.</b></p></div><button class="btn" type="button" id="swstart">Start</button>${timeline(end, 240, {fmt:"mmss"})}</div>`; break; }
    if (done){ h = `<div class="center"><span class="banner">${(G.MY.deckPos||0) >= IDN.length ? "All cards done." : "Time is up. We continue with the cards you chose."}</span><p class="hint">${G.MY.ident.length} cards are part of who you are.</p></div>`; break; }
    const c = IDN[G.MY.deckPos||0];
    h = `<div class="center">${red ? timeline(end, 60, {red:true, pre:"Last minute · ", fmt:"mmss"}) : timeline(end, 180, {sub:60, fmt:"mmss"})}
      <div class="swipewrap"><button class="btn big-yn no" type="button" id="swL"><b>No</b><span>not part of me</span></button><div class="cw lg" id="sw" style="touch-action:none;cursor:grab"><img class="cimg" src="${IMG[c.id]}" alt="${esc(c.text)}"></div><button class="btn big-yn" type="button" id="swR"><b>Yes</b><span>part of me</span></button></div>
      <div class="row-btns"><button class="btn ghost" type="button" id="swB" ${(G.MY.hist||[]).length?"":"disabled"}>Back</button></div>
      <span class="meter">Card ${(G.MY.deckPos||0)+1} of ${IDN.length} · ${G.MY.ident.length} chosen</span></div>`; } break;
   case "sort": h = `<div class="center"><p class="hint">Your chosen cards: yellow closest to you, then red, then green.</p>${fallSpread(G.MY.ident, FRESH, true)}${(G.MY.removed || []).length ? `<button class="btn ghost" type="button" id="unrm">Back</button>` : ""}</div>`; break;
   case "common": h = commonView(S); corner = partnerCondBox(partner(4)); where = "Chapter 4 · Duo room"; meta = `With ${person(partner(4)).name}`; break;
   case "gallery": { meta = "Gallery · silent, no comments"; const g = G.SH.gal; const id = g && g.order[g.idx];
    if (!g || !g.started){ h = `<div class="center"><div class="chtitle">Chapter 5</div>${circle(`<div class="xfade"><div class="out">${cimg("F211")}</div><div class="in panel-txt" style="animation-delay:.9s"><p>We will now see each other's chosen cards, one person at a time.</p><p><b>In silence, without comments.</b> Focus mostly on the red and green cards.</p></div></div>`, {wide:true})}</div>`; break; }
    if (!id){ h = `<div class="center">${circle(G.SH.ti ? textCenter(S, "") : `<span class="banner">Everyone's cards have been seen.</span>`, {wide:true})}</div>`; break; }
    h = `<div class="center">${timeline(g.slideT0 + G.SH.galS*1000, G.SH.galS, {pre:`${g.idx+1} of ${g.order.length} · `, fmt:"s"})}<div class="faces" style="max-width:260px">${face(id, {muted:true})}</div>${bigSpread(identOf(id), FRESH)}</div>`; } break;
   case "ifduo": h = ifView(); corner = partnerCondBox(partner(5)); where = "Chapter 5 · Duo room"; meta = `With ${person(partner(5)).name}`; break;
   case "missing": { const taken = new Set(); everyone().forEach(id => identOf(id).forEach(i => taken.add(i))); const miss = IDN.filter(c => c.colour !== "yellow" && !taken.has(c.id));
    h = `<div class="center">${(false) ? "" : `<span class="banner">Red and green cards nobody took · ${miss.length}</span>${["red","green"].map(col => `<div class="minis ${FRESH?"sparkle":""}" style="max-width:980px">${miss.filter(c => c.colour === col).map((c, i) => mini(c.id, {style:`animation-delay:${(col==="green"?6:0)*.15 + i*.15}s`})).join("")}</div>`).join("")}${faces(everyone())}`}</div>`; } break;
   case "reflect": meta = G.SH.open ? "Reflection · microphones open" : "Reflection · everyone muted"; h = `<div class="center">${circle(`<span class="hint">${G.SH.open ? "Your microphone is open." : "Think about it in silence."}</span>`, {wide:true, each:() => ({muted:!G.SH.open})})}</div>`; break;
   case "post": { const gone = G.MY.f.dissolved;
    if (!G.MY.svy2){ h = `<div class="center"><div class="lob"><h2>The six questions, one more time</h2>${G.SH.code ? `<div class="codebox"><span>Your code</span><b>${esc(G.SH.code)}</b></div>` : `<p class="hint">The facilitator will show the code on your screen.</p>`}
      ${G.MY.svy2Step === "q" ? `<p class="hint">In the real version the six questions open here.</p><button class="btn" type="button" id="svy2done">I have answered the 6 questions</button>` : `<label class="hint" for="code">Enter the code</label><input id="code" inputmode="numeric" autocomplete="off" maxlength="8" value="${esc(G.MY.codeTry2||"")}"><button class="btn" type="button" id="codego2">Continue</button>${G.MY.codeErr?`<p class="err">This code is not right. Check it with your facilitator.</p>`:""}`}</div></div>`; break; }
    h = `<div class="center"><span class="banner">Thank you for answering the six questions.</span>
      ${gone ? `${performance.now() - G.MY.goneAt < 3600 ? `<div class="minis dissolving" style="--el:${(performance.now() - G.MY.goneAt)/1000}">${(G.MY.keep||[]).map(i => mini(i)).join("")}</div>` : ""}<span class="bigsay">Your choices are gone.</span>` : `${spread(G.MY.ident)}<button class="btn" type="button" id="dissolve">Dissolve my choices</button>`}
      <p class="hint">None of the choices, yours or anyone else's, are kept in any system.</p></div>`; } break;
   case "thumbs": { const ids = everyone(); const v = id => voteOf(id, 0);
    h = `<div class="center">${circle(`<h2 style="font-size:1.25rem">What did you think of this Kick-off?</h2>
      <div class="row-btns">${[["up","Up",THUMB],["mid","In the middle",THUMBM],["down","Down",THUMBD]].map(([x,l,ic]) => `<button class="btn thumbbtn ${G.MY.thumb===x?"ok":"ghost"}" type="button" data-thumb="${x}">${ic}${l}</button>`).join("")}</div>
      <span class="meter">${["up","mid","down"].map(x => ids.filter(id => v(id) === x).length + " " + ({up:"up",mid:"middle",down:"down"})[x]).join(" · ")}</span>`, {wide:true, each:id => id === "fac" ? {} : ({badge: v(id) ? ({up:"up",mid:"middle",down:"down"})[v(id)] : null, bc: v(id) === "down" ? "grey" : ""})})}
      </div>`; } break;
   case "end": h = `<div class="center"><h2 class="chtitle" style="font-size:1.4rem">This is our last 3 minutes together</h2>${timeline(G.SH.t0 + 180000, 180, {pre:"Time for your message · ", fmt:"mmss"})}${circle(G.MY.msgSent ? `<div class="msgcenter">${msgWall()}</div>` : `<div class="balloon"><label for="msg">How did you experience this Kick-off? How would you convince colleagues to do the same?</label><textarea class="msgbox" id="msg" maxlength="600">${esc(G.MY.draft||"")}</textarea><small>By sending, you agree that iN-Clue may use your message.</small><button class="btn" type="button" id="sendmsg">Send my message</button></div>`, {wide:true})}
      ${G.MY.msgSent ? `<span class="meter">Your message is in the room. Thank you.</span>` : msgWall()}
      </div>`; break;
  }
  return `<section class="screen" aria-label="Participant screen">${head(where, meta)}<div class="body ${ENTER?"enter":""}">${corner}${h}</div></section>`;
}
function roundView(){
  const r = G.SH.round; if (!r) return "";
  if (r.done) return `<div class="center">${circle(`<button class="btn" type="button" id="agree" ${G.MY.f.agree?"disabled":""}>${G.MY.f.agree?"You agreed":"I agree to respect everyone's conditions"}</button><span class="hint">Your three conditions go with you into every duo room.</span>`,
    {wide:true, under:id => `<div class="tri">${condOf(id).map(c => `<span class="chip ${CMAP[c].colour}">${esc(CMAP[c].text)}</span>`).join("")}</div>`, each:id => id === "fac" ? {} : ({badge: flag(id, "agree", 1, 5, r.doneT || G.SH.t0) ? "agreed" : null})})}</div>`;
  if (!r.speaker) return `<div class="center">${circle(`<span class="hint">Listen to the facilitator.</span>`, {wide:true})}</div>`;
  const spk = person(r.speaker), meSp = r.speaker === G.ME.id;
  if (!r.card){
    if (meSp){ const left = (G.MY.cond||[]).filter(c => !r.heard.includes(c));
      return `<div class="center"><span class="banner">It's your turn. Show one of your cards.</span><div class="deal" style="max-width:520px">${left.map(c => `<button type="button" class="pickable" data-show="${c}"><img class="cimg" src="${IMG[c]}" alt="${esc(CMAP[c].text)}"></button>`).join("")}</div></div>`; }
    return `<div class="center">${circle("", {each:id => ({hi:id===r.speaker, badge:id===r.speaker ? "next" : null})})}</div>`;
  }
  const holders = everyone().filter(id => id !== r.speaker && condOf(id).includes(r.card)); const iHold = holders.includes(G.ME.id); const up = holders.filter(id => raisedHand(id, r));
  return `<div class="center">${circle(`<div class="fadein" style="width:100%">${cimg(r.card)}</div>`, {each:id => ({hi:id===r.speaker, badge: id === r.speaker ? "showing" : (holders.includes(id) && raisedHand(id, r) ? "hand up" : null), bc: id === r.speaker ? "" : "hand"})})}
      ${iHold ? `<button class="btn" type="button" id="hand" ${G.MY.raised[r.card]?"disabled":""}>${G.MY.raised[r.card]?"Your hand is up":"I chose this card too · raise my hand"}</button>` : ""}
      <span class="meter">${esc(spk.name)}${meSp?" (you)":""} shows a condition · ${up.length} ${up.length === 1 ? "hand" : "hands"} up</span>${r.heard.length ? `<div class="minis">${r.heard.map(c => mini(c)).join("")}</div>` : ""}</div>`;
}
function commonView(S){
  const c = G.SH.com || {}, p = partner(4), t = now();
  const tl = c.ph === "talk" ? timeline(c.talkEnd, 120, {pre:"Talk · ", fmt:"mmss"}) : timeline(c.t0 + 60000, 60, {pre:"Choose a card · ", fmt:"mmss"});
  if (c.ph === "thanks") return `<div class="center">${faces([G.ME.id, p], {size:"lg"})}<span class="bigsay">Thank each other.</span><span class="meter">Back to the full room in ${cu(c.until)} s</span></div>`;
  if (c.ph === "closed") return `<div class="center">${faces([G.ME.id, p], {size:"lg"})}<button class="btn" type="button" id="reveal">Show what we have in common</button></div>`;
  const mine = pickOf(G.ME.id), his = pickOf(p);
  if (c.ph === "talk") return `<div class="center">${tl}<div class="qbar">${esc(S.q)}</div>${faces([G.ME.id, p], {size:"lg"})}<div class="minis">${[mine, his].filter(Boolean).map(i => mini(i, {pick:true})).join("") || `<p class="hint">No cards this time. Talk about what that could mean.</p>`}</div></div>`;
  const set = pickSet(S.mode, G.ME.id);
  const intro = S.mode === "diff" ? `<p class="convnote">Now the opposite: you only see the cards you don't have in common. Choose one of ${esc(person(p).name)}'s cards.</p>` : `<p class="hint">These are the cards you have in common. Each of you picks one; your partner does not see your choice yet.</p>`;
  return `<div class="center">${tl}${faces([G.ME.id, p], {size:"sm"})}${intro}${mine ? `<span class="banner">You chose a card. Waiting for ${esc(person(p).name)}.</span>` : ""}
    <div class="minis">${set.map(i => mini(i, {btn:true, pick:i===mine})).join("") || `<p class="hint">No cards ${S.mode==="same"?"in common":"to choose from"} this time.</p>`}</div></div>`;
}
function ifView(){
  const r = G.SH.ifr || {}, p = partner(5), t = now();
  const byCol = a => a.filter(i => IDMAP[i].colour !== "yellow").sort((x, y) => (IDMAP[x].colour === "red" ? 0 : 1) - (IDMAP[y].colour === "red" ? 0 : 1) || IDMAP[x].number - IDMAP[y].number);
  const theirs = byCol(identOf(p)), mine = byCol(identOf(G.ME.id));
  if (r.ph === "arrive") return `<div class="center">${faces([G.ME.id, p], {size:"lg"})}<span class="banner">You are in the room with ${esc(person(p).name)}. Say hello first.</span><button class="btn" type="button" id="showcards">Show each other's cards</button></div>`;
  if (r.ph === "thanks") return `<div class="center">${faces([G.ME.id, p], {size:"lg"})}<span class="bigsay">Thank each other.</span><span class="meter">Back to the full room in ${cu(r.until)} s</span></div>`;
  const asking = r.ph === "ask1" ? (G.PEER ? "host" : G.ME.id) : (G.PEER ? "guest" : p);
  const meAsks = asking === G.ME.id; const half = (r.until - t) <= 90000; if (!half) wake(r.until - 90000);
  const tl = timeline(r.until, 180, {pre:(meAsks ? "You ask · " : person(p).name + " asks · "), fmt:"mmss"});
  const note = `<p class="convnote">It is a conversation: feel free to ask questions or to refuse them. Being quiet is also okay.</p>`;
  if (meAsks){
    const req = G.MY.req, ans = req ? answerTo(p, req) : null;
    if (ans === "yes") return `<div class="center">${tl}${half ? `<div class="say">Halfway</div>` : ""}${faces([G.ME.id, p], {size:"lg"})}<div class="sharecard">${mini(req.card)}<span class="hint">${esc(person(p).name)} shares about this card. Listen.</span></div>${note}</div>`;
    return `<div class="center">${tl}${half ? `<div class="say">Halfway</div>` : ""}${faces([G.ME.id, p], {size:"sm"})}<b class="hint">${esc(person(p).name)}'s green and red cards</b>
      ${ans === "yes" ? "" : `<p class="hint">Choose one green or red card that intrigues you and ask <b>if</b> ${esc(person(p).name)} wants to share how it affects daily life or work.</p>
         ${ans === "no" ? `<span class="banner">${esc(person(p).name)} would rather you choose another card. That's fine.</span>` : req && !ans ? `<span class="banner">Request sent…</span>` : ""}
         <div class="minis">${theirs.map(i => mini(i, {btn: !(req && !ans), dim: ans === "no" && req.card === i})).join("") || `<p class="hint">${esc(person(p).name)} has no green or red cards.</p>`}</div>`}${note}</div>`;
  }
  const inc = incomingReq(p, r);
  if (G.MY.ans && G.MY.ans.ans === "yes" && inc && G.MY.ans.n === inc.n) return `<div class="center">${tl}${half ? `<div class="say">Halfway</div>` : ""}${faces([G.ME.id, p], {size:"lg"})}<div class="sharecard">${mini(inc.card)}<span class="hint">You share about this card. Take your time.</span></div>${note}</div>`;
  return `<div class="center">${tl}${half ? `<div class="say">Halfway</div>` : ""}${faces([G.ME.id, p], {size:"sm"})}
    ${inc && !(G.MY.ans && G.MY.ans.n === inc.n) ? `<div class="req"><b>${esc(person(p).name)} asks: would you like to share about this card?</b>${mini(inc.card)}<div class="row-btns"><button class="btn ok" type="button" id="ifyes">Yes</button><button class="btn ghost" style="color:#1b1b1b;border-color:#bbb" type="button" id="ifno">Choose another card</button></div></div>`
    : G.MY.ans ? `<span class="banner">${G.MY.ans.ans === "yes" ? "You are sharing. Take your time." : "You asked for another card."}</span>` : `<p class="hint">${esc(person(p).name)} is looking at your green and red cards.</p>`}
    <b class="hint">Your green and red cards</b><div class="minis">${mine.map(i => mini(i)).join("")}</div>${note}</div>`;
}
function answerTo(p, req){ const d = pd(p); if (d) return d.ans && d.ans.n === req.n ? d.ans.ans : null; return fakeDone(p, "ans" + req.n, 2, 4, req.t) ? (req.n === 1 ? "no" : "yes") : null; }
function incomingReq(p, r){ const d = pd(p); if (d) return d.req || null; const mine = identOf(G.ME.id).filter(i => IDMAP[i].colour !== "yellow"); if (!mine.length) return null;
  return fakeDone(p, "ask", 6, 12, r.t) ? {card: mine[Math.floor(hsh(p + "ask") * mine.length)], n:1} : null; }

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
function allMsgs(){ const out = []; if (G.MY.msg) out.push({name:G.ME.name, company:COMPANY, text:G.MY.msg}); if (G.PEERD && G.PEERD.msg) out.push({name:G.PEER ? G.PEER.name : "Guest", company:COMPANY, text:G.PEERD.msg}); return out; }
function progress(){ const t = now(), k = st().kind;
  if (k === "duo3" && G.SH.duo){ const d = G.SH.duo; if (d.ph === "q") return ((d.qn - 1) + (1 - (d.until - t) / 180000)) / 3; if (d.ph === "recto" || d.ph === "think") return (d.qn - 1) / 3; return d.ph === "back" ? 1 : 0; }
  if (k === "common" && G.SH.com){ const c = G.SH.com; return c.ph === "thanks" ? 1 : c.ph === "talk" ? .33 + .67 * (1 - (c.talkEnd - t) / 120000) : Math.min(.33, (t - c.t0) / 180000); }
  if (k === "ifduo" && G.SH.ifr){ const r = G.SH.ifr; return r.ph === "ask1" ? (1 - (r.until - t) / 180000) / 2 : r.ph === "ask2" ? .5 + (1 - (r.until - t) / 180000) / 2 : r.ph === "thanks" ? 1 : 0; }
  return 0; }

/* ---------------- facilitator actions ---------------- */
/* ---------------- render ---------------- */
let ENTER = true, lastI = -1;
let dragging = false, FRESH = true, FRESH2 = true, lastAk = "", lastAk2 = "";
function snapFaces(){ const root = $("#par") || $("#main"), m = new Map(); if (!root) return m;
  root.querySelectorAll(".face[data-id]").forEach(el => { const id = el.dataset.id; if (m.has(id)) return; const r = el.getBoundingClientRect(); if (r.width) m.set(id, r); }); return m; }
let HOLD = 0, HOLDI = -1, holdT = null;
function glide(before){ if (!before || matchMedia("(prefers-reduced-motion: reduce)").matches) return; const root = $("#par") || $("#main"), seen = new Set(), moves = [], fresh = [];
  root.querySelectorAll(".face[data-id]").forEach(el => { const id = el.dataset.id; if (seen.has(id)) return; seen.add(id); const b = el.getBoundingClientRect(); if (!b.width) return; const a = before.get(id);
    if (!a){ fresh.push(el); return; } moves.push({el, dx:a.left - b.left, dy:a.top - b.top, sx:a.width / b.width, sy:a.height / b.height}); });
  const mx = moves.reduce((s, m) => s + m.dx, 0) / (moves.length || 1), my = moves.reduce((s, m) => s + m.dy, 0) / (moves.length || 1);
  const uniform = moves.length > 1 && moves.every(m => Math.abs(m.dx - mx) < 8 && Math.abs(m.dy - my) < 8 && Math.abs(m.sx - 1) < .03);
  if (!uniform) moves.forEach(m => { if (Math.abs(m.dx) < 2 && Math.abs(m.dy) < 2 && Math.abs(m.sx - 1) < .02) return;
    m.el.animate([{transformOrigin:"top left", transform:`translate(${m.dx}px,${m.dy}px) scale(${m.sx},${m.sy})`}, {transformOrigin:"top left", transform:"none"}], {duration:850, easing:"cubic-bezier(.4,.1,.2,1)"}); });
  if (before.size) fresh.forEach((el, k) => el.animate([{opacity:0, transform:"translateY(18px) scale(.8)"}, {opacity:1, transform:"none"}], {duration:700, delay:150 + k * 70, easing:"cubic-bezier(.2,.8,.2,1)", fill:"backwards"}));
  if ((!uniform && moves.length) || (before.size && fresh.length)) { HOLD = performance.now() + 900 + fresh.length * 70; HOLDI = G.SH.i; } }
function renderMain(){
  const mig = MIGRATED.has(st().kind);
  G.nextFake = Infinity; APN = 0;
  const showConsole = owner() && ui.VIEW === "b";
  if (mig){ lastI = -1; lastAk = ""; const c = $("#con"); if (c) c.innerHTML = facilitator(); return; }
  const host = $("#lg"); if (!host) return;
  const ak = G.SH.i + ":" + G.SH.flip + ":" + G.MY.giftFlip + ":" + G.SH.missShown + ":" + (G.SH.gal ? G.SH.gal.idx + "" + G.SH.gal.started : "") + ":" + G.SH.txt + ":" + (G.SH.ti || 0) + ":" + G.SH.fuShown; FRESH = ak !== lastAk; lastAk = ak; ENTER = G.SH.i !== lastI; lastI = G.SH.i;
  const before = FRESH ? snapFaces() : null;
  const ak2 = G.SH.i + ""; FRESH2 = ak2 !== lastAk2; lastAk2 = ak2;
  if (showConsole){ if (!$("#con")) host.innerHTML = `<div class="dual"><div id="con"></div><div id="par"></div></div>`; $("#con").innerHTML = facilitator(); $("#par").innerHTML = participant(); }
  else host.innerHTML = participant();
  $("#main").classList.toggle("calm", !FRESH);
  if (before) glide(before);
  decorateFaces($("#main"));
}
function renderConsole(){ const c = $("#con"); if (!c) return; c.innerHTML = facilitator(); wire(); }
function typing(){ const a = document.activeElement; if (!a || !(a.tagName === "INPUT" || a.tagName === "TEXTAREA")) return null; if (a.closest(".screen")) return "screen"; if (a.closest("#con")) return "console"; return null; }
function render(){
  if (dragging || !G.MODE) return;
  const ty = typing(); if (ty === "console") return; if (ty === "screen"){ renderConsole(); return; }
  const S = st();
  if (performance.now() < HOLD && G.SH.i === HOLDI){ renderConsole(); clearTimeout(holdT); holdT = setTimeout(render, HOLD - performance.now() + 30); return; }
  renderMain(); animateRow(); wire(); notify();
}
const on = (sel, fn) => { const el = $(sel); if (el) el.onclick = fn; };
function setF(k){ G.MY.f[k] = true; touch(); render(); }
let FCODE = "";
const DL = { save: async ({ filename, data }) => saveBlob(filename, data) };
function wire(){
  const S = st();
  on("#codego", () => { const v = ($("#code").value || "").trim(); G.MY.codeTry = v; $("#code").blur(); if (G.SH.code && v === G.SH.code){ G.MY.svyStep = "q"; G.MY.codeErr = false; } else G.MY.codeErr = true; touch(); render(); });
  on("#codego2", () => { const v = ($("#code").value || "").trim(); G.MY.codeTry2 = v; $("#code").blur(); if (G.SH.code && v === G.SH.code){ G.MY.svy2Step = "q"; G.MY.codeErr = false; } else G.MY.codeErr = true; touch(); render(); });
  const ci = $("#code"); if (ci){ ci.oninput = () => { if ($("#codego2")) G.MY.codeTry2 = ci.value; else G.MY.codeTry = ci.value; }; ci.onkeydown = e => { if (e.key === "Enter"){ const b = $("#codego") || $("#codego2"); if (b) b.click(); } }; }
  const fc = $("#fcode"); if (fc) fc.oninput = () => { FCODE = fc.value; };
  on("#fsend", () => { const v = (FCODE || "").trim(); if (v) setSH(s => s.code = v); if (fc) fc.blur(); });
  on("#onepager", onePager);
  on("#surveydone", () => { G.MY.svy = true; touch(); render(); });
  on("#svy2done", () => { G.MY.svy2 = true; touch(); render(); });
  document.querySelectorAll("[data-rm]").forEach(b => b.onclick = () => { const id = b.dataset.rm; b.classList.add("leaving"); setTimeout(() => { G.MY.removed = G.MY.removed || []; G.MY.removed.push(id); G.MY.ident = G.MY.ident.filter(x => x !== id); touch(); render(); }, 380); });
  on("#unrm", () => { const id = (G.MY.removed || []).pop(); if (id && !G.MY.ident.includes(id)) G.MY.ident.push(id); touch(); render(); });
  on("#inrow", () => setF("inrow"));
  on("#agree", () => setF("agree"));
  on("#respect", () => setF("respect"));
  on("#qready", () => { if (G.SH.duo) setF("ready" + G.SH.duo.qn); });
  on("#reveal", () => setF("reveal"));
  on("#showcards", () => setF("showcards"));
  on("#swstart", () => { G.MY.swStarted = true; render(); });
  on("#hand", () => { if (!G.SH.round || !G.SH.round.card) return; G.MY.raised[G.SH.round.card] = true; touch(); render(); });
  document.querySelectorAll("[data-show]").forEach(b => b.onclick = () => { G.MY.show = b.dataset.show; touch(); render(); });
  document.querySelectorAll("[data-call]").forEach(b => b.onclick = () => callFirst(b.dataset.call));
  document.querySelectorAll("[data-c]").forEach(b => b.onclick = () => { const s = new Set(G.MY.cond || []); const id = b.dataset.c; if (s.has(id)) s.delete(id); else if (s.size < 3) s.add(id); G.MY.cond = [...s]; touch(); render(); });
  document.querySelectorAll("[data-vote]").forEach(b => b.onclick = () => { if (!G.SH.poll) return; G.MY.votes[G.SH.poll.qi] = b.dataset.vote; touch(); render(); });
  document.querySelectorAll("[data-thumb]").forEach(b => b.onclick = () => { G.MY.thumb = b.dataset.thumb; touch(); render(); });
  document.querySelectorAll("[data-pick]").forEach(b => b.onclick = () => {
    if (S.kind === "common"){ G.MY.pick["pick" + G.SH.i] = b.dataset.pick; touch(); render(); }
    if (S.kind === "ifduo"){ const n = (G.MY.req ? G.MY.req.n : 0) + 1; G.MY.req = {card:b.dataset.pick, n, t:now()}; touch(); render(); }
  });
  on("#ifyes", () => { const inc = incomingReq(partner(5), G.SH.ifr); G.MY.ans = {n:inc.n, ans:"yes"}; touch(); render(); });
  on("#ifno", () => { const inc = incomingReq(partner(5), G.SH.ifr); G.MY.ans = {n:inc.n, ans:"no"}; touch(); render(); });
  on("#dissolve", () => { G.MY.keep = [...G.MY.ident]; G.MY.ident = []; G.MY.f.dissolved = true; G.MY.goneAt = performance.now(); touch(); render(); setTimeout(render, 3700); });
  const mb = $("#msg"); if (mb) mb.oninput = () => { G.MY.draft = mb.value; };
  on("#sendmsg", () => { const v = ($("#msg").value || "").trim(); if (!v) return; $("#msg").blur(); G.MY.msg = v.slice(0, 600); G.MY.msgSent = true; touch(); render(); });
  on("#optout", () => { G.MY.out[G.SH.i] = !G.MY.out[G.SH.i]; touch(); render(); });
  const move = d => { const o = rowOrder(), i = o.indexOf(G.ME.id), j = i + d; if (j < 0 || j >= o.length) return;
    const nb = xOf(o[j]), nb2 = o[j + d] != null ? xOf(o[j + d]) : nb + d * .2; G.MY.x[G.SH.i] = (nb + nb2) / 2; touch(); render(); };
  on("#mvL", () => move(-1)); on("#mvR", () => move(1));
  if (S.kind === "lineup" && G.SH.qshown) wireDrag();
  if (S.kind === "swipe") wireSwipe();
  const gs = $("#gs"); if (gs) gs.oninput = () => setSH(s => s.galS = +gs.value);
}
function wireDrag(){ const el = document.querySelector('#lineup .face.me'); if (!el) return;
  el.onpointerdown = e => { dragging = true; el.setPointerCapture(e.pointerId); const x0 = e.clientX, w = el.getBoundingClientRect().width + 10;
    el.onpointermove = ev => { el.style.transform = `translateX(${ev.clientX - x0}px)`; };
    el.onpointerup = ev => { dragging = false; const steps = Math.round((ev.clientX - x0) / w); if (steps){ const o = rowOrder().filter(id => id !== G.ME.id); const i = Math.max(0, Math.min(o.length, rowOrder().indexOf(G.ME.id) + steps));
      const a = i > 0 ? xOf(o[i - 1]) : xOf(o[0]) - .3, b = i < o.length ? xOf(o[i]) : xOf(o[o.length - 1]) + .3; G.MY.x[G.SH.i] = (a + b) / 2; touch(); } render(); }; }; }
function wireSwipe(){
  const choose = yes => { const c = IDN[G.MY.deckPos || 0]; if (!c) return; G.MY.hist = G.MY.hist || []; G.MY.hist.push([c.id, yes]); if (yes && !G.MY.ident.includes(c.id)) G.MY.ident.push(c.id); G.MY.deckPos = (G.MY.deckPos || 0) + 1; touch(); render(); };
  on("#swR", () => choose(true)); on("#swL", () => choose(false));
  on("#swB", () => { const h = (G.MY.hist || []).pop(); if (!h) return; G.MY.ident = G.MY.ident.filter(i => i !== h[0]); G.MY.deckPos--; touch(); render(); });
  const c = $("#sw"); if (!c) return;
  c.onpointerdown = e => { dragging = true; c.setPointerCapture(e.pointerId); const x0 = e.clientX;
    c.onpointermove = ev => { const dx = ev.clientX - x0; c.style.transform = `translateX(${dx}px) rotate(${dx/18}deg)`; };
    c.onpointerup = ev => { dragging = false; const dx = ev.clientX - x0; c.style.transform = ""; if (Math.abs(dx) > 80) choose(dx > 0); else render(); }; };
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
