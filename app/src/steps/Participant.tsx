import { useState } from "react";
import { G, touch, flag, everyone } from "../engine/state";
import { st, CHNAME } from "../engine/steps";
import { readyOf } from "../engine/actions";
import { rowOrder, isOut, xOf } from "../engine/logic";
import { person } from "../engine/state";
import { IMG, GIFTPDF } from "../content/images";
import { saveBlob } from "../lib/download";
import type { Step, StepKind } from "../engine/types";
import { Circle, CImg, TextCard, Face, Spread, Head, BOX1, BOX19 } from "./parts";

/** Kinds rendered by React. Everything else is still drawn by the legacy renderer. */
export const MIGRATED = new Set<StepKind>(["welcome", "noscreens", "card", "brieftext", "takeaway", "back", "follow", "gift", "row", "torow", "greet", "lineup"]);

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
      default: return null;
    }
  })();
  if (G.SH.closed) {
    return <section className="screen"><Head where="Closed" /><div className="body"><div className="center"><span className="bigsay">The session is closed. Thank you.</span></div></div></section>;
  }
  const meta = S.kind === "lineup" ? (G.SH.ph === "silent" ? "Silent line-up · microphones off" : "Check · talk and adjust") : S.kind === "welcome" ? "Before the session" : S.kind === "takeaway" ? "Reading moment" : "Main room · everyone";
  return (
    <section className="screen" aria-label="Participant screen" key={G.SH.i}>
      <Head where={CHNAME[S.ch]} meta={meta} />
      <div className="body enter">{body}</div>
    </section>
  );
}
