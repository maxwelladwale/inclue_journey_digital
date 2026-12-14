import { useState } from "react";
import { G, touch, flag, everyone } from "../engine/state";
import { st, CHNAME } from "../engine/steps";
import { readyOf } from "../engine/actions";
import { rowOrder, isOut, xOf, partner, voteOf, answerTo, incomingReq, surveyDone, raisedHand } from "../engine/logic";
import { person, F, condOf, identOf, wake, now, IDMAP, CMAP, COND } from "../engine/state";
import { IMG, GIFTPDF } from "../content/images";
import { saveBlob } from "../lib/download";
import type { Step, StepKind } from "../engine/types";
import { Circle, CImg, TextCard, Face, Spread, Head, BOX1, BOX19, Mini, MiniBtn, Timeline, Countdown, PartnerConds } from "./parts";

/** Kinds rendered by React. Everything else is still drawn by the legacy renderer. */
export const MIGRATED = new Set<StepKind>(["welcome", "noscreens", "card", "brieftext", "takeaway", "back", "follow", "gift", "row", "torow", "greet", "lineup", "thumbs", "duo3", "ifduo", "survey", "choose3", "round", "brief", "poll"]);

const setFlag = (k: string) => { G.MY.f[k] = true; touch(); };
const Center = ({ children }: { children: React.ReactNode }) => <div className="center">{children}</div>;

function Welcome() {
  return (
    <Center>
      <Circle center={<TextCard art="W1" text={"Welcome to the iN-Clue Kick-off.\nThis is part of a journey that can take 6 to 12 months."} box={BOX1} />} />
      <span className="banner">You are in. The facilitator will start soon.</span>
    </Center>
  );
}

function NoScreens() {
  const done = !!G.MY.f.noshot;
  return (
    <Center>
      <Circle
        wide
        each={id => ({ badge: id !== "fac" && flag(id, "noshot", 1, 6) ? "agreed" : null })}
        center={<>
          <span className="bigsay" style={{ fontSize: "1.1rem" }}>Please do not take screenshots or pictures of the screen.</span>
          <p className="hint">What we share here stays here.</p>
          <button className="btn" type="button" id="noshot" disabled={done} onClick={() => setFlag("noshot")}>{done ? "Agreed" : "I agree"}</button>
        </>}
      />
    </Center>
  );
}

function CardScreen({ S }: { S: Step }) {
  const ti = G.SH.ti || 0;
  const texts = S.texts;
  const lastText = !!texts && ti === texts.length;
  const base = S.tc ? <TextCard art={S.tc[0]} text={S.tc[1]} box={BOX19} /> : <CImg k={S.img as string} />;
  let center = base;
  if (texts && ti) {
    center = (
      <div className="xfade" key={ti}>
        {ti === 1 && <div className="out">{base}</div>}
        <div className="in panel-txt" style={{ animationDelay: ti === 1 ? ".9s" : "0s" }}>
          {texts[ti - 1].split("\n").map((p, i) => <p key={i}>{p}</p>)}
        </div>
      </div>
    );
  }
  const each = S.commit
    ? (id: string) => ({ badge: flag(id, "commit", 1, 5) ? "committed" : null })
    : S.ready && lastText
      ? (id: string) => (id === "fac" ? {} : { badge: readyOf(id) ? "ready" : null })
      : undefined;
  return (
    <Center>
      {S.ch !== "L" && S.ch !== "C" && <div className="chtitle">Chapter {S.ch}</div>}
      <Circle center={center} wide={ti > 0} each={each} />
      {S.ready && lastText && (
        <button className="btn" type="button" id="ready41" disabled={!!G.MY.f.ready41} onClick={() => setFlag("ready41")}>{G.MY.f.ready41 ? "You are ready" : "I'm ready"}</button>
      )}
      {S.commit && (
        <button className="btn" type="button" id="commit" disabled={!!G.MY.f.commit} onClick={() => setFlag("commit")}>{G.MY.f.commit ? "You committed" : "I commit"}</button>
      )}
    </Center>
  );
}

function BriefText({ S }: { S: Step }) {
  return (
    <Center>
      <Circle wide center={G.SH.txt ? <div className="panel-txt"><p>{S.screen}</p></div> : <span className="hint">Listen to the facilitator.</span>} />
    </Center>
  );
}

function Takeaway({ S }: { S: Step }) {
  const [front, back] = S.img as [string, string];
  const card = <div className="tkcard flip" key={G.SH.flip ? "b" : "f"}><CImg k={G.SH.flip ? back : front} /></div>;
  if (S.own) {
    return (
      <div className="tklayout big">
        {card}
        <div className="tkside">
          <div className="faces two"><Face id="fac" /><Face id={G.ME.id} /></div>
          <div className="ownspread"><b>Your cards</b><Spread ids={G.MY.ident} /></div>
        </div>
      </div>
    );
  }
  const ids = ["fac", ...everyone()];
  const half = Math.ceil(ids.length / 2);
  const cols = half > 3 ? "two" : "one";
  return (
    <div className="tk3">
      <div className={`tkcol ${cols}`}>{ids.slice(0, half).map(id => <Face key={id} id={id} />)}</div>
      {card}
      <div className={`tkcol ${cols}`}>{ids.slice(half).map(id => <Face key={id} id={id} />)}</div>
    </div>
  );
}

function Back() {
  return <Center><Circle wide center={<span className="bigsay">Did you learn something?</span>} /></Center>;
}

function Follow() {
  return (
    <Center>
      <Circle
        wide
        center={!G.SH.fuShown
          ? <div className="panel-txt fadein"><p><b>The follow-ups</b></p><p>Over the next months the facilitator visits your team regularly. Each follow-up starts from one of today's six ingredients.</p></div>
          : <div className="fu fadein"><div className="fu2"><img className="cimg" src={IMG.FU5} alt="Follow-up card, questions 1 to 4" /><img className="cimg" src={IMG.FU6} alt="Follow-up card, question 5" /></div><span className="hint">The follow-ups · over the next months</span></div>}
      />
    </Center>
  );
}

function Gift() {
  const [note, setNote] = useState("");
  const flipped = !!G.MY.giftFlip;
  const download = async () => {
    try {
      saveBlob("iN-Clue gift card.pdf", await (await fetch(GIFTPDF)).blob());
      setNote("Saved.");
    } catch { setNote("Download is not available in this view."); }
  };
  return (
    <Center>
      <h2 style={{ fontSize: "1.35rem", maxWidth: "30ch" }}>The 6 ingredients we experienced: the basis of a psychologically safe work environment</h2>
      <div className="withfac">
        <div className="flip" key={flipped ? "b" : "f"}><img className="gimg" src={IMG[flipped ? "G2" : "G1"]} alt="iN-Clue gift card" /></div>
        <div className="facbox"><Face id="fac" /></div>
      </div>
      <div className="row-btns">
        <button className="btn ghost" type="button" id="giftflip" onClick={() => { G.MY.giftFlip = !G.MY.giftFlip; touch(); }}>{flipped ? "Show the front" : "Turn the card"}</button>
        <button className="btn" type="button" id="giftdl" onClick={download}>Download the card</button>
      </div>
      <p className="hint" id="dlnote">{note}</p>
    </Center>
  );
}

function Row() {
  const ids = everyone();
  const n = ids.filter(id => flag(id, "inrow", 1, 6)).length;
  return (
    <Center>
      <p className="hint">Please stand up behind your camera.</p>
      <div className="faces">{ids.map(id => <Face key={id} id={id} o={{ badge: flag(id, "inrow", 1, 6) ? "standing" : null }} />)}</div>
      <button className="btn" type="button" id="inrow" disabled={!!G.MY.f.inrow} onClick={() => setFlag("inrow")}>I'm standing</button>
      <span className="meter">{n} of {ids.length} standing</span>
    </Center>
  );
}

function ToRow() {
  return <Center><Circle wide row center={<span className="bigsay fadein" style={{ fontSize: "1.15rem", animationDelay: "1.8s" }}>Find yourself in the row.</span>} /></Center>;
}

function Greet() {
  const order = rowOrder();
  const mi = order.indexOf(G.ME.id);
  const L = order[mi - 1], R = order[mi + 1];
  return (
    <Center>
      <span className="banner">Everyone's microphone is open. Greet the people on your left and your right in your own way.</span>
      <div className="faces lg" style={{ gridTemplateColumns: "repeat(3,minmax(0,1fr))", maxWidth: 1000 }}>
        {L ? <Face id={L} o={{ badge: "on your left", bc: "hand" }} /> : <div />}
        <Face id={G.ME.id} />
        {R ? <Face id={R} o={{ badge: "on your right", bc: "hand" }} /> : <div />}
      </div>
    </Center>
  );
}

function moveMe(d: number) {
  const o = rowOrder(), i = o.indexOf(G.ME.id), j = i + d;
  if (j < 0 || j >= o.length) return;
  const nb = xOf(o[j]), nb2 = o[j + d] != null ? xOf(o[j + d]) : nb + d * 0.2;
  G.MY.x[G.SH.i] = (nb + nb2) / 2;
  touch();
}

const dragHandlers = {
  onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const x0 = e.clientX, w = el.getBoundingClientRect().width + 10;
    el.onpointermove = ev => { el.style.transform = `translateX(${ev.clientX - x0}px)`; };
    el.onpointerup = ev => {
      el.onpointermove = el.onpointerup = null;
      el.style.transform = "";
      const steps = Math.round((ev.clientX - x0) / w);
      if (!steps) return;
      const o = rowOrder().filter(id => id !== G.ME.id);
      const i = Math.max(0, Math.min(o.length, rowOrder().indexOf(G.ME.id) + steps));
      const a = i > 0 ? xOf(o[i - 1]) : xOf(o[0]) - 0.3, b = i < o.length ? xOf(o[i]) : xOf(o[o.length - 1]) + 0.3;
      G.MY.x[G.SH.i] = (a + b) / 2;
      touch();
    };
  },
};

function Lineup({ S }: { S: Step }) {
  const order = rowOrder();
  const out = everyone().filter(id => isOut(id));
  const meOut = isOut(G.ME.id);
  const silent = G.SH.ph === "silent";
  const two = order.length > 8;
  const cols = two ? Math.ceil(order.length / 2) : order.length;
  const ends = S.ends as [string, string];
  return (
    <Center>
      <div className={`facbig ${two ? "small" : ""}`}><Face id="fac" /></div>
      {G.SH.qshown
        ? <>
            <span className={`banner ${silent ? "silent" : ""}`}>{silent ? "Without talking. Drag your own face into place." : "Now talk with each other and check the order."}</span>
            <div className="lineup-ends"><span>← {ends[0]}</span><span>{ends[1]} →</span></div>
          </>
        : <span className="banner">Listen to the facilitator.</span>}
      <div className="faces" id="lineup" style={{ gridTemplateColumns: `repeat(${Math.max(1, cols)},minmax(0,1fr))` }}>
        {order.map(id => {
          const mine = id === G.ME.id && G.SH.qshown;
          return <Face key={id} id={id} o={{ drag: mine, muted: silent, on: mine ? dragHandlers : undefined }} />;
        })}
      </div>
      {!meOut && G.SH.qshown && (
        <div className="row-btns">
          <button className="btn ghost" type="button" id="mvL" onClick={() => moveMe(-1)}>← Move</button>
          <button className="btn ghost" type="button" id="mvR" onClick={() => moveMe(1)}>Move →</button>
        </div>
      )}
      {out.length > 0 && <p className="hint">Not in this line-up: {out.map(id => person(id).name).join(", ")}</p>}
      <button className="btn ghost" type="button" id="optout" onClick={() => { G.MY.out[G.SH.i] = !G.MY.out[G.SH.i]; touch(); }}>{meOut ? "Join the line-up again" : "I prefer not to do this one"}</button>
    </Center>
  );
}

const THUMB_PATH = "M2 21h4V9H2v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z";
const Thumb = ({ rot = 0 }: { rot?: number }) => <svg viewBox="0 0 24 24" aria-hidden="true" style={rot ? { transform: `rotate(${rot}deg)` } : undefined}><path d={THUMB_PATH} /></svg>;
const THUMB_LABEL = { up: "up", mid: "middle", down: "down" } as const;

function Thumbs() {
  const ids = everyone();
  const v = (id: string) => voteOf(id, 0) as keyof typeof THUMB_LABEL | undefined;
  const opts = [["up", "Up", 0], ["mid", "In the middle", -90], ["down", "Down", 180]] as const;
  return (
    <Center>
      <Circle
        wide
        each={id => (id === "fac" ? {} : { badge: v(id) ? THUMB_LABEL[v(id)!] : null, bc: v(id) === "down" ? "grey" : "" })}
        center={<>
          <h2 style={{ fontSize: "1.25rem" }}>What did you think of this Kick-off?</h2>
          <div className="row-btns">
            {opts.map(([x, l, rot]) => (
              <button key={x} data-thumb={x} className={`btn thumbbtn ${G.MY.thumb === x ? "ok" : "ghost"}`} type="button" onClick={() => { G.MY.thumb = x; touch(); }}><Thumb rot={rot} />{l}</button>
            ))}
          </div>
          <span className="meter">{(["up", "mid", "down"] as const).map(x => `${ids.filter(id => v(id) === x).length} ${x === "mid" ? "middle" : x}`).join(" · ")}</span>
        </>}
      />
    </Center>
  );
}

const Pair = ({ p, size = "lg" }: { p: string; size?: string }) => <div className={`faces ${size}`}><Face id={G.ME.id} /><Face id={p} /></div>;
const Qbar = ({ k }: { k: string }) => <div className="qbar">{(F as Record<string, string>)[k]}</div>;
const QTEXT = ["F23", "F25", "F27"];

function Duo3() {
  const d = G.SH.duo || ({} as NonNullable<typeof G.SH.duo>);
  const p = partner(3);
  const name = person(p).name;
  const t = now();
  if (d.ph === "checkin") {
    return (
      <Center>
        <Pair p={p} />
        <div className="minis"><b className="hint" style={{ width: "100%" }}>{name}'s conditions</b>{condOf(p).map((c: string) => <Mini key={c} id={c} />)}</div>
        <p className="hint">You can only move on when you both respect each other's conditions.</p>
        <button className="btn" type="button" id="respect" disabled={!!G.MY.f.respect} onClick={() => setFlag("respect")}>{G.MY.f.respect ? `Waiting for ${name}` : "I'll respect your conditions"}</button>
      </Center>
    );
  }
  if (d.ph === "recto") {
    const k = "ready" + d.qn;
    return (
      <Center>
        <CImg k={["F51", "F53", "F55"][d.qn - 1]} cls="md" />
        <button className="btn" type="button" id="qready" disabled={!!G.MY.f[k]} onClick={() => setFlag(k)}>{G.MY.f[k] ? "Ready" : `Ready for the ${d.qn > 1 ? "next " : ""}question?`}</button>
        <Timeline until={d.until} total={10} pre="The question appears in " fmt="s" />
      </Center>
    );
  }
  if (d.ph === "think") {
    return (
      <Center>
        <Qbar k={QTEXT[d.qn - 1]} />
        <span className="think">Think time · <Countdown until={d.until} /> s</span>
        <p className="convnote">This is a real conversation. Feel free to ask questions, feel free not to answer, and keep an eye on the time.</p>
        <Pair p={p} />
      </Center>
    );
  }
  if (d.ph === "q") {
    const half = d.until - t <= 90000;
    if (!half) wake(d.until - 90000);
    return (
      <Center>
        <Qbar k={QTEXT[d.qn - 1]} />
        <Timeline until={d.until} total={180} fmt="mmss" />
        {half && <div className="say">Time to switch turns</div>}
        <Pair p={p} />
        <p className="convnote">Feel free to ask questions, feel free not to answer, and keep an eye on the time.</p>
      </Center>
    );
  }
  return (
    <Center>
      <Pair p={p} />
      <span className="bigsay">Thank each other.</span>
      <span className="meter">Back to the full room in <Countdown until={d.until} /> s</span>
    </Center>
  );
}

function IfDuo() {
  const r = G.SH.ifr || ({} as NonNullable<typeof G.SH.ifr>);
  const p = partner(5);
  const name = person(p).name;
  const t = now();
  const byCol = (a: string[]) => a.filter(i => IDMAP[i].colour !== "yellow").sort((x, y) => (IDMAP[x].colour === "red" ? 0 : 1) - (IDMAP[y].colour === "red" ? 0 : 1) || IDMAP[x].number - IDMAP[y].number);
  const theirs = byCol(identOf(p)), mine = byCol(identOf(G.ME.id));
  if (r.ph === "arrive") {
    return (
      <Center>
        <Pair p={p} />
        <span className="banner">You are in the room with {name}. Say hello first.</span>
        <button className="btn" type="button" id="showcards" onClick={() => setFlag("showcards")}>Show each other's cards</button>
      </Center>
    );
  }
  if (r.ph === "thanks") {
    return (
      <Center>
        <Pair p={p} />
        <span className="bigsay">Thank each other.</span>
        <span className="meter">Back to the full room in <Countdown until={r.until} /> s</span>
      </Center>
    );
  }
  const asking = r.ph === "ask1" ? (G.PEER ? "host" : G.ME.id) : (G.PEER ? "guest" : p);
  const meAsks = asking === G.ME.id;
  const half = r.until - t <= 90000;
  if (!half) wake(r.until - 90000);
  const tl = <Timeline until={r.until} total={180} pre={meAsks ? "You ask · " : `${name} asks · `} fmt="mmss" />;
  const halfway = half && <div className="say">Halfway</div>;
  const note = <p className="convnote">It is a conversation: feel free to ask questions or to refuse them. Being quiet is also okay.</p>;
  if (meAsks) {
    const req = G.MY.req, ans = req ? answerTo(p, req) : null;
    if (ans === "yes") {
      return (
        <Center>{tl}{halfway}<Pair p={p} />
          <div className="sharecard"><MiniBtn id={req!.card} /><span className="hint">{name} shares about this card. Listen.</span></div>{note}
        </Center>
      );
    }
    return (
      <Center>{tl}{halfway}<Pair p={p} size="sm" />
        <b className="hint">{name}'s green and red cards</b>
        <p className="hint">Choose one green or red card that intrigues you and ask <b>if</b> {name} wants to share how it affects daily life or work.</p>
        {ans === "no" ? <span className="banner">{name} would rather you choose another card. That's fine.</span> : req && !ans ? <span className="banner">Request sent…</span> : null}
        <div className="minis">
          {theirs.length
            ? theirs.map(i => (
                <MiniBtn key={i} id={i} dim={ans === "no" && req!.card === i}
                  onClick={req && !ans ? undefined : () => { const n = (G.MY.req ? G.MY.req.n : 0) + 1; G.MY.req = { card: i, n, t: now() }; touch(); }} />
              ))
            : <p className="hint">{name} has no green or red cards.</p>}
        </div>
        {note}
      </Center>
    );
  }
  const inc = incomingReq(p, r);
  if (G.MY.ans && G.MY.ans.ans === "yes" && inc && G.MY.ans.n === inc.n) {
    return (
      <Center>{tl}{halfway}<Pair p={p} />
        <div className="sharecard"><MiniBtn id={inc.card} /><span className="hint">You share about this card. Take your time.</span></div>{note}
      </Center>
    );
  }
  const answer = (a: "yes" | "no") => () => { G.MY.ans = { n: inc!.n, ans: a }; touch(); };
  return (
    <Center>{tl}{halfway}<Pair p={p} size="sm" />
      {inc && !(G.MY.ans && G.MY.ans.n === inc.n)
        ? <div className="req"><b>{name} asks: would you like to share about this card?</b><MiniBtn id={inc.card} />
            <div className="row-btns">
              <button className="btn ok" type="button" id="ifyes" onClick={answer("yes")}>Yes</button>
              <button className="btn ghost" style={{ color: "#1b1b1b", borderColor: "#bbb" }} type="button" id="ifno" onClick={answer("no")}>Choose another card</button>
            </div></div>
        : G.MY.ans ? <span className="banner">{G.MY.ans.ans === "yes" ? "You are sharing. Take your time." : "You asked for another card."}</span>
        : <p className="hint">{name} is looking at your green and red cards.</p>}
      <b className="hint">Your green and red cards</b>
      <div className="minis">{mine.map(i => <Mini key={i} id={i} />)}</div>
      {note}
    </Center>
  );
}

function Survey() {
  const [, bump] = useState(0);
  const ids = everyone();
  const tryCode = (v: string) => {
    G.MY.codeTry = v;
    if (G.SH.code && v === G.SH.code) { G.MY.svyStep = "q"; G.MY.codeErr = false; } else G.MY.codeErr = true;
    touch();
  };
  const [val, setVal] = useState(G.MY.codeTry || "");
  const inner = G.MY.svy
    ? <><span className="bigsay" style={{ fontSize: "1.15rem" }}>Thank you for answering the six questions.</span><span className="meter">{ids.filter(surveyDone).length} of {ids.length} in the circle</span></>
    : G.MY.svyStep === "q"
      ? <div className="lob compact"><b>Six short questions</b><p className="hint">In the real version the six questions from eco.in-clue.me appear here.</p><button className="btn" type="button" id="surveydone" onClick={() => { G.MY.svy = true; touch(); bump(n => n + 1); }}>I have answered the 6 questions</button></div>
      : (
        <div className="lob compact"><b>Open the six questions</b>
          {G.SH.code ? <div className="codebox"><span>Your code</span><b>{G.SH.code}</b></div> : <p className="hint">The facilitator will show the code on your screen.</p>}
          <label className="hint" htmlFor="code">Enter the code</label>
          <input id="code" inputMode="numeric" autoComplete="off" maxLength={8} value={val} onChange={e => { setVal(e.target.value); G.MY.codeTry = e.target.value; }} onKeyDown={e => { if (e.key === "Enter") tryCode(val.trim()); }} />
          <button className="btn" type="button" id="codego" onClick={() => tryCode(val.trim())}>Continue</button>
          {G.MY.codeErr && <p className="err">This code is not right. Check it with your facilitator.</p>}
        </div>
      );
  return (
    <Center>
      <Circle wide center={inner} each={id => (id === "fac" ? {} : surveyDone(id) ? {} : { away: true, badge: "answering", bc: "grey" })} />
    </Center>
  );
}

function Choose3() {
  const t = now();
  const sel = new Set<string>(G.MY.cond || []);
  const cardsAt = G.SH.t0, end = cardsAt + 120000, over = t >= end;
  wake(cardsAt); wake(end);
  const toggle = (id: string) => { const s = new Set(sel); if (s.has(id)) s.delete(id); else if (s.size < 3) s.add(id); G.MY.cond = [...s]; touch(); };
  return (
    <Center>
      <h2 style={{ fontSize: "1.5rem" }}>{(F as Record<string, string>).F14}</h2>
      {t < cardsAt
        ? <p className="hint">The cards are coming…</p>
        : <>
            {over ? <Timeline until={end} total={1} red full pre="Time is up · finish your choice" /> : <Timeline until={end} total={120} fmt="mmss" />}
            <p className="hint">Choose 3 cards · {sel.size} / 3</p>
            <div className="deal anim">
              {COND.map((c: { id: string; text: string }, i: number) => (
                <button key={c.id} type="button" data-c={c.id} aria-pressed={sel.has(c.id)} className={`pickable ${sel.has(c.id) ? "on" : ""} ${!sel.has(c.id) && sel.size >= 3 ? "off" : ""}`} style={{ animationDelay: `${i * 0.1}s` }} onClick={() => toggle(c.id)}>
                  <img className="cimg" src={IMG[c.id]} alt={c.text} />
                </button>
              ))}
            </div>
          </>}
    </Center>
  );
}

function Round() {
  const r = G.SH.round;
  if (!r) return null;
  if (r.done) {
    return (
      <Center>
        <Circle wide
          center={<><button className="btn" type="button" id="agree" disabled={!!G.MY.f.agree} onClick={() => setFlag("agree")}>{G.MY.f.agree ? "You agreed" : "I agree to respect everyone's conditions"}</button><span className="hint">Your three conditions go with you into every duo room.</span></>}
          under={id => <div className="tri">{condOf(id).map((c: string) => <span key={c} className={`chip ${CMAP[c].colour}`}>{CMAP[c].text}</span>)}</div>}
          each={id => (id === "fac" ? {} : { badge: flag(id, "agree", 1, 5, r.doneT || G.SH.t0) ? "agreed" : null })} />
      </Center>
    );
  }
  if (!r.speaker) return <Center><Circle wide center={<span className="hint">Listen to the facilitator.</span>} /></Center>;
  const spk = person(r.speaker), meSp = r.speaker === G.ME.id;
  if (!r.card) {
    if (meSp) {
      const left = (G.MY.cond || []).filter((c: string) => !r.heard.includes(c));
      return (
        <Center>
          <span className="banner">It's your turn. Show one of your cards.</span>
          <div className="deal" style={{ maxWidth: 520 }}>
            {left.map((c: string) => <button key={c} type="button" className="pickable" data-show={c} onClick={() => { G.MY.show = c; touch(); }}><img className="cimg" src={IMG[c]} alt={CMAP[c].text} /></button>)}
          </div>
        </Center>
      );
    }
    return <Center><Circle center="" each={id => ({ hi: id === r.speaker, badge: id === r.speaker ? "next" : null })} /></Center>;
  }
  const holders = everyone().filter(id => id !== r.speaker && condOf(id).includes(r.card));
  const iHold = holders.includes(G.ME.id);
  const up = holders.filter(id => raisedHand(id, r));
  return (
    <Center>
      <Circle
        center={<div className="fadein" style={{ width: "100%" }}><CImg k={r.card} /></div>}
        each={id => ({ hi: id === r.speaker, badge: id === r.speaker ? "showing" : holders.includes(id) && raisedHand(id, r) ? "hand up" : null, bc: id === r.speaker ? "" : "hand" })} />
      {iHold && <button className="btn" type="button" id="hand" disabled={!!G.MY.raised[r.card as string]} onClick={() => { G.MY.raised[r.card as string] = true; touch(); }}>{G.MY.raised[r.card as string] ? "Your hand is up" : "I chose this card too · raise my hand"}</button>}
      <span className="meter">{spk.name}{meSp ? " (you)" : ""} shows a condition · {up.length} {up.length === 1 ? "hand" : "hands"} up</span>
      {r.heard.length > 0 && <div className="minis">{r.heard.map((c: string) => <Mini key={c} id={c} />)}</div>}
    </Center>
  );
}

function Brief({ S }: { S: Step }) {
  return (
    <Center>
      <Circle wide center={
        <div className="xfade">
          {S.from && <div className="out"><CImg k={S.from} /></div>}
          <div className="in panel-txt" style={{ animationDelay: S.from ? ".9s" : "0s" }}>
            {S.id === "3.2" ? <>
              <p>In a moment you go into a duo room with one other person. Your 3 conversation conditions go with you. Before you can start, you'll have to accept each other's conversation conditions.</p>
              <p>You get three questions, 3 minutes each. Share the time equally.</p>
              <p><b>Share at your own comfort level.</b></p>
            </> : <>
              <p>New duos. You will see each other's red and green cards.</p>
              <p>Click one card that intrigues you and ask <b>if</b> the person wants to share how this card affects their daily life or work. They can refuse and ask you to choose another card.</p>
              <p>3 minutes each, then you change roles.</p>
              <p><b>It is a conversation: feel free to ask questions or to refuse them. Being quiet is also okay.</b></p>
            </>}
          </div>
        </div>} />
    </Center>
  );
}

const POLLQ = ["Did you like this?", "Did you learn something new?", "Did you have something in common?", "Did you notice any differences?"];
function Poll() {
  const qi = G.SH.poll ? G.SH.poll.qi : 0;
  const ids = everyone();
  const v = (id: string) => voteOf(id, qi);
  const up = ids.filter(id => v(id) === "up"), dn = ids.filter(id => v(id) === "down");
  const vote = (x: "up" | "down") => () => { if (!G.SH.poll) return; G.MY.votes[G.SH.poll.qi] = x; touch(); };
  return (
    <Center>
      <Circle wide
        each={id => (id === "fac" ? {} : { badge: v(id) === "up" ? "up" : v(id) === "down" ? "down" : null, bc: v(id) === "down" ? "grey" : "" })}
        center={<>
          <h2 style={{ fontSize: "1.3rem" }}>{POLLQ[qi]}</h2>
          <div className="row-btns">
            <button className={`btn thumbbtn ${G.MY.votes[qi] === "up" ? "ok" : "ghost"}`} type="button" data-vote="up" onClick={vote("up")}><Thumb />Up</button>
            <button className={`btn thumbbtn ${G.MY.votes[qi] === "down" ? "ok" : "ghost"}`} type="button" data-vote="down" onClick={vote("down")}><Thumb rot={180} />Down</button>
          </div>
          <span className="meter">{up.length} up · {dn.length} down</span>
        </>} />
    </Center>
  );
}

export default function Participant() {
  const S = st();
  const body = (() => {
    switch (S.kind) {
      case "welcome": return <Welcome />;
      case "noscreens": return <NoScreens />;
      case "card": return <CardScreen S={S} />;
      case "brieftext": return <BriefText S={S} />;
      case "takeaway": return <Takeaway S={S} />;
      case "back": return <Back />;
      case "follow": return <Follow />;
      case "gift": return <Gift />;
      case "row": return <Row />;
      case "torow": return <ToRow />;
      case "greet": return <Greet />;
      case "lineup": return <Lineup S={S} />;
      case "thumbs": return <Thumbs />;
      case "duo3": return <Duo3 />;
      case "ifduo": return <IfDuo />;
      case "survey": return <Survey />;
      case "choose3": return <Choose3 />;
      case "round": return <Round />;
      case "brief": return <Brief S={S} />;
      case "poll": return <Poll />;
      default: return null;
    }
  })();
  if (G.SH.closed) {
    return <section className="screen"><Head where="Closed" /><div className="body"><div className="center"><span className="bigsay">The session is closed. Thank you.</span></div></div></section>;
  }
  const duoCh = S.kind === "duo3" ? 3 : S.kind === "ifduo" ? 5 : 0;
  const where = duoCh ? `Chapter ${duoCh} · Duo room` : CHNAME[S.ch];
  const meta = duoCh ? `With ${person(partner(duoCh)).name}` : S.kind === "survey" ? "Six questions" : S.kind === "lineup" ? (G.SH.ph === "silent" ? "Silent line-up · microphones off" : "Check · talk and adjust") : S.kind === "welcome" ? "Before the session" : S.kind === "takeaway" ? "Reading moment" : "Main room · everyone";
  return (
    <section className="screen" aria-label="Participant screen" key={G.SH.i}>
      <Head where={where} meta={meta} />
      <div className="body enter">{duoCh > 0 && <PartnerConds p={partner(duoCh)} />}{body}</div>
    </section>
  );
}
