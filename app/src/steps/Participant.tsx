import { useState } from "react";
import { G, touch, flag, everyone } from "../engine/state";
import { st, CHNAME } from "../engine/steps";
import { readyOf } from "../engine/actions";
import { IMG, GIFTPDF } from "../content/images";
import { saveBlob } from "../lib/download";
import type { Step, StepKind } from "../engine/types";
import { Circle, CImg, TextCard, Face, Spread, Head, BOX1, BOX19 } from "./parts";

/** Kinds rendered by React. Everything else is still drawn by the legacy renderer. */
export const MIGRATED = new Set<StepKind>(["welcome", "noscreens", "card", "brieftext", "takeaway", "back", "follow", "gift"]);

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
      default: return null;
    }
  })();
  if (G.SH.closed) {
    return <section className="screen"><Head where="Closed" /><div className="body"><div className="center"><span className="bigsay">The session is closed. Thank you.</span></div></div></section>;
  }
  const meta = S.kind === "welcome" ? "Before the session" : S.kind === "takeaway" ? "Reading moment" : "Main room · everyone";
  return (
    <section className="screen" aria-label="Participant screen" key={G.SH.i}>
      <Head where={CHNAME[S.ch]} meta={meta} />
      <div className="body enter">{body}</div>
    </section>
  );
}
