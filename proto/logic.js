
const DATA = /*extracted: see content/data.json and assets*/ null;
const IMG = /*extracted: see content/data.json and assets*/ null;
const GIFTPDF = /*extracted: see content/data.json and assets*/ null;
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const F = Object.fromEntries(DATA.scenario_cards.map(c => [c.id, c.text]));
const COND = DATA.conversation_cards, IDN = DATA.identity_cards;
const IDMAP = Object.fromEntries(IDN.map(c => [c.id, c])), CMAP = Object.fromEntries(COND.map(c => [c.id, c]));
const CODE = "4821";
function rng(seed){ return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hsh(s){ let h = 2166136261; for (let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 100000) / 100000; }

/* ---------------- people ---------------- */
let MODE = null;
let ME = {id:"me", name:"Sofia", hue:"#7C5CC4"}, PEER = null;
const ALLFAKES = [{id:"marc",name:"Marc",hue:"#2F7BB6"},{id:"aicha",name:"Aïcha",hue:"#C2558A"},{id:"wei",name:"Wei",hue:"#2F9C8F"},{id:"joana",name:"Joana",hue:"#C77B2A"},{id:"pieter",name:"Pieter",hue:"#5A7A2E"},{id:"lina",name:"Lina",hue:"#A2453A"},{id:"tomas",name:"Tomás",hue:"#4B5BB0"}];
let FAKES = ALLFAKES;
const people = () => [ME, ...(PEER ? [PEER] : []), ...FAKES];
function facPerson(){ if (MODE === "host") return {id:"fac", name:ME.name + " · facilitator", hue:ME.hue}; if (MODE === "guest" && PEER) return {id:"fac", name:PEER.name + " · facilitator", hue:PEER.hue}; return {id:"fac", name:"Alan · facilitator", hue:"#3B4A9A"}; }
const person = id => id === "fac" ? facPerson() : (people().find(p => p.id === id) || {id, name:"Someone", hue:"#555"});
const isFake = id => FAKES.some(f => f.id === id);
const R = rng(7);
const FCOND = {}, FIDN = {};
const RARE = new Set(["I63","I40","I31","I10","I49","I07","I19","I22","I03","I14","I55","I68","I25","I42"]);
const EXTRAFAKES = [{id:"noor",name:"Noor",hue:"#8A5A9E"},{id:"kofi",name:"Kofi",hue:"#B0702F"},{id:"elif",name:"Elif",hue:"#2E7F7A"},{id:"mateo",name:"Mateo",hue:"#6D6F2A"}];
let SIZE = 8;
[...ALLFAKES, ...EXTRAFAKES].forEach(f => { FCOND[f.id] = COND.map(c => c.id).sort(() => R() - .5).slice(0, 3); FIDN[f.id] = IDN.filter(c => R() < (RARE.has(c.id) ? .05 : .3)).map(c => c.id); });

/* ---------------- clock ---------------- */
let SPEED = 10, simNow = Date.now(), lastPerf = performance.now();
const now = () => MODE === "solo" ? simNow : Date.now();
let nextFake = Infinity;
function fakeAt(id, key, lo, hi, base){ return base + (lo + hsh(id + "|" + key) * (hi - lo)) * 1000; }
function fakeDone(id, key, lo, hi, base){ const t = fakeAt(id, key, lo, hi, base); if (now() < t){ if (t < nextFake) nextFake = t; return false; } return true; }
function wake(t){ if (t > now() && t < nextFake) nextFake = t; }

/* ---------------- my data ---------------- */
let MY = {f:{}, cond:[], ident:[], x:{}, out:{}, votes:{}, thumb:null, pick:{}, req:null, ans:null, show:null, raised:{}, resh:0, msg:null};
let MYv = 0, PEERD = {}, peerV = 0;
function touch(){ MYv++; publishMe(); }
const pd = id => id === ME.id ? MY : (PEER && id === PEER.id ? PEERD : null);
function flag(id, key, lo = 1, hi = 6, base){ const d = pd(id); if (d) return !!(d.f && d.fi === SH.i && d.f[key]); return fakeDone(id, key, lo, hi, base ?? SH.t0); }
function condOf(id){ const d = pd(id); if (d) return d.cond || []; return FCOND[id]; }
function identOf(id){ const d = pd(id); if (d) return d.ident || []; return FIDN[id]; }

/* ---------------- shared state ---------------- */
let SH = {i:0, t0:Date.now(), seq:0, ph:"silent", qshown:false, flip:false, shownAt:0, round:null, duo:null, poll:null, com:null, gal:null, ifr:null, resh:{}, code:false, galS:60, extra:0, missShown:false, closed:false, msgs:[]};
const owner = () => MODE === "solo" || MODE === "host";
function setSH(fn){ fn(SH); SH.seq++; publishMe(); }

const LINEUPS = [
 ["Most recently joined the company","Longest in the company"],
 ["Fewest pets","Most pets"],
 ["Speaks the fewest languages","Speaks the most languages"],
 ["Youngest","Oldest"],
 ["More introverted and reserved","More extroverted and expressive"],
 ["Lived in the fewest homes","Lived in the most homes"],
 ["Finds it easiest to ask for help","Prefers to figure things out alone"]];
const LINEUP_SAY = [
 "Without talking, line up from the person who most recently joined the company to the person who has been here the longest.",
 "Without talking, line up from the person who has the fewest pets to the person who has the most.",
 "Without talking, line up from the person who speaks the fewest languages to the person who speaks the most.",
 "Without talking, line up from youngest to oldest.",
 "Without talking, line up from more introverted and reserved to more extroverted and expressive.",
 "Without talking, line up from the person who has lived in the fewest homes to the person who has lived in the most.",
 "Without talking, line up from the person who finds it easiest to ask for help to the person who prefers to figure things out alone."];
const SAY = {
 welcome: "Welcome everyone to the iN-Clue Kick-off. This session is the first step of a journey that can take 6 to 12 months.",
 survey: "Before we start, I share a code on your screen. Use it to open the six questions and answer them. We continue when everyone has answered.",
 noscreens: "One agreement before we start: please do not take screenshots or pictures of the screen. What we share here stays here.",
 choose: "Nine cards will appear on your screen, but you can only choose 3 of them. Choose the 3 that answer this question: “In a conversation with someone, I like it when…” You have about 2 minutes.",
 round: "I will start with one person. That person shares one conversation condition, and if you chose that one too, you can raise your hand.",
 brief3: F.F19 + "\n\n" + F.F20 + "\n\n" + F.F21,
 brief45: "I will now make new duos. In your duo room, the app shows you the cards you have in common. Each of you chooses one of those cards; you have 1 minute to choose. Then you have 2 minutes to talk about how what you share can strengthen your relationship.",
 diff46: "Stay in your duo. We now do the opposite: you only see the cards you don't have in common. Each of you chooses one of the other person's cards. Then you have 2 minutes to talk about how this difference can be an advantage in your relationship.",
 back47: "Welcome back. Did you learn something?",
 gallery: "We will now see each other's chosen cards. We observe this in silence, without comments. See this as a great opportunity to see each other in another way. For each person you will have 1 minute. Focus mostly on the red and green cards.",
 brief53: "We will create new duos, and you will see each other's red and green cards. Look at them carefully and click one card that intrigues you. Ask if the person wants to share how this card specifically affects their daily life or work life. They can refuse and ask you to choose another card. You have 3 minutes, then we change roles. It is a conversation: feel free to ask questions or to refuse them, and being quiet is also okay.",
 missing: "You will now see on your screen the red and green cards that nobody has taken. This could be because people don't feel safe to share, or because people with these identity parts are not working in our team.",
 reflect: "Why are those people not in our team? Some reasons are logical, some maybe less. In the follow-ups we will ask ourselves what we can do so that everyone, with all their aspects, is welcome.",
 post: "Please open the six questions again with the code on your screen and answer them. When you come back, you can dissolve your choices. None of the choices, yours or anyone else's, are kept in any system.",
 follow: F.F50.replace("next month", "next months"),
 gift: "These are the 6 ingredients we experienced today. Together they are the basis of a psychologically safe work environment. You can download this card.",
 thumbs: "What did you think of this Kick-off? Thumb up, in the middle, or down.",
 end: "Thank you. If you like, you can leave a message about how you experienced this Kick-off."};
const STEPS = [
 {id:"L.1",ch:"L",kind:"welcome",say:SAY.welcome,vis:"S"},
 {id:"L.2",ch:"L",kind:"survey",say:SAY.survey},
 {id:"L.3",ch:"L",kind:"noscreens",say:SAY.noscreens,vis:"S"},
 {id:"1.1",ch:"1",kind:"card",f:["F02"],img:"F2",vis:"S"},
 {id:"1.2",ch:"1",kind:"torow",say:"Let's form one row. Everyone gets a random place in it. Find yourself in the row; then we start with the first question.",act:"Wait until everyone has found their place in the row, then go to the first question."},
 ...LINEUPS.map((e, n) => ({id:"1." + (4 + n), ch:"1", kind:"lineup", ends:e, say:LINEUP_SAY[n] + " Once you think you're done, talk to check."})),
 {id:"1.11",ch:"1",kind:"takeaway",f:["F10"],img:["F17","F18"],vis:"S"},
 {id:"2.1",ch:"2",kind:"card",f:["F11","F12"],img:"F19",vis:"S",texts:[SAY.choose]},
 {id:"2.2",ch:"2",kind:"choose3",say:"The cards are on everyone's screen. Choose your 3 cards; you have about 2 minutes."},
 {id:"2.3",ch:"2",kind:"round",say:SAY.round},
 {id:"2.4",ch:"2",kind:"takeaway",f:["F17"],img:["F45","F46"],vis:"S"},
 {id:"3.1",ch:"3",kind:"card",f:["F18"],img:"F47",vis:"S",texts:["In a moment you go into a duo room with one other person. Your 3 conversation conditions go with you. Before you can start, you'll have to accept each other's conversation conditions.\nYou get three questions, 3 minutes each. Share the time equally.\nShare at your own comfort level."],extraSay:SAY.brief3},
 {id:"3.3",ch:"3",kind:"duo3",say:"(Rooms run on their own. Questions appear in each room.)",vis:"Q"},
 {id:"3.4",ch:"3",kind:"poll",f:["F28","F29"]},
 {id:"3.5",ch:"3",kind:"takeaway",f:["F30"],img:["F59","F60"],vis:"S"},
 {id:"4.1",ch:"4",kind:"card",f:["F31","F32"],img:"F62",vis:"S",ready:true,texts:["Our identity is layered. Let's explore that.","You will get almost 70 different identity cards. For every card that is part of you, click Yes. For every card that is not part of you, click No.\nYou can take as many as you want.","Do this at your own comfort level, as we will share them afterwards.\nYou have about 3 minutes to go through them, so don't overthink it.\nAre you ready?"]},
 {id:"4.2",ch:"4",kind:"swipe",f:["F33","F34"]},
 {id:"4.3",ch:"4",kind:"sort",say:"The application will now organize your cards by colour. The first row, closest to you, holds the yellow cards; above it the red cards; on top the green cards.\n\nIf you want to take a card out, just click on it. If you clicked by mistake, use the Back button to get it back.",act:"Say that people can still take a card out by clicking on it, and use Back if they clicked by mistake. This is not written on their screen."},
 {id:"4.4",ch:"4",kind:"brieftext",say:SAY.brief45,screen:"New duos. You will see the cards you have in common. Each of you chooses one card: you have 1 minute. Then you talk together for 2 minutes: how can what you share strengthen your relationship?"},
 {id:"4.5",ch:"4",kind:"common",say:"(Rooms run on their own.)",mode:"same",q:"What is the added value of having these parts in common in your relationship?"},
 {id:"4.6",ch:"4",kind:"common",say:SAY.diff46,mode:"diff",q:"What advantage can this difference bring to your relationship?"},
 {id:"4.7",ch:"4",kind:"back",say:SAY.back47},
 {id:"4.8",ch:"4",kind:"takeaway",f:["F40"],img:["F209","F210"],own:true,vis:"S"},
 {id:"5.1",ch:"5",kind:"card",f:["F41"],img:"F211",vis:"S"},
 {id:"5.2",ch:"5",kind:"gallery",say:SAY.gallery,extraSay:SAY.brief53,texts:["New duos. You will see each other's red and green cards.\nClick one card that intrigues you and ask if the person wants to share how this card affects their daily life or work. They can refuse and ask you to choose another card.\n3 minutes each, then you change roles.\nIt is a conversation: feel free to ask questions or to refuse them. Being quiet is also okay."]},
 {id:"5.4",ch:"5",kind:"ifduo",say:"(Rooms run on their own.)"},
 {id:"5.5",ch:"5",kind:"takeaway",f:["F44"],img:["F215","F216"],own:true,vis:"S"},
 {id:"6.1",ch:"6",kind:"card",tc:["W19","Missing Differences"],say:"Chapter 6. Missing differences.",vis:"S",texts:["You will see on your screen the red and green cards that no one took in this group."]},
 {id:"6.2",ch:"6",kind:"missing",say:SAY.missing,vis:"S"},
 {id:"6.3",ch:"6",kind:"reflect",say:SAY.reflect},
 {id:"6.4",ch:"6",kind:"takeaway",f:["F47"],img:["F219","F220"],vis:"S"},
 {id:"C.1",ch:"C",kind:"card",f:["F48"],img:"F221",commit:true,vis:"S"},
 {id:"C.2",ch:"C",kind:"post",say:SAY.post},
 {id:"C.3",ch:"C",kind:"follow",say:SAY.follow},
 {id:"C.4",ch:"C",kind:"gift",say:SAY.gift,vis:"S"},
 {id:"C.5",ch:"C",kind:"thumbs",say:SAY.thumbs},
 {id:"End",ch:"C",kind:"end",say:SAY.end}];
const CHNAME = {L:"Welcome","1":"Chapter 1 · Explore who is here","2":"Chapter 2 · Conversation conditions","3":"Chapter 3 · Connecting","4":"Chapter 4 · Our different layers","5":"Chapter 5 · Explore differences","6":"Chapter 6 · Missing differences",C:"Closure"};
const TONE = {L:"Warm and calm.","1":"Curious, happy, light, informal.","2":"Discovering, as if reading the cards for the first time.","3":"More serious, a little excited.","4":"Warm, kind and firm.","5":"Strong, firm and kind. Take your time.","6":"As if you have a surprise.",C:"Serious, kind and firm."};
const st = () => STEPS[SH.i];
const scriptOf = S => S ? [(S.say || (S.f || []).map(id => F[id]).join("\n\n")), S.extraSay || "", S.texts && !S.extraSay && S.kind === "card" && S.id !== "4.1" ? S.texts.join("\n\n") : "", S.id === "4.1" ? S.texts.join("\n\n") : ""].filter(Boolean).join("\n\n") : "";

/* duo partners: in the live test the two real people meet in chapters 3 and 5; chapter 4 uses a simulated partner so 4 and 5 never repeat */
const FDUOS = {3:["wei","marc","aicha","joana","pieter","lina","tomas"],4:["joana","marc","lina","aicha","tomas","wei","pieter"],5:["tomas","marc","pieter","aicha","lina","wei","joana"]};
function partner(ch){ if (PEER && ch !== 4) return PEER.id; if (PEER && ch === 4) return "joana"; return FDUOS[ch][0]; }
function rooms(ch){ const p = partner(ch); const rest = people().map(x => x.id).filter(x => x !== ME.id && x !== p); const out = [[ME.id, p]]; for (let i = 0; i < rest.length; i += 2) out.push(rest.slice(i, i + 2)); return out; }

/* ---------------- step changes (owner) ---------------- */
function goStep(i){
  if (!owner()) return;
  i = Math.max(0, Math.min(STEPS.length - 1, i));
  setSH(s => { s.i = i; s.t0 = now(); s.ph = "silent"; s.qshown = false; s.flip = false; s.shownAt = 0; s.round = null; s.duo = null; s.poll = null; s.gal = null; s.ifr = null; s.code = false; s.extra = 0; s.missShown = false; s.closed = false; s.txt = false; s.ti = 0; s.tiAt = 0; s.open = false; s.fuShown = false;
    const k = STEPS[i].kind;
    if (k === "round") s.round = {speaker:null, card:null, cardT0:0, heard:[], spoken:[], doneAt:0, spT0:now(), done:false};
    if (k === "duo3") s.duo = {ph:"checkin", qn:0, until:0};
    if (k === "poll" || k === "thumbs") s.poll = {qi:0, qT0:now(), advAt:0};
    if (k === "common"){ if (STEPS[i].mode === "same" || !s.com) s.com = {}; s.com = {ph: STEPS[i].mode === "same" ? "closed" : "shown", t0:now(), shownAt:now(), auto:{}, mode:STEPS[i].mode}; }
    else s.com = null;
    if (k === "gallery") s.gal = {idx:0, started:false, slideT0:now(), order:people().map(p => p.id).sort((a, b) => hsh(a + "g") - hsh(b + "g"))};
    if (k === "ifduo") s.ifr = {ph:"arrive", until:0, t:now()};
  });
}
let lastStepSeen = -1;
function onStepChanged(){
  MY.f = {}; MY.fi = SH.i; MY.show = null; MY.req = null; MY.ans = null; MY.raised = {};
  const k = st().kind;
  if (k === "swipe"){ MY.deckPos = 0; MY.hist = []; MY.ident = []; MY.didSwipe = true; MY.swStarted = false; }
  if (["round","duo3","common","ifduo"].includes(k) && (!MY.cond || MY.cond.length < 3)) MY.cond = ["C1","C4","C7"];
  if (["sort","textcard","common","back","takeaway","gallery","brief","ifduo","missing","post"].includes(k) && SH.i > STEPS.findIndex(x => x.kind === "swipe") && !MY.didSwipe && !MY.ident.length){ const r = rng(11); MY.ident = IDN.filter(() => r() < .3).map(c => c.id); }
  touch();
}

/* ---------------- owner logic ---------------- */
function surveyDone(id){ const d = pd(id); if (d) return !!d.svy; return fakeDone(id, "svy", 8, 40, SH.t0); }
function ownerLogic(){
  const s = SH, k = st().kind, t = now();
  if (k === "round" && s.round && !s.round.done){
    const r = s.round; if (!r.speaker) return;
    if (!r.card){
      const left = condOf(r.speaker).filter(c => !r.heard.includes(c));
      if (!left.length){
        const nx = people().map(p => p.id).find(id => !r.spoken.includes(id) && condOf(id).some(c => !r.heard.includes(c)));
        if (!nx){ setSH(s => { s.round.done = true; }); return; }
        setSH(s => { s.round.speaker = nx; s.round.spoken.push(nx); s.round.spT0 = t; }); return;
      }
      if (isFake(r.speaker)){ if (t >= r.spT0 + 2500) setSH(s => { s.round.card = left[0]; s.round.cardT0 = t; s.round.doneAt = 0; }); else wake(r.spT0 + 2500); }
      else { const d = pd(r.speaker); if (d && d.show && left.includes(d.show)) setSH(s => { s.round.card = d.show; s.round.cardT0 = t; s.round.doneAt = 0; }); }
      return;
    }
    const holders = people().map(p => p.id).filter(id => id !== r.speaker && condOf(id).includes(r.card));
    if (holders.every(id => raisedHand(id, r)) && !r.doneAt) setSH(s => { s.round.doneAt = t + 3000; });
    else if (r.doneAt && t >= r.doneAt) setSH(s => { s.round.heard.push(s.round.card); s.round.card = null; s.round.spT0 = t; s.round.doneAt = 0; });
    else if (r.doneAt) wake(r.doneAt);
  }
  if (k === "duo3" && s.duo){
    const d = s.duo, p = partner(3);
    if (d.ph === "checkin" && flag(ME.id, "respect") && flag(p, "respect", 1, 3)) setSH(s => { s.duo = {ph:"recto", qn:1, until:t + 10000, rt0:t}; });
    else if (d.ph === "recto" && (t >= d.until || (flag(ME.id, "ready" + d.qn) && flag(p, "ready" + d.qn, 1.5, 4, d.rt0)))) setSH(s => { s.duo = {ph:"think", qn:d.qn, until:t + 10000}; });
    else if (d.ph === "think" && t >= d.until) setSH(s => { s.duo = {ph:"q", qn:d.qn, until:t + 180000}; });
    else if (d.ph === "q" && t >= d.until) setSH(s => { s.duo = d.qn < 3 ? {ph:"recto", qn:d.qn + 1, until:t + 10000, rt0:t} : {ph:"back", qn:3, until:t + 15000}; });
    else if (d.ph === "back" && t >= d.until) goStep(SH.i + 1);
    else wake(d.until);
  }
  if (k === "poll" && s.poll){
    const p = s.poll, all = people().every(x => voteOf(x.id, p.qi));
    if (all && !p.advAt && p.qi < 3) setSH(s => { s.poll.advAt = t + 4000; });
    else if (p.advAt && t >= p.advAt) setSH(s => { s.poll = {qi:p.qi + 1, qT0:t, advAt:0}; });
    else if (p.advAt) wake(p.advAt);
  }
  if (k === "common" && s.com){
    const c = s.com, p = partner(4), mode = st().mode;
    const revealed = flag(ME.id, "reveal") || (pd(p) && flag(p, "reveal")) || (!pd(p) && fakeDone(p, "reveal", 5, 9, c.t0));
    if (c.ph === "closed" && revealed) setSH(s => { s.com.ph = "shown"; s.com.shownAt = t; });
    if (c.ph === "shown"){
      const a = pickOf(ME.id), b = pickOf(p);
      if (a && b) setSH(s => { s.com.ph = "talk"; s.com.talkEnd = t + 120000; });
      else if (t >= c.t0 + 60000 && !c.autoDone) setSH(s => { s.com.autoDone = true; [ME.id, p].forEach(id => { const set = pickSet(mode, id); if (!pickOf(id) && set.length) s.com.auto[id] = set[Math.floor(hsh(id + SH.i) * set.length)]; }); if (!pickSet(mode, ME.id).length && !pickSet(mode, p).length){ s.com.ph = "talk"; s.com.talkEnd = t + 120000; } });
      else wake(c.t0 + 60000);
    }
    if (c.ph === "talk"){ if (t >= c.talkEnd){ if (mode === "diff") setSH(s => { s.com.ph = "thanks"; s.com.until = t + 30000; }); else goStep(SH.i + 1); } else wake(c.talkEnd); }
    if (c.ph === "thanks"){ if (t >= c.until) goStep(SH.i + 1); else wake(c.until); }
  }
  if (k === "gallery" && s.gal && s.gal.started){ const g = s.gal; if (g.idx < g.order.length && t >= g.slideT0 + s.galS * 1000) setSH(s => { s.gal.idx++; s.gal.slideT0 = t; }); else if (g.idx < g.order.length) wake(g.slideT0 + s.galS * 1000); }
  if (k === "ifduo" && s.ifr){
    const r = s.ifr, p = partner(5);
    if (r.ph === "arrive" && (flag(ME.id, "showcards") || (pd(p) && flag(p, "showcards")) || (!pd(p) && fakeDone(p, "showcards", 8, 14, r.t)))) setSH(s => { s.ifr = {ph:"ask1", until:t + 180000, t}; });
    else if (r.ph === "ask1" && t >= r.until) setSH(s => { s.ifr = {ph:"ask2", until:t + 180000, t}; });
    else if (r.ph === "ask2" && t >= r.until) setSH(s => { s.ifr = {ph:"thanks", until:t + 30000, t}; });
    else if (r.ph === "thanks" && t >= r.until) goStep(SH.i + 1);
    else if (r.until) wake(r.until);
  }
}
function raisedHand(id, r){ const d = pd(id); if (d) return !!(d.raised && d.raised[r.card]); return fakeDone(id, "r" + r.card, 1.5, 5, r.cardT0); }
function voteOf(id, qi){ const d = pd(id); const k = st().kind; if (d) return k === "thumbs" ? d.thumb : (d.votes && d.votes[qi]);
  if (!SH.poll || !fakeDone(id, (k === "thumbs" ? "th" : "v") + qi, 1, 6, SH.poll.qT0)) return null;
  return k === "thumbs" ? ["up","up","mid","up","down"][Math.floor(hsh(id + "th") * 5)] : (hsh(id + "vv" + qi) < .85 ? "up" : "down"); }
function comSet(mode, p){ const a = new Set(identOf(ME.id)), b = new Set(identOf(p));
  return mode === "same" ? [...a].filter(i => b.has(i)) : [...[...a].filter(i => !b.has(i)), ...[...b].filter(i => !a.has(i))]; }
/* the cards a person may pick: in common (same), or the other person's cards they don't have (diff) */
function pickSet(mode, id){ const p = partner(4), other = id === ME.id ? p : ME.id; const mine = new Set(identOf(id)), theirs = identOf(other);
  return mode === "same" ? theirs.filter(i => mine.has(i)) : theirs.filter(i => !mine.has(i)); }
function pickOf(id){ const d = pd(id), key = "pick" + SH.i; const auto = SH.com && SH.com.auto && SH.com.auto[id];
  if (d) return (d.pick && d.pick[key]) || auto || null;
  const set = pickSet(st().mode, id); if (!SH.com || SH.com.ph === "closed" || !set.length) return auto || null;
  return fakeDone(id, key, 8, 25, SH.com.shownAt) ? set[Math.floor(hsh(id + key) * set.length)] : (auto || null); }
function chooseCount(id){ const d = pd(id); if (d) return (d.cond || []).length; const base = SH.t0; return [1,2,3].filter(n => fakeDone(id, "c" + n, 4 + n * 8, 14 + n * 18, base)).length; }
function swipePos(id){ const d = pd(id); if (d) return d.deckPos || 0; const rate = 1.6 + hsh(id + "rate") * 1.6; const p = Math.floor((now() - SH.t0) / 1000 / rate); return Math.min(IDN.length, Math.max(0, p)); }

/* ---------------- renderers ---------------- */
const MIC = `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M6 1.5a1.6 1.6 0 0 1 1.6 1.6v2.2M4.4 3.6v1.6A1.6 1.6 0 0 0 7 6.6M3 5.5a3 3 0 0 0 5 2.2M6 8.6V10.5" stroke="#fff" stroke-width="1.2" fill="none" stroke-linecap="round"/></svg>`;
const THUMB = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 21h4V9H2v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z"/></svg>`;
const THUMBD = THUMB.replace('<svg ', '<svg style="transform:rotate(180deg)" ');
const THUMBM = THUMB.replace('<svg ', '<svg style="transform:rotate(-90deg)" ');
function face(id, o = {}){ const p = person(id); const me = id === ME.id; const real = PEER && id === PEER.id;
  return `<div class="face ${me?"me":""} ${o.hi?"hi":""} ${o.drag?"drag":""}" data-id="${esc(id)}" style="background:linear-gradient(140deg, ${p.hue}, ${p.hue}99)">
    <span class="ini">${esc(p.name.slice(0, 1))}</span><span class="nm">${esc(p.name)}${me?" (you)":""}</span>
    ${real ? `<span class="call">live</span>` : ""}${o.badge ? `<span class="badge ${o.bc||""}">${esc(o.badge)}</span>` : ""}${o.muted ? `<span class="mute">${MIC}</span>` : ""}</div>`; }
function faces(ids, o = {}){ return `<div class="faces ${o.size||""}">${ids.map(id => face(id, o.each ? o.each(id) : {})).join("")}</div>`; }
const everyone = () => people().map(p => p.id);
const cimg = (key, cls = "", extra = "") => `<div class="cw ${cls}" ${extra}><img class="cimg" src="${IMG[key]}" alt=""></div>`;
const facSide = (inner, note) => `<div class="withfac">${inner}<div class="facbox">${face("fac")}${note ? `<small>${esc(note)}</small>` : ""}</div></div>`;
function textcard(art, text, box, cls = "md", align = ""){ return `<div class="cw ${cls} tc ${align}"><img class="cimg" src="${IMG[art]}" alt=""><div class="tbox" style="left:${box[0]}%;top:${box[1]}%;width:${box[2]}%;height:${box[3]}%">${esc(text)}</div></div>`; }
const BOX1 = [9.7, 36, 80.6, 28], BOX19 = [9.7, 44.4, 80.6, 11.5], BOX206 = [9.7, 17, 80.6, 66];
const SEENM = new Map(); let APN = 0;
function phaseKey(){ return [SH.i, SH.com && SH.com.ph, SH.ifr && SH.ifr.ph, SH.duo && SH.duo.ph, SH.ti, SH.gal && SH.gal.idx, SH.round && SH.round.done].join(","); }
function appearStyle(id){ const k = phaseKey() + "|" + id, p = performance.now(); let s = SEENM.get(k); if (s == null){ s = p + Math.min(APN++, 20) * 60; SEENM.set(k, s); }
  return p - s < 900 ? {cls:"appear", style:`animation-delay:${((s - p) / 1000).toFixed(3)}s`} : {cls:"", style:""}; }
function mini(id, o = {}){ const c = IDMAP[id] || CMAP[id]; const tag = o.btn || o.rm ? "button" : "div"; const ap = o.style ? {cls:"", style:""} : appearStyle(id);
  return `<${tag} ${o.btn?`type="button" data-pick="${id}"`:""}${o.rm?`type="button" data-rm="${id}" aria-label="Take out: ${esc(c.text)}"`:""} class="mini ${c.colour} ${ap.cls} ${o.pick?"pick":""} ${o.dim?"dim":""}" style="${o.style || ap.style}">${esc(c.text)}</${tag}>`; }
function spread(ids, magic){ ids = [...ids].sort((a, b) => IDMAP[a].number - IDMAP[b].number); let n = 0;
  return `<div class="spread">${["green","red","yellow"].map(col => `<div class="rowc ${magic?"magic":""}">${ids.filter(i => IDMAP[i].colour === col).map(i => mini(i, {style: magic ? `animation-delay:${(n++)*.07}s` : ""})).join("")}</div>`).join("")}</div>`; }
const ownSpread = () => `<div class="ownspread"><b>Your cards</b>${spread(MY.ident)}</div>`;
const mmss = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`; };
function tlText(rem, o){ return (o.pre || "") + (o.fmt === "s" ? Math.ceil(Math.max(0, rem)) + " s" : o.fmt === "mmss" ? mmss(rem) : ""); }
function timeline(until, totalS, o = {}){ const rem = (until - now()) / 1000 - (o.sub || 0); const pct = Math.max(0, Math.min(100, rem / totalS * 100));
  return `<div class="tlw" data-until="${until}" data-total="${totalS}" data-sub="${o.sub||0}" data-pre="${esc(o.pre||"")}" data-fmt="${o.fmt||""}"><div class="tl ${o.red?"red":""}"><i style="width:${o.red && o.full ? 100 : pct}%"></i></div>${o.fmt||o.pre?`<span class="lbl">${esc(tlText(rem,o))}</span>`:""}</div>`; }
const cu = until => `<span data-cu="${until}">${Math.ceil(Math.max(0, (until - now()) / 1000))}</span>`;
function circle(center, o = {}){ const ids = ["fac", ...everyone()], n = ids.length;
  return `<div class="circle ${o.row?"torow":""} ${o.under?"tall":""}">${ids.map((id, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; const x = 50 + 41 * Math.cos(a), y = 50 + (o.under ? 37 : 39.5) * Math.sin(a); const e = o.each ? (o.each(id) || {}) : {};
    const tg = o.row ? rowTarget(id) : null;
    return `<div class="seat ${e.away?"away":""}" style="${n > 9 ? "width:14%;" : ""}left:${x.toFixed(2)}%;top:${y.toFixed(2)}%" ${tg ? `data-tx="${tg[0]}" data-ty="${tg[1]}" data-tw="${tg[2]}"` : ""}>${face(id, e)}${o.under && id !== "fac" ? `<div class="under">${o.under(id)}</div>` : ""}</div>`; }).join("")}<div class="ccenter ${o.wide?"wide":""}">${center}</div></div>`; }
function textCenter(S, base){ const ti = SH.ti || 0; if (!S.texts || !ti) return base;
  const out = ti === 1 && base ? `<div class="out">${base}</div>` : "";
  return `<div class="xfade" data-k="${ti}">${out}<div class="in panel-txt" style="animation-delay:${out ? ".9s" : "0s"}">${S.texts[ti - 1].split("\n").map(p => `<p>${esc(p)}</p>`).join("")}</div></div>`; }
function readyOf(id){ const d = pd(id); if (d) return !!(d.f && d.fi === SH.i && d.f.ready41); return fakeDone(id, "ready41", 2, 9, SH.tiAt || SH.t0); }
function allReady(){ return everyone().every(readyOf); }
function rowTarget(id){ const o = rowOrder(), n = o.length, two = n > 8; if (id === "fac") return [50, 17, two ? 14 : 20];
  const i = o.indexOf(id); if (!two) return [(7 + i * (86 / Math.max(1, n - 1))).toFixed(2), 74, 11];
  const per = Math.ceil(n / 2), r = Math.floor(i / per), c = i % per; return [(7 + c * (86 / Math.max(1, per - 1))).toFixed(2), r ? 86 : 66, 11]; }
function animateRow(){ const seats = document.querySelectorAll(".circle.torow .seat[data-tx]"); if (!seats.length) return;
  const go = () => seats.forEach(s => { s.style.left = s.dataset.tx + "%"; s.style.top = s.dataset.ty + "%"; s.style.width = s.dataset.tw + "%"; });
  if (ROWDONE === SH.i){ seats.forEach(s => s.style.transition = "none"); go(); return; }
  ROWDONE = SH.i; requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(go, 700))); }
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
function myCondBox(){ const c = MY.cond || []; if (!c.length) return ""; return `<aside class="mycond" aria-label="Your conversation conditions"><b>Your conditions</b>${c.map(x => mini(x)).join("")}</aside>`; }
function head(where, meta){ const chs = ["1","2","3","4","5","6"], cur = st().ch, ci = chs.indexOf(cur);
  return `<div class="screen-head"><div><div class="where">${esc(where)}</div><div class="meta">${esc(meta||"")}</div></div><div class="chapters" aria-label="Journey">${chs.map((c, i) => `<i class="${i<ci||cur==="C"?"done":""} ${c===cur?"now":""}"></i>`).join("")}</div></div>`; }
const chTitle = S => S.ch !== "L" && S.ch !== "C" ? `<div class="chtitle">Chapter ${S.ch}</div>` : "";

/* ---------------- participant screen ---------------- */
function participant(){
  const S = st(), t = now(); let h = "", where = CHNAME[S.ch], meta = "Main room · everyone", corner = "";
  if (SH.closed) return `<section class="screen">${head("Closed", "")}<div class="body"><div class="center"><span class="bigsay">The session is closed. Thank you.</span></div></div></section>`;
  switch (S.kind){
   case "welcome": meta = "Before the session";
    h = `<div class="center">${circle(textcard("W1", "Welcome to the iN-Clue Kick-off.\nThis is part of a journey that can take 6 to 12 months.", BOX1, ""))}<span class="banner">You are in. The facilitator will start soon.</span></div>`; break;
   case "survey": meta = "Six questions";
    { const inner = MY.svy ? `<span class="bigsay" style="font-size:1.15rem">Thank you for answering the six questions.</span><span class="meter">${everyone().filter(surveyDone).length} of ${everyone().length} in the circle</span>`
      : MY.svyStep === "q" ? `<div class="lob compact"><b>Six short questions</b><p class="hint">In the real version the six questions from eco.in-clue.me appear here.</p><button class="btn" type="button" id="surveydone">I have answered the 6 questions</button></div>`
      : `<div class="lob compact"><b>Open the six questions</b>${SH.code ? `<div class="codebox"><span>Your code</span><b>${esc(SH.code)}</b></div>` : `<p class="hint">The facilitator will show the code on your screen.</p>`}<label class="hint" for="code">Enter the code</label><input id="code" inputmode="numeric" autocomplete="off" maxlength="8" value="${esc(MY.codeTry||"")}"><button class="btn" type="button" id="codego">Continue</button>${MY.codeErr?`<p class="err">This code is not right. Check it with your facilitator.</p>`:""}</div>`;
      h = `<div class="center">${circle(inner, {wide:true, each:id => id === "fac" ? {} : (surveyDone(id) ? {} : {away:true, badge:"answering", bc:"grey"})})}</div>`; } break;
   case "noscreens": h = `<div class="center">${circle(`<span class="bigsay" style="font-size:1.1rem">Please do not take screenshots or pictures of the screen.</span><p class="hint">What we share here stays here.</p><button class="btn" type="button" id="noshot" ${MY.f.noshot?"disabled":""}>${MY.f.noshot?"Agreed":"I agree"}</button>`, {wide:true, each:id => ({badge: id !== "fac" && flag(id, "noshot", 1, 6) ? "agreed" : null})})}</div>`; break;
   case "card": { const base = S.tc ? textcard(S.tc[0], S.tc[1], BOX19, "") : cimg(S.img); const ti = SH.ti || 0, lastText = S.texts && ti === S.texts.length;
    const each = S.commit ? (id => ({badge: flag(id, "commit", 1, 5) ? "committed" : null})) : (S.ready && lastText ? (id => id === "fac" ? {} : ({badge: readyOf(id) ? "ready" : null})) : null);
    h = `<div class="center">${chTitle(S)}${circle(textCenter(S, base), {wide: ti > 0, each})}${S.ready && lastText ? `<button class="btn" type="button" id="ready41" ${MY.f.ready41?"disabled":""}>${MY.f.ready41?"You are ready":"I'm ready"}</button>` : ""}${S.commit ? `<button class="btn" type="button" id="commit" ${MY.f.commit?"disabled":""}>${MY.f.commit?"You committed":"I commit"}</button>` : ""}</div>`; } break;
   case "brieftext": h = `<div class="center">${circle(SH.txt ? `<div class="panel-txt"><p>${esc(S.screen)}</p></div>` : `<span class="hint">Listen to the facilitator.</span>`, {wide:true})}</div>`; break;
   case "takeaway": meta = "Reading moment";
    { const card = `<div class="tkcard ${FRESH?"flip":""}">${cimg(SH.flip ? S.img[1] : S.img[0], "")}</div>`;
      if (S.own) h = `<div class="tklayout big">${card}<div class="tkside"><div class="faces two">${face("fac")}${face(ME.id)}</div>${ownSpread()}</div></div>`;
      else { const ids = ["fac", ...everyone()], half = Math.ceil(ids.length / 2), cols = half > 3 ? "two" : "one";
        h = `<div class="tk3"><div class="tkcol ${cols}">${ids.slice(0, half).map(id => face(id)).join("")}</div>${card}<div class="tkcol ${cols}">${ids.slice(half).map(id => face(id)).join("")}</div></div>`; } } break;
   case "row": { const n = everyone().filter(id => flag(id, "inrow", 1, 6)).length;
    h = `<div class="center"><p class="hint">Please stand up behind your camera.</p>${faces(everyone(), {each:id => ({badge: flag(id, "inrow", 1, 6) ? "standing" : null})})}
      <button class="btn" type="button" id="inrow" ${MY.f.inrow?"disabled":""}>I'm standing</button><span class="meter">${n} of ${everyone().length} standing</span></div>`; } break;
   case "torow": h = `<div class="center">${circle(`<span class="bigsay fadein" style="font-size:1.15rem;animation-delay:1.8s">Find yourself in the row.</span>`, {wide:true, row:true})}</div>`; break;
   case "greet": { const order = rowOrder(); const mi = order.indexOf(ME.id); const L = order[mi - 1], Rr = order[mi + 1];
    h = `<div class="center"><span class="banner">Everyone's microphone is open. Greet the people on your left and your right in your own way.</span>
      <div class="faces lg" style="grid-template-columns:repeat(3,minmax(0,1fr));max-width:1000px">${L ? face(L, {badge:"on your left", bc:"hand"}) : "<div></div>"}${face(ME.id)}${Rr ? face(Rr, {badge:"on your right", bc:"hand"}) : "<div></div>"}</div></div>`; } break;
   case "lineup": { meta = SH.ph === "silent" ? "Silent line-up · microphones off" : "Check · talk and adjust"; const order = rowOrder(); const out = everyone().filter(id => isOut(id)); const meOut = isOut(ME.id);
    const two = order.length > 8, cols = two ? Math.ceil(order.length / 2) : order.length;
    h = `<div class="center"><div class="facbig ${two?"small":""}">${face("fac")}</div>
      ${SH.qshown ? `<span class="banner ${SH.ph==="silent"?"silent":""}">${SH.ph==="silent"?"Without talking. Drag your own face into place.":"Now talk with each other and check the order."}</span><div class="lineup-ends"><span>← ${esc(S.ends[0])}</span><span>${esc(S.ends[1])} →</span></div>` : `<span class="banner">Listen to the facilitator.</span>`}
      <div class="faces" id="lineup" style="grid-template-columns:repeat(${Math.max(1,cols)},minmax(0,1fr))">${order.map(id => face(id, {drag:id===ME.id && SH.qshown, muted:SH.ph==="silent"})).join("")}</div>
      ${meOut || !SH.qshown ? "" : `<div class="row-btns"><button class="btn ghost" type="button" id="mvL">← Move</button><button class="btn ghost" type="button" id="mvR">Move →</button></div>`}
      ${out.length ? `<p class="hint">Not in this line-up: ${out.map(id => esc(person(id).name)).join(", ")}</p>` : ""}
      <button class="btn ghost" type="button" id="optout">${meOut ? "Join the line-up again" : "I prefer not to do this one"}</button></div>`; } break;
   case "choose3": { const sel = new Set(MY.cond || []);
    const cardsAt = SH.t0, end = cardsAt + 120000, over = t >= end; wake(cardsAt); wake(end);
    h = `<div class="center"><h2 style="font-size:1.5rem">${esc(F.F14)}</h2>
      ${t < cardsAt ? `<p class="hint">The cards are coming…</p>` : `${over ? timeline(end, 1, {red:true, full:true, pre:"Time is up · finish your choice"}) : timeline(end, 120, {fmt:"mmss"})}<p class="hint">Choose 3 cards · ${sel.size} / 3</p>
      <div class="deal ${FRESH2?"anim":""}">${COND.map((c, i) => `<button type="button" class="pickable ${sel.has(c.id)?"on":""} ${!sel.has(c.id)&&sel.size>=3?"off":""}" data-c="${c.id}" aria-pressed="${sel.has(c.id)}" style="animation-delay:${i*.1}s"><img class="cimg" src="${IMG[c.id]}" alt="${esc(c.text)}"></button>`).join("")}</div>`}</div>`; } break;
   case "round": h = roundView(); break;
   case "brief": h = `<div class="center">${circle(`<div class="xfade">${S.from ? `<div class="out">${cimg(S.from)}</div>` : ""}<div class="in panel-txt" style="animation-delay:${S.from ? ".9s" : "0s"}">${S.id === "3.2" ? `<p>In a moment you go into a duo room with one other person. Your 3 conversation conditions go with you. Before you can start, you'll have to accept each other's conversation conditions.</p><p>You get three questions, 3 minutes each. Share the time equally.</p><p><b>Share at your own comfort level.</b></p>` : `<p>New duos. You will see each other's red and green cards.</p><p>Click one card that intrigues you and ask <b>if</b> the person wants to share how this card affects their daily life or work. They can refuse and ask you to choose another card.</p><p>3 minutes each, then you change roles.</p><p><b>It is a conversation: feel free to ask questions or to refuse them. Being quiet is also okay.</b></p>`}</div></div>`, {wide:true})}</div>`; break;
   case "duo3": { const d = SH.duo || {}, p = partner(3); where = "Chapter 3 · Duo room"; meta = `With ${person(p).name}`; corner = partnerCondBox(p);
    if (d.ph === "checkin") h = `<div class="center">${faces([ME.id, p], {size:"lg"})}<div class="minis"><b class="hint" style="width:100%">${esc(person(p).name)}'s conditions</b>${condOf(p).map(c => mini(c)).join("")}</div>
      <p class="hint">You can only move on when you both respect each other's conditions.</p><button class="btn" type="button" id="respect" ${MY.f.respect?"disabled":""}>${MY.f.respect ? "Waiting for " + esc(person(p).name) : "I'll respect your conditions"}</button></div>`;
    else if (d.ph === "recto") h = `<div class="center">${cimg(["F51","F53","F55"][d.qn-1], "md")}<button class="btn" type="button" id="qready" ${MY.f["ready"+d.qn]?"disabled":""}>${MY.f["ready"+d.qn]?"Ready":"Ready for the "+(d.qn>1?"next ":"")+"question?"}</button>${timeline(d.until, 10, {pre:"The question appears in ", fmt:"s"})}</div>`;
    else if (d.ph === "think") h = `<div class="center"><div class="qbar">${esc(F[["F23","F25","F27"][d.qn-1]])}</div><span class="think">Think time · ${cu(d.until)} s</span><p class="convnote">This is a real conversation. Feel free to ask questions, feel free not to answer, and keep an eye on the time.</p>${faces([ME.id, p], {size:"lg"})}</div>`;
    else if (d.ph === "q"){ const half = (d.until - t) <= 90000; if (!half) wake(d.until - 90000);
      h = `<div class="center"><div class="qbar">${esc(F[["F23","F25","F27"][d.qn-1]])}</div>${timeline(d.until, 180, {fmt:"mmss"})}${half ? `<div class="say">Time to switch turns</div>` : ""}${faces([ME.id, p], {size:"lg"})}<p class="convnote">Feel free to ask questions, feel free not to answer, and keep an eye on the time.</p></div>`; }
    else h = `<div class="center">${faces([ME.id, p], {size:"lg"})}<span class="bigsay">Thank each other.</span><span class="meter">Back to the full room in ${cu(d.until)} s</span></div>`; } break;
   case "poll": { const qs = ["Did you like this?","Did you learn something new?","Did you have something in common?","Did you notice any differences?"]; const qi = SH.poll ? SH.poll.qi : 0;
    const ids = everyone(), up = ids.filter(id => voteOf(id, qi) === "up"), dn = ids.filter(id => voteOf(id, qi) === "down");
    h = `<div class="center">${circle(`<h2 style="font-size:1.3rem">${qs[qi]}</h2>
      <div class="row-btns"><button class="btn thumbbtn ${MY.votes[qi]==="up"?"ok":"ghost"}" type="button" data-vote="up">${THUMB}Up</button><button class="btn thumbbtn ${MY.votes[qi]==="down"?"ok":"ghost"}" type="button" data-vote="down">${THUMBD}Down</button></div>
      <span class="meter">${up.length} up · ${dn.length} down</span>`, {wide:true, each:id => id === "fac" ? {} : ({badge: voteOf(id, qi) === "up" ? "up" : voteOf(id, qi) === "down" ? "down" : null, bc: voteOf(id, qi) === "down" ? "grey" : ""})})}
      </div>`; } break;
   case "swipe": { meta = "Private · only you see this"; const end = SH.t0 + 240000 + SH.extra, rem = end - t, red = rem <= 60000, done = (MY.deckPos||0) >= IDN.length || rem <= 0;
    if (!red) wake(end - 60000); wake(end);
    if (false){ h = `<div class="center"><div class="panel-txt"><p>You can take as many cards as you want: all the cards that are part of who you are.</p><p><b>Do this at your own comfort level, as we will share afterwards.</b></p></div><button class="btn" type="button" id="swstart">Start</button>${timeline(end, 240, {fmt:"mmss"})}</div>`; break; }
    if (done){ h = `<div class="center"><span class="banner">${(MY.deckPos||0) >= IDN.length ? "All cards done." : "Time is up. We continue with the cards you chose."}</span><p class="hint">${MY.ident.length} cards are part of who you are.</p></div>`; break; }
    const c = IDN[MY.deckPos||0];
    h = `<div class="center">${red ? timeline(end, 60, {red:true, pre:"Last minute · ", fmt:"mmss"}) : timeline(end, 180, {sub:60, fmt:"mmss"})}
      <div class="swipewrap"><button class="btn big-yn no" type="button" id="swL"><b>No</b><span>not part of me</span></button><div class="cw lg" id="sw" style="touch-action:none;cursor:grab"><img class="cimg" src="${IMG[c.id]}" alt="${esc(c.text)}"></div><button class="btn big-yn" type="button" id="swR"><b>Yes</b><span>part of me</span></button></div>
      <div class="row-btns"><button class="btn ghost" type="button" id="swB" ${(MY.hist||[]).length?"":"disabled"}>Back</button></div>
      <span class="meter">Card ${(MY.deckPos||0)+1} of ${IDN.length} · ${MY.ident.length} chosen</span></div>`; } break;
   case "sort": h = `<div class="center"><p class="hint">Your chosen cards: yellow closest to you, then red, then green.</p>${fallSpread(MY.ident, FRESH, true)}${(MY.removed || []).length ? `<button class="btn ghost" type="button" id="unrm">Back</button>` : ""}</div>`; break;
   case "common": h = commonView(S); corner = partnerCondBox(partner(4)); where = "Chapter 4 · Duo room"; meta = `With ${person(partner(4)).name}`; break;
   case "back": h = `<div class="center">${circle(`<span class="bigsay">Did you learn something?</span>`, {wide:true})}</div>`; break;
   case "gallery": { meta = "Gallery · silent, no comments"; const g = SH.gal; const id = g && g.order[g.idx];
    if (!g || !g.started){ h = `<div class="center"><div class="chtitle">Chapter 5</div>${circle(`<div class="xfade"><div class="out">${cimg("F211")}</div><div class="in panel-txt" style="animation-delay:.9s"><p>We will now see each other's chosen cards, one person at a time.</p><p><b>In silence, without comments.</b> Focus mostly on the red and green cards.</p></div></div>`, {wide:true})}</div>`; break; }
    if (!id){ h = `<div class="center">${circle(SH.ti ? textCenter(S, "") : `<span class="banner">Everyone's cards have been seen.</span>`, {wide:true})}</div>`; break; }
    h = `<div class="center">${timeline(g.slideT0 + SH.galS*1000, SH.galS, {pre:`${g.idx+1} of ${g.order.length} · `, fmt:"s"})}<div class="faces" style="max-width:260px">${face(id, {muted:true})}</div>${bigSpread(identOf(id), FRESH)}</div>`; } break;
   case "ifduo": h = ifView(); corner = partnerCondBox(partner(5)); where = "Chapter 5 · Duo room"; meta = `With ${person(partner(5)).name}`; break;
   case "missing": { const taken = new Set(); everyone().forEach(id => identOf(id).forEach(i => taken.add(i))); const miss = IDN.filter(c => c.colour !== "yellow" && !taken.has(c.id));
    h = `<div class="center">${(false) ? "" : `<span class="banner">Red and green cards nobody took · ${miss.length}</span>${["red","green"].map(col => `<div class="minis ${FRESH?"sparkle":""}" style="max-width:980px">${miss.filter(c => c.colour === col).map((c, i) => mini(c.id, {style:`animation-delay:${(col==="green"?6:0)*.15 + i*.15}s`})).join("")}</div>`).join("")}${faces(everyone())}`}</div>`; } break;
   case "reflect": meta = SH.open ? "Reflection · microphones open" : "Reflection · everyone muted"; h = `<div class="center">${circle(`<span class="hint">${SH.open ? "Your microphone is open." : "Think about it in silence."}</span>`, {wide:true, each:() => ({muted:!SH.open})})}</div>`; break;
   case "post": { const gone = MY.f.dissolved;
    if (!MY.svy2){ h = `<div class="center"><div class="lob"><h2>The six questions, one more time</h2>${SH.code ? `<div class="codebox"><span>Your code</span><b>${esc(SH.code)}</b></div>` : `<p class="hint">The facilitator will show the code on your screen.</p>`}
      ${MY.svy2Step === "q" ? `<p class="hint">In the real version the six questions open here.</p><button class="btn" type="button" id="svy2done">I have answered the 6 questions</button>` : `<label class="hint" for="code">Enter the code</label><input id="code" inputmode="numeric" autocomplete="off" maxlength="8" value="${esc(MY.codeTry2||"")}"><button class="btn" type="button" id="codego2">Continue</button>${MY.codeErr?`<p class="err">This code is not right. Check it with your facilitator.</p>`:""}`}</div></div>`; break; }
    h = `<div class="center"><span class="banner">Thank you for answering the six questions.</span>
      ${gone ? `${performance.now() - MY.goneAt < 3600 ? `<div class="minis dissolving" style="--el:${(performance.now() - MY.goneAt)/1000}">${(MY.keep||[]).map(i => mini(i)).join("")}</div>` : ""}<span class="bigsay">Your choices are gone.</span>` : `${spread(MY.ident)}<button class="btn" type="button" id="dissolve">Dissolve my choices</button>`}
      <p class="hint">None of the choices, yours or anyone else's, are kept in any system.</p></div>`; } break;
   case "follow": h = `<div class="center">${circle(!SH.fuShown ? `<div class="panel-txt fadein"><p><b>The follow-ups</b></p><p>Over the next months the facilitator visits your team regularly. Each follow-up starts from one of today's six ingredients.</p></div>` : `<div class="fu fadein"><div class="fu2"><img class="cimg" src="${IMG.FU5}" alt="Follow-up card, questions 1 to 4"><img class="cimg" src="${IMG.FU6}" alt="Follow-up card, question 5"></div><span class="hint">The follow-ups · over the next months</span></div>`, {wide:true})}</div>`; break;
   case "gift": h = `<div class="center"><h2 style="font-size:1.35rem;max-width:30ch">The 6 ingredients we experienced: the basis of a psychologically safe work environment</h2><div class="withfac"><div class="${FRESH?"flip":""}"><img class="gimg" src="${IMG[MY.giftFlip?"G2":"G1"]}" alt="iN-Clue gift card"></div><div class="facbox">${face("fac")}</div></div><div class="row-btns"><button class="btn ghost" type="button" id="giftflip">${MY.giftFlip?"Show the front":"Turn the card"}</button><button class="btn" type="button" id="giftdl">Download the card</button></div><p class="hint" id="dlnote"></p></div>`; break;
   case "thumbs": { const ids = everyone(); const v = id => voteOf(id, 0);
    h = `<div class="center">${circle(`<h2 style="font-size:1.25rem">What did you think of this Kick-off?</h2>
      <div class="row-btns">${[["up","Up",THUMB],["mid","In the middle",THUMBM],["down","Down",THUMBD]].map(([x,l,ic]) => `<button class="btn thumbbtn ${MY.thumb===x?"ok":"ghost"}" type="button" data-thumb="${x}">${ic}${l}</button>`).join("")}</div>
      <span class="meter">${["up","mid","down"].map(x => ids.filter(id => v(id) === x).length + " " + ({up:"up",mid:"middle",down:"down"})[x]).join(" · ")}</span>`, {wide:true, each:id => id === "fac" ? {} : ({badge: v(id) ? ({up:"up",mid:"middle",down:"down"})[v(id)] : null, bc: v(id) === "down" ? "grey" : ""})})}
      </div>`; } break;
   case "end": h = `<div class="center"><h2 class="chtitle" style="font-size:1.4rem">This is our last 3 minutes together</h2>${timeline(SH.t0 + 180000, 180, {pre:"Time for your message · ", fmt:"mmss"})}${circle(MY.msgSent ? `<div class="msgcenter">${msgWall()}</div>` : `<div class="balloon"><label for="msg">How did you experience this Kick-off? How would you convince colleagues to do the same?</label><textarea class="msgbox" id="msg" maxlength="600">${esc(MY.draft||"")}</textarea><small>By sending, you agree that iN-Clue may use your message.</small><button class="btn" type="button" id="sendmsg">Send my message</button></div>`, {wide:true})}
      ${MY.msgSent ? `<span class="meter">Your message is in the room. Thank you.</span>` : msgWall()}
      </div>`; break;
  }
  return `<section class="screen" aria-label="Participant screen">${head(where, meta)}<div class="body ${ENTER?"enter":""}">${corner}${h}</div></section>`;
}
function isOut(id){ const d = pd(id); return d ? !!(d.out && d.out[SH.i]) : false; }
function xOf(id){ const d = pd(id); if (d){ const x = d.x && d.x[SH.i]; return x == null ? hsh(id + "x" + SH.i) : x; }
  const truth = hsh(id + "truth" + SH.i), start = hsh(id + "x" + SH.i); if (!SH.qshown) return start; if (SH.ph === "check") return truth;
  const bucket = 2500, b = Math.floor(now() / bucket); wake((b + 1) * bucket);
  const k = Math.min(1, (now() - SH.qT) / 25000); return start + (truth - start) * k + (1 - k) * (hsh(id + "n" + b) - .5) * .4; }
function rowOrder(){ return everyone().filter(id => !isOut(id)).sort((a, b) => xOf(a) - xOf(b)); }
function roundView(){
  const r = SH.round; if (!r) return "";
  if (r.done) return `<div class="center">${circle(`<button class="btn" type="button" id="agree" ${MY.f.agree?"disabled":""}>${MY.f.agree?"You agreed":"I agree to respect everyone's conditions"}</button><span class="hint">Your three conditions go with you into every duo room.</span>`,
    {wide:true, under:id => `<div class="tri">${condOf(id).map(c => `<span class="chip ${CMAP[c].colour}">${esc(CMAP[c].text)}</span>`).join("")}</div>`, each:id => id === "fac" ? {} : ({badge: flag(id, "agree", 1, 5, r.doneT || SH.t0) ? "agreed" : null})})}</div>`;
  if (!r.speaker) return `<div class="center">${circle(`<span class="hint">Listen to the facilitator.</span>`, {wide:true})}</div>`;
  const spk = person(r.speaker), meSp = r.speaker === ME.id;
  if (!r.card){
    if (meSp){ const left = (MY.cond||[]).filter(c => !r.heard.includes(c));
      return `<div class="center"><span class="banner">It's your turn. Show one of your cards.</span><div class="deal" style="max-width:520px">${left.map(c => `<button type="button" class="pickable" data-show="${c}"><img class="cimg" src="${IMG[c]}" alt="${esc(CMAP[c].text)}"></button>`).join("")}</div></div>`; }
    return `<div class="center">${circle("", {each:id => ({hi:id===r.speaker, badge:id===r.speaker ? "next" : null})})}</div>`;
  }
  const holders = everyone().filter(id => id !== r.speaker && condOf(id).includes(r.card)); const iHold = holders.includes(ME.id); const up = holders.filter(id => raisedHand(id, r));
  return `<div class="center">${circle(`<div class="fadein" style="width:100%">${cimg(r.card)}</div>`, {each:id => ({hi:id===r.speaker, badge: id === r.speaker ? "showing" : (holders.includes(id) && raisedHand(id, r) ? "hand up" : null), bc: id === r.speaker ? "" : "hand"})})}
      ${iHold ? `<button class="btn" type="button" id="hand" ${MY.raised[r.card]?"disabled":""}>${MY.raised[r.card]?"Your hand is up":"I chose this card too · raise my hand"}</button>` : ""}
      <span class="meter">${esc(spk.name)}${meSp?" (you)":""} shows a condition · ${up.length} ${up.length === 1 ? "hand" : "hands"} up</span>${r.heard.length ? `<div class="minis">${r.heard.map(c => mini(c)).join("")}</div>` : ""}</div>`;
}
function commonView(S){
  const c = SH.com || {}, p = partner(4), t = now();
  const tl = c.ph === "talk" ? timeline(c.talkEnd, 120, {pre:"Talk · ", fmt:"mmss"}) : timeline(c.t0 + 60000, 60, {pre:"Choose a card · ", fmt:"mmss"});
  if (c.ph === "thanks") return `<div class="center">${faces([ME.id, p], {size:"lg"})}<span class="bigsay">Thank each other.</span><span class="meter">Back to the full room in ${cu(c.until)} s</span></div>`;
  if (c.ph === "closed") return `<div class="center">${faces([ME.id, p], {size:"lg"})}<button class="btn" type="button" id="reveal">Show what we have in common</button></div>`;
  const mine = pickOf(ME.id), his = pickOf(p);
  if (c.ph === "talk") return `<div class="center">${tl}<div class="qbar">${esc(S.q)}</div>${faces([ME.id, p], {size:"lg"})}<div class="minis">${[mine, his].filter(Boolean).map(i => mini(i, {pick:true})).join("") || `<p class="hint">No cards this time. Talk about what that could mean.</p>`}</div></div>`;
  const set = pickSet(S.mode, ME.id);
  const intro = S.mode === "diff" ? `<p class="convnote">Now the opposite: you only see the cards you don't have in common. Choose one of ${esc(person(p).name)}'s cards.</p>` : `<p class="hint">These are the cards you have in common. Each of you picks one; your partner does not see your choice yet.</p>`;
  return `<div class="center">${tl}${faces([ME.id, p], {size:"sm"})}${intro}${mine ? `<span class="banner">You chose a card. Waiting for ${esc(person(p).name)}.</span>` : ""}
    <div class="minis">${set.map(i => mini(i, {btn:true, pick:i===mine})).join("") || `<p class="hint">No cards ${S.mode==="same"?"in common":"to choose from"} this time.</p>`}</div></div>`;
}
function ifView(){
  const r = SH.ifr || {}, p = partner(5), t = now();
  const byCol = a => a.filter(i => IDMAP[i].colour !== "yellow").sort((x, y) => (IDMAP[x].colour === "red" ? 0 : 1) - (IDMAP[y].colour === "red" ? 0 : 1) || IDMAP[x].number - IDMAP[y].number);
  const theirs = byCol(identOf(p)), mine = byCol(identOf(ME.id));
  if (r.ph === "arrive") return `<div class="center">${faces([ME.id, p], {size:"lg"})}<span class="banner">You are in the room with ${esc(person(p).name)}. Say hello first.</span><button class="btn" type="button" id="showcards">Show each other's cards</button></div>`;
  if (r.ph === "thanks") return `<div class="center">${faces([ME.id, p], {size:"lg"})}<span class="bigsay">Thank each other.</span><span class="meter">Back to the full room in ${cu(r.until)} s</span></div>`;
  const asking = r.ph === "ask1" ? (PEER ? "host" : ME.id) : (PEER ? "guest" : p);
  const meAsks = asking === ME.id; const half = (r.until - t) <= 90000; if (!half) wake(r.until - 90000);
  const tl = timeline(r.until, 180, {pre:(meAsks ? "You ask · " : person(p).name + " asks · "), fmt:"mmss"});
  const note = `<p class="convnote">It is a conversation: feel free to ask questions or to refuse them. Being quiet is also okay.</p>`;
  if (meAsks){
    const req = MY.req, ans = req ? answerTo(p, req) : null;
    if (ans === "yes") return `<div class="center">${tl}${half ? `<div class="say">Halfway</div>` : ""}${faces([ME.id, p], {size:"lg"})}<div class="sharecard">${mini(req.card)}<span class="hint">${esc(person(p).name)} shares about this card. Listen.</span></div>${note}</div>`;
    return `<div class="center">${tl}${half ? `<div class="say">Halfway</div>` : ""}${faces([ME.id, p], {size:"sm"})}<b class="hint">${esc(person(p).name)}'s green and red cards</b>
      ${ans === "yes" ? "" : `<p class="hint">Choose one green or red card that intrigues you and ask <b>if</b> ${esc(person(p).name)} wants to share how it affects daily life or work.</p>
         ${ans === "no" ? `<span class="banner">${esc(person(p).name)} would rather you choose another card. That's fine.</span>` : req && !ans ? `<span class="banner">Request sent…</span>` : ""}
         <div class="minis">${theirs.map(i => mini(i, {btn: !(req && !ans), dim: ans === "no" && req.card === i})).join("") || `<p class="hint">${esc(person(p).name)} has no green or red cards.</p>`}</div>`}${note}</div>`;
  }
  const inc = incomingReq(p, r);
  if (MY.ans && MY.ans.ans === "yes" && inc && MY.ans.n === inc.n) return `<div class="center">${tl}${half ? `<div class="say">Halfway</div>` : ""}${faces([ME.id, p], {size:"lg"})}<div class="sharecard">${mini(inc.card)}<span class="hint">You share about this card. Take your time.</span></div>${note}</div>`;
  return `<div class="center">${tl}${half ? `<div class="say">Halfway</div>` : ""}${faces([ME.id, p], {size:"sm"})}
    ${inc && !(MY.ans && MY.ans.n === inc.n) ? `<div class="req"><b>${esc(person(p).name)} asks: would you like to share about this card?</b>${mini(inc.card)}<div class="row-btns"><button class="btn ok" type="button" id="ifyes">Yes</button><button class="btn ghost" style="color:#1b1b1b;border-color:#bbb" type="button" id="ifno">Choose another card</button></div></div>`
    : MY.ans ? `<span class="banner">${MY.ans.ans === "yes" ? "You are sharing. Take your time." : "You asked for another card."}</span>` : `<p class="hint">${esc(person(p).name)} is looking at your green and red cards.</p>`}
    <b class="hint">Your green and red cards</b><div class="minis">${mine.map(i => mini(i)).join("")}</div>${note}</div>`;
}
function answerTo(p, req){ const d = pd(p); if (d) return d.ans && d.ans.n === req.n ? d.ans.ans : null; return fakeDone(p, "ans" + req.n, 2, 4, req.t) ? (req.n === 1 ? "no" : "yes") : null; }
function incomingReq(p, r){ const d = pd(p); if (d) return d.req || null; const mine = identOf(ME.id).filter(i => IDMAP[i].colour !== "yellow"); if (!mine.length) return null;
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
    case "card": if (S.ready && (SH.ti || 0) === S.texts.length) return readyOf(id) ? ["Ready", true] : ["Not ready yet", false]; return S.commit ? (f("commit", 1, 5) ? ["Committed", true] : ["—", false]) : ["Connected", true];
    case "post": { const d = pd(id); const ok = d ? !!d.svy2 : fakeDone(id, "svy2", 10, 40, SH.t0); return ok ? ["Answered", true] : ["Answering", false]; }
    case "round": { const r = SH.round; if (!r) return ["—", false]; if (r.done) return f("agree", 1, 5, r.doneT || SH.t0) ? ["Agreed", true] : ["—", false]; if (!r.card) return [r.speaker === id ? "Called" : "—", r.speaker === id];
      return id === r.speaker ? ["Showing", true] : raisedHand(id, r) && condOf(id).includes(r.card) ? ["Hand up", true] : condOf(id).includes(r.card) ? ["Has this card", false] : ["—", false]; }
    default: return ["Connected", true];
  }
}
function facilitator(){
  const S = st(), nx = STEPS[SH.i + 1];
  const vis = S.vis === "S" ? `<span class="pill s">Card on screen</span>` : S.vis === "Q" ? `<span class="pill q">Question cards in rooms</span>` : `<span class="pill r">Read aloud</span>`;
  let extra = "";
  if (["duo3","common","ifduo"].includes(S.kind)){ const ch = S.kind === "duo3" ? 3 : S.kind === "common" ? 4 : 5;
    extra = `<div class="pane"><h3>Rooms</h3><div class="rooms">${rooms(ch).map((d, i) => `<div class="roomrow"><span>Room ${i+1} · ${d.map(x => esc(person(x).name)).join(" & ")}</span><div class="bar"><i style="width:${Math.round(progress()*100)}%"></i></div></div>`).join("")}</div></div>`; }
  if (S.kind === "choose3"){ const end = SH.t0 + 120000; extra = `<div class="pane"><h3>Time</h3><p class="note">Time left: ${mmss((end - now())/1000)}</p></div>`; }
  if (S.kind === "swipe"){ const end = SH.t0 + 240000 + SH.extra; extra = `<div class="pane"><h3>Swiping</h3><span class="note">Time left: ${mmss((end - now())/1000)}</span>${everyone().map(id => { const n = swipePos(id); return `<div class="prog"><span>${esc(person(id).name)}</span><div class="bar"><i style="width:${n/IDN.length*100}%"></i></div><span>${n}</span></div>`; }).join("")}</div>`; }
  if (S.kind === "gallery") extra = `<div class="pane"><h3>Gallery</h3><div class="setting"><label for="gs">Seconds per person</label><input id="gs" type="range" min="20" max="60" step="5" value="${SH.galS}" ${SH.gal && SH.gal.started ? "disabled" : ""}><b>${SH.galS} s</b><span class="note">≈ ${Math.round(SH.galS*everyone().length/6)/10} min in total</span></div><p class="note">${SH.gal && SH.gal.started ? "The carousel is running." : "Set the time per person before you start the carousel (maximum 1 minute)."}</p></div>`;
  if (S.kind === "round" && SH.round && !SH.round.speaker) extra = `<div class="pane"><h3>Call the first person</h3><div class="fbtns">${everyone().map(id => `<button type="button" class="fbtn" data-call="${esc(id)}">${esc(person(id).name)}</button>`).join("")}</div></div>`;
  if (S.kind === "survey" || S.kind === "post") extra = `<div class="pane"><h3>Code for the six questions</h3><p class="note">Type the code you received by email and send it to everyone's screen.</p><div class="setting"><input id="fcode" class="fcode" maxlength="12" autocomplete="off" value="${esc(FCODE)}" aria-label="Code from your email"><button type="button" class="fbtn primary" id="fsend">${SH.code ? "Sent · send again" : "Send to screens"}</button></div><p class="note">Prototype code: ${CODE}</p></div>`;
  if (S.kind === "end"){ const msgs = allMsgs(); extra = `<div class="pane"><h3>Messages received</h3>${msgs.length ? `<div class="msgs">${msgs.map(m => `<div class="msg"><b>${esc(m.name)} · ${esc(m.company)}</b> ${esc(m.text)}</div>`).join("")}</div><button type="button" class="fbtn primary" id="onepager">Download the one-pager</button><p class="note" id="opnote"></p>` : `<p class="note">No messages yet.</p>`}</div>`; }
  const script = S.kind === "round" && SH.round && SH.round.done ? F.F16 : scriptOf(S);
  return `<div class="console"><div class="pane"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="mono">${esc(S.id)} · ${esc(CHNAME[S.ch])}</span>${vis}</div>
      <h3>Say</h3><div class="script">${esc(script)}</div>${actHint(S) ? `<p class="act"><b>Action</b> ${esc(actHint(S))}</p>` : ""}<p class="tone">Tone: ${esc(S.kind==="takeaway" ? "Read slowly and seriously. No space for comments." : TONE[S.ch])}</p>
      <div class="next"><b>Next card · ${nx ? esc(nx.id) : "—"}</b><div class="script" style="font-size:.92rem;margin-top:4px">${nx ? esc(scriptOf(nx)) : "End of session"}</div></div></div>
    ${extra}<div class="pane"><h3>Room board</h3><div class="people">${everyone().map(id => { const [tx, ok] = statusOf(id); return `<div class="person"><span>${esc(person(id).name)}${id===ME.id?" (you)":""}${PEER && id===PEER.id?" · live":""}</span><span class="st ${ok?"ok":""}">${esc(tx)}</span></div>`; }).join("")}</div>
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
function allMsgs(){ const out = []; if (MY.msg) out.push({name:ME.name, company:COMPANY, text:MY.msg}); if (PEERD && PEERD.msg) out.push({name:PEER ? PEER.name : "Guest", company:COMPANY, text:PEERD.msg}); return out; }
function progress(){ const t = now(), k = st().kind;
  if (k === "duo3" && SH.duo){ const d = SH.duo; if (d.ph === "q") return ((d.qn - 1) + (1 - (d.until - t) / 180000)) / 3; if (d.ph === "recto" || d.ph === "think") return (d.qn - 1) / 3; return d.ph === "back" ? 1 : 0; }
  if (k === "common" && SH.com){ const c = SH.com; return c.ph === "thanks" ? 1 : c.ph === "talk" ? .33 + .67 * (1 - (c.talkEnd - t) / 120000) : Math.min(.33, (t - c.t0) / 180000); }
  if (k === "ifduo" && SH.ifr){ const r = SH.ifr; return r.ph === "ask1" ? (1 - (r.until - t) / 180000) / 2 : r.ph === "ask2" ? .5 + (1 - (r.until - t) / 180000) / 2 : r.ph === "thanks" ? 1 : 0; }
  return 0; }

/* ---------------- facilitator actions ---------------- */
function allSurvey(){ return everyone().every(surveyDone); }
function actions(){
  const S = st(), a = [];
  if ((S.kind === "survey" || S.kind === "post") && VIEW === "p") a.push([SH.code ? "Code is on screen" : "Send code " + CODE, () => setSH(s => s.code = CODE)]);
  if (S.kind === "brieftext") a.push([SH.txt ? "Hide the text" : "Show the text on screen", () => setSH(s => s.txt = !s.txt)]);
  if (S.kind === "gallery" && SH.gal && !SH.gal.started) a.push(["Start the carousel", () => setSH(s => { s.gal.started = true; s.gal.slideT0 = now(); })]);
  if (S.kind === "lineup"){ if (!SH.qshown) a.push(["Show the question", () => setSH(s => { s.qshown = true; s.qT = now(); })]); else a.push(SH.ph === "silent" ? ["Switch to Check", () => setSH(s => s.ph = "check")] : ["Back to Silent", () => setSH(s => s.ph = "silent")]); }
  if (S.kind === "takeaway") a.push([SH.flip ? "Show the front" : "Turn the card", () => setSH(s => s.flip = !s.flip)]);
  if (S.texts && (SH.ti || 0) < S.texts.length && (S.kind !== "gallery" || (SH.gal && SH.gal.started && SH.gal.idx >= SH.gal.order.length))) a.push([(SH.ti || 0) ? "Show the next text" : "Show the text", () => setSH(s => { s.ti = (s.ti || 0) + 1; s.tiAt = now(); })]);
  if (S.kind === "follow" && !SH.fuShown) a.push(["Show the follow-up cards", () => setSH(s => s.fuShown = true)]);
  if (S.kind === "reflect") a.push([SH.open ? "Mute everyone" : "Unmute everyone", () => setSH(s => s.open = !s.open)]);
  if (S.kind === "round" && SH.round && !SH.round.speaker) a.push(["Call " + person(everyone()[1]).name, () => callFirst(everyone()[1])]);
  if (S.kind === "round" && SH.round && SH.round.card) a.push(["Skip waiting", () => setSH(s => { s.round.heard.push(s.round.card); s.round.card = null; s.round.spT0 = now(); s.round.doneAt = 0; })]);
  if (S.kind === "poll" && SH.poll && SH.poll.qi < 3) a.push(["Next question", () => setSH(s => { s.poll = {qi:s.poll.qi + 1, qT0:now(), advAt:0}; })]);
  if (S.kind === "swipe"){ a.push(["+1 minute for everyone", () => setSH(s => s.extra += 60000)]); everyone().filter(id => !isFake(id)).forEach(id => a.push(["Reshuffle " + person(id).name, () => setSH(s => { s.resh[id] = (s.resh[id] || 0) + 1; })])); }
  if (["duo3","common","ifduo"].includes(S.kind)) a.push(["Close rooms now", () => goStep(SH.i + 1)]);
  if (S.kind === "end") a.push([SH.closed ? "Session closed" : "Close the session", () => setSH(s => s.closed = true)]);
  return a;
}
function callFirst(id){ setSH(s => { s.round.speaker = id; s.round.spoken = [id]; s.round.spT0 = now(); }); }

/* ---------------- render ---------------- */
let ENTER = true, lastI = -1;
let VIEW = "b", dragging = false, FRESH = true, FRESH2 = true, lastAk = "", lastAk2 = "";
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
  if ((!uniform && moves.length) || (before.size && fresh.length)) { HOLD = performance.now() + 900 + fresh.length * 70; HOLDI = SH.i; } }
function renderMain(){
  nextFake = Infinity; APN = 0;
  const ak = SH.i + ":" + SH.flip + ":" + MY.giftFlip + ":" + SH.missShown + ":" + (SH.gal ? SH.gal.idx + "" + SH.gal.started : "") + ":" + SH.txt + ":" + (SH.ti || 0) + ":" + SH.fuShown; FRESH = ak !== lastAk; lastAk = ak; ENTER = SH.i !== lastI; lastI = SH.i;
  const before = FRESH ? snapFaces() : null;
  const ak2 = SH.i + ""; FRESH2 = ak2 !== lastAk2; lastAk2 = ak2;
  const showConsole = owner() && VIEW === "b";
  $("#wrap").classList.toggle("wide", showConsole);
  if (showConsole){ if (!$("#con")) $("#main").innerHTML = `<div class="dual"><div id="con"></div><div id="par"></div></div>`; $("#con").innerHTML = facilitator(); $("#par").innerHTML = participant(); }
  else $("#main").innerHTML = participant();
  $("#main").classList.toggle("calm", !FRESH);
  if (before) glide(before);
}
function renderConsole(){ const c = $("#con"); if (!c) return; c.innerHTML = facilitator(); wire(); }
function typing(){ const a = document.activeElement; if (!a || !(a.tagName === "INPUT" || a.tagName === "TEXTAREA")) return null; if (a.closest(".screen")) return "screen"; if (a.closest("#con")) return "console"; return null; }
function render(){
  if (dragging || !MODE) return;
  const ty = typing(); if (ty === "console") return; if (ty === "screen"){ renderConsole(); return; }
  const S = st();
  if (performance.now() < HOLD && SH.i === HOLDI){ renderConsole(); renderChrome(S); clearTimeout(holdT); holdT = setTimeout(render, HOLD - performance.now() + 30); return; }
  renderMain(); animateRow(); renderChrome(S); wire();
}
function renderChrome(S){
  if (owner()){
    $("#stepname").textContent = `${S.id} · ${CHNAME[S.ch]}`;
    $("#stepsub").textContent = S.vis === "S" ? "Card on everyone's screen" : "Facilitator speaks";
    const fa = $("#factions"); fa.innerHTML = ""; actions().forEach(([l, fn]) => { const b = document.createElement("button"); b.type = "button"; b.className = "fbtn"; b.textContent = l; b.onclick = fn; fa.appendChild(b); });
    const gate = (S.kind === "survey" && !allSurvey()) || (S.ready && !((SH.ti || 0) === S.texts.length && allReady()));
    $("#prev").disabled = SH.i === 0; $("#next").disabled = SH.i === STEPS.length - 1 || gate; $("#next").title = gate ? (S.ready ? "Show all texts and wait until everyone is ready" : "Everyone must answer the six questions first") : "";
    document.querySelectorAll("#journey button").forEach(b => b.classList.toggle("on", b.dataset.ch === S.ch));
  }
}
const on = (sel, fn) => { const el = $(sel); if (el) el.onclick = fn; };
function setF(k){ MY.f[k] = true; touch(); render(); }
let DL = null, FCODE = "";
function wire(){
  const S = st();
  on("#codego", () => { const v = ($("#code").value || "").trim(); MY.codeTry = v; $("#code").blur(); if (SH.code && v === SH.code){ MY.svyStep = "q"; MY.codeErr = false; } else MY.codeErr = true; touch(); render(); });
  on("#codego2", () => { const v = ($("#code").value || "").trim(); MY.codeTry2 = v; $("#code").blur(); if (SH.code && v === SH.code){ MY.svy2Step = "q"; MY.codeErr = false; } else MY.codeErr = true; touch(); render(); });
  const ci = $("#code"); if (ci){ ci.oninput = () => { if ($("#codego2")) MY.codeTry2 = ci.value; else MY.codeTry = ci.value; }; ci.onkeydown = e => { if (e.key === "Enter"){ const b = $("#codego") || $("#codego2"); if (b) b.click(); } }; }
  const fc = $("#fcode"); if (fc) fc.oninput = () => { FCODE = fc.value; };
  on("#fsend", () => { const v = (FCODE || "").trim(); if (v) setSH(s => s.code = v); if (fc) fc.blur(); });
  on("#onepager", onePager);
  on("#surveydone", () => { MY.svy = true; touch(); render(); });
  on("#svy2done", () => { MY.svy2 = true; touch(); render(); });
  on("#noshot", () => setF("noshot"));
  document.querySelectorAll("[data-rm]").forEach(b => b.onclick = () => { const id = b.dataset.rm; b.classList.add("leaving"); setTimeout(() => { MY.removed = MY.removed || []; MY.removed.push(id); MY.ident = MY.ident.filter(x => x !== id); touch(); render(); }, 380); });
  on("#unrm", () => { const id = (MY.removed || []).pop(); if (id && !MY.ident.includes(id)) MY.ident.push(id); touch(); render(); });
  on("#ready41", () => setF("ready41"));
  on("#inrow", () => setF("inrow"));
  on("#agree", () => setF("agree"));
  on("#commit", () => setF("commit"));
  on("#respect", () => setF("respect"));
  on("#qready", () => { if (SH.duo) setF("ready" + SH.duo.qn); });
  on("#reveal", () => setF("reveal"));
  on("#showcards", () => setF("showcards"));
  on("#swstart", () => { MY.swStarted = true; render(); });
  on("#hand", () => { if (!SH.round || !SH.round.card) return; MY.raised[SH.round.card] = true; touch(); render(); });
  document.querySelectorAll("[data-show]").forEach(b => b.onclick = () => { MY.show = b.dataset.show; touch(); render(); });
  document.querySelectorAll("[data-call]").forEach(b => b.onclick = () => callFirst(b.dataset.call));
  document.querySelectorAll("[data-c]").forEach(b => b.onclick = () => { const s = new Set(MY.cond || []); const id = b.dataset.c; if (s.has(id)) s.delete(id); else if (s.size < 3) s.add(id); MY.cond = [...s]; touch(); render(); });
  document.querySelectorAll("[data-vote]").forEach(b => b.onclick = () => { if (!SH.poll) return; MY.votes[SH.poll.qi] = b.dataset.vote; touch(); render(); });
  document.querySelectorAll("[data-thumb]").forEach(b => b.onclick = () => { MY.thumb = b.dataset.thumb; touch(); render(); });
  document.querySelectorAll("[data-pick]").forEach(b => b.onclick = () => {
    if (S.kind === "common"){ MY.pick["pick" + SH.i] = b.dataset.pick; touch(); render(); }
    if (S.kind === "ifduo"){ const n = (MY.req ? MY.req.n : 0) + 1; MY.req = {card:b.dataset.pick, n, t:now()}; touch(); render(); }
  });
  on("#ifyes", () => { const inc = incomingReq(partner(5), SH.ifr); MY.ans = {n:inc.n, ans:"yes"}; touch(); render(); });
  on("#ifno", () => { const inc = incomingReq(partner(5), SH.ifr); MY.ans = {n:inc.n, ans:"no"}; touch(); render(); });
  on("#dissolve", () => { MY.keep = [...MY.ident]; MY.ident = []; MY.f.dissolved = true; MY.goneAt = performance.now(); touch(); render(); setTimeout(render, 3700); });
  on("#giftflip", () => { MY.giftFlip = !MY.giftFlip; render(); });
  on("#giftdl", async () => { const n = $("#dlnote"); try { if (!DL) throw {code:"unavailable"}; const bin = atob(GIFTPDF); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      await DL.save({filename:"iN-Clue gift card.pdf", data:new Blob([u])}); if (n) n.textContent = "Saved."; } catch (e) { if (n) n.textContent = e && e.code === "declined" ? "Download cancelled." : "Download is not available in this view."; } });
  const mb = $("#msg"); if (mb) mb.oninput = () => { MY.draft = mb.value; };
  on("#sendmsg", () => { const v = ($("#msg").value || "").trim(); if (!v) return; $("#msg").blur(); MY.msg = v.slice(0, 600); MY.msgSent = true; touch(); render(); });
  on("#optout", () => { MY.out[SH.i] = !MY.out[SH.i]; touch(); render(); });
  const move = d => { const o = rowOrder(), i = o.indexOf(ME.id), j = i + d; if (j < 0 || j >= o.length) return;
    const nb = xOf(o[j]), nb2 = o[j + d] != null ? xOf(o[j + d]) : nb + d * .2; MY.x[SH.i] = (nb + nb2) / 2; touch(); render(); };
  on("#mvL", () => move(-1)); on("#mvR", () => move(1));
  if (S.kind === "lineup" && SH.qshown) wireDrag();
  if (S.kind === "swipe") wireSwipe();
  const gs = $("#gs"); if (gs) gs.oninput = () => setSH(s => s.galS = +gs.value);
}
function wireDrag(){ const el = document.querySelector('#lineup .face.me'); if (!el) return;
  el.onpointerdown = e => { dragging = true; el.setPointerCapture(e.pointerId); const x0 = e.clientX, w = el.getBoundingClientRect().width + 10;
    el.onpointermove = ev => { el.style.transform = `translateX(${ev.clientX - x0}px)`; };
    el.onpointerup = ev => { dragging = false; const steps = Math.round((ev.clientX - x0) / w); if (steps){ const o = rowOrder().filter(id => id !== ME.id); const i = Math.max(0, Math.min(o.length, rowOrder().indexOf(ME.id) + steps));
      const a = i > 0 ? xOf(o[i - 1]) : xOf(o[0]) - .3, b = i < o.length ? xOf(o[i]) : xOf(o[o.length - 1]) + .3; MY.x[SH.i] = (a + b) / 2; touch(); } render(); }; }; }
function wireSwipe(){
  const choose = yes => { const c = IDN[MY.deckPos || 0]; if (!c) return; MY.hist = MY.hist || []; MY.hist.push([c.id, yes]); if (yes && !MY.ident.includes(c.id)) MY.ident.push(c.id); MY.deckPos = (MY.deckPos || 0) + 1; touch(); render(); };
  on("#swR", () => choose(true)); on("#swL", () => choose(false));
  on("#swB", () => { const h = (MY.hist || []).pop(); if (!h) return; MY.ident = MY.ident.filter(i => i !== h[0]); MY.deckPos--; touch(); render(); });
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

/* ---------------- live room ---------------- */
let ROOM = null, pubTimer = null;
function publishMe(){
  if (!ROOM || MODE === "solo") return;
  clearTimeout(pubTimer);
  pubTimer = setTimeout(() => {
    const d = {f:MY.f, fi:MY.fi, cond:MY.cond, ident:MY.ident, x:{[SH.i]:MY.x[SH.i]}, out:{[SH.i]:MY.out[SH.i]||false}, votes:MY.votes, thumb:MY.thumb, pick:MY.pick, req:MY.req, ans:MY.ans, show:MY.show, raised:MY.raised, svy:!!MY.svy, svy2:!!MY.svy2, deckPos:MY.deckPos||0, msg:MY.msg||null};
    const patch = {role:MODE, name:ME.name, d}; if (MODE === "host") patch.sh = SH;
    ROOM.presence(patch).catch(() => {});
  }, 60);
}
function onPeers(ch){
  const others = ch.peers.filter(p => !p.isMe && p.presence && (p.presence.role === "host" || p.presence.role === "guest"));
  const want = MODE === "host" ? "guest" : "host";
  const pp = others.find(p => p.presence.role === want);
  if (pp){
    if (!PEER) PEER = {id:want, name:"", hue:want === "host" ? "#2F7BB6" : "#2F9C8F"};
    PEER.name = String(pp.presence.name || (want === "host" ? "Leader" : "Guest")).slice(0, 30);
    PEERD = pp.presence.d || {}; peerV++;
    if (MODE === "guest" && pp.presence.sh){ const sh = pp.presence.sh; if (typeof sh.i === "number" && sh.i >= 0 && sh.i < STEPS.length) SH = sh; }
  }
  setLive(!!pp);
}
function setLive(ok){ const b = $("#livebadge"); b.hidden = false; b.classList.toggle("on", ok); b.querySelector("span").textContent = ok ? (MODE === "host" ? "Guest connected" : "Following the session leader") : (MODE === "host" ? "Waiting for the guest…" : "Waiting for the session leader…"); }

/* ---------------- clock loop ---------------- */
let sigLast = "", lastConsole = 0;
function tick(){
  const p = performance.now(), dt = p - lastPerf; lastPerf = p;
  if (MODE){
    if (MODE === "solo") simNow += dt * SPEED;
    if (SH.i !== lastStepSeen){ lastStepSeen = SH.i; onStepChanged(); }
    if (st().kind === "swipe" && SH.resh && SH.resh[ME.id] && SH.resh[ME.id] !== MY.resh){ MY.resh = SH.resh[ME.id]; MY.deckPos = 0; MY.hist = []; MY.ident = []; touch(); }
    if (owner()) ownerLogic();
    const sig = SH.seq + ":" + MYv + ":" + peerV + ":" + VIEW;
    if (sig !== sigLast || now() >= nextFake){ sigLast = sig; render(); }
    else updateTimers();
  }
  requestAnimationFrame(tick);
}
function updateTimers(){
  document.querySelectorAll(".tlw[data-until]").forEach(w => { const o = {pre:w.dataset.pre, fmt:w.dataset.fmt}; const rem = (+w.dataset.until - now()) / 1000 - +w.dataset.sub;
    const i = w.querySelector("i"); const red = !!w.querySelector(".tl.red"); if (i && (!red || rem > 0)) i.style.width = Math.max(0, Math.min(100, rem / +w.dataset.total * 100)) + "%"; const l = w.querySelector(".lbl"); if (l && w.dataset.fmt) l.textContent = tlText(rem, o); });
  document.querySelectorAll("[data-cu]").forEach(e => e.textContent = Math.ceil(Math.max(0, (+e.dataset.cu - now()) / 1000)));
  if (owner() && VIEW === "b" && performance.now() - lastConsole > 1000 && !dragging && typing() !== "console"){ lastConsole = performance.now(); renderConsole(); }
}

/* ---------------- start ---------------- */
function startScreen(roomOk){
  $("#main").innerHTML = `<section class="start"><div><h2>How do you want to try it?</h2><p class="note">Faces are placeholders: this page cannot use a camera. In the finished app the video is built in; for the live test you keep a normal video call open next to it.</p></div>
   <div class="field"><label for="nm">Your first name</label><input id="nm" value="${esc(ME.name)}" maxlength="30" autocomplete="given-name"></div>
   <div class="opts">
    <div class="opt"><h3>Try it alone</h3><div class="setting"><label for="gsz">Group size</label><select id="gsz"><option value="8">8 participants</option><option value="12">12 participants</option></select></div><p>You see the facilitator console and a participant screen side by side, and you take part as a participant. Seven simulated colleagues join you.</p><button class="pbtn" type="button" id="m-solo">Start alone</button></div>
    <div class="opt"><h3>Live test · I lead</h3><p>You lead the session and take part. A second real person joins; you are duo partners in chapters 3 and 5.</p><button class="pbtn" type="button" id="m-host" ${roomOk?"":"disabled"}>Start as leader</button></div>
    <div class="opt"><h3>Live test · I join</h3><p>You follow the leader's session as a participant.</p><button class="pbtn" type="button" id="m-guest" ${roomOk?"":"disabled"}>Join as guest</button></div>
   </div>
   ${roomOk ? `<ol class="steps-howto"><li>Share this page with the second person from the Share menu.</li><li>Start a normal video call together.</li><li>The leader clicks "Start as leader", the other person "Join as guest".</li><li>The leader reads the cards aloud and moves the session forward. Timers run in real time.</li></ol>` : `<p class="note">The live test is not available in this view. Open the page on claude.ai, signed in, to use it.</p>`}</section>`;
  const nm = () => { const v = ($("#nm").value || "").trim().slice(0, 30); if (v) ME.name = v; };
  $("#m-solo").onclick = () => { nm(); SIZE = +($("#gsz").value || 8); if (SIZE > 8) FAKES = [...ALLFAKES, ...EXTRAFAKES]; begin("solo"); };
  const h = $("#m-host"), g = $("#m-guest");
  if (h) h.onclick = () => { nm(); begin("host"); };
  if (g) g.onclick = () => { nm(); begin("guest"); };
}
function begin(mode){
  MODE = mode;
  if (mode !== "solo"){ ME.id = mode; ME.hue = mode === "host" ? "#2F7BB6" : "#2F9C8F"; FAKES = ALLFAKES.filter(f => f.id !== "tomas"); SPEED = 1; }
  SH.t0 = now(); lastStepSeen = -1;
  $("#topctl").hidden = false; $("#speedseg").hidden = mode !== "solo"; $("#viewseg").hidden = mode === "guest"; $("#stepbar").hidden = mode === "guest"; $("#journey").hidden = mode === "guest";
  if (mode === "guest") VIEW = "p";
  $("#sub").textContent = mode === "solo" ? "EN for EU package · you and seven simulated colleagues" : mode === "host" ? "Live test · you lead and take part" : "Live test · you follow the session leader";
  $("#footnote").textContent = mode === "guest" ? "The session leader moves the session forward. Keep your video call open next to this page." : "Prototype: faces are placeholders. In the finished app the video is built in.";
  if (ROOM && mode !== "solo"){ ROOM.onPeers(onPeers); publishMe(); setLive(false); }
  render();
}
const jr = $("#journey"); ["L","1","2","3","4","5","6","C"].forEach(c => { const b = document.createElement("button"); b.type = "button"; b.dataset.ch = c; b.textContent = c === "L" ? "Welcome" : c === "C" ? "Closure" : "Ch " + c; b.onclick = () => goStep(STEPS.findIndex(s => s.ch === c)); jr.appendChild(b); });
$("#prev").onclick = () => goStep(SH.i - 1); $("#next").onclick = () => goStep(SH.i + 1);
const setView = v => { VIEW = v; $("#v-b").setAttribute("aria-pressed", v === "b"); $("#v-p").setAttribute("aria-pressed", v === "p"); render(); };
$("#v-b").onclick = () => setView("b"); $("#v-p").onclick = () => setView("p");
const setSpeed = s => { SPEED = s; $("#sp1").setAttribute("aria-pressed", s === 1); $("#sp10").setAttribute("aria-pressed", s === 10); };
$("#sp1").onclick = () => setSpeed(1); $("#sp10").onclick = () => setSpeed(10);
startScreen(false);
(async () => { try { const c = window.claude; if (!c || !c.use) return; const [room, dl] = await Promise.all([c.use("room"), c.use("downloads")]); DL = dl; if (room){ ROOM = room; if (!MODE) startScreen(true); } } catch (e) {} })();
requestAnimationFrame(tick);
