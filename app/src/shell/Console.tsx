import { useState } from "react";
import { G, F, IDN, CODE, now, person, everyone, setSH } from "../engine/state";
import { STEPS, st, scriptOf, CHNAME, TONE } from "../engine/steps";
import { rooms, swipePos, allMsgs } from "../engine/logic";
import { callFirst } from "../engine/actions";
import { statusOf, actHint, progress } from "../engine/console";
import { mmss } from "../steps/parts";
import { onePager } from "../lib/onepager";

let FCODE = "";

function CodePane() {
  const [v, setV] = useState(FCODE);
  return (
    <div className="pane">
      <h3>Code for the six questions</h3>
      <p className="note">Type the code you received by email and send it to everyone's screen.</p>
      <div className="setting">
        <input id="fcode" className="fcode" maxLength={12} autoComplete="off" value={v} aria-label="Code from your email" onChange={e => { FCODE = e.target.value; setV(e.target.value); }} />
        <button type="button" className="fbtn primary" id="fsend" onClick={() => { const c = v.trim(); if (c) setSH((s: typeof G.SH) => { s.code = c; }); }}>{G.SH.code ? "Sent · send again" : "Send to screens"}</button>
      </div>
      <p className="note">Prototype code: {CODE}</p>
    </div>
  );
}

function Messages() {
  const [note, setNote] = useState("");
  const msgs = allMsgs() as { name: string; company: string; text: string }[];
  return (
    <div className="pane">
      <h3>Messages received</h3>
      {msgs.length ? (
        <>
          <div className="msgs">{msgs.map((m, i) => <div key={i} className="msg"><b>{m.name} · {m.company}</b> {m.text}</div>)}</div>
          <button type="button" className="fbtn primary" id="onepager" onClick={async () => setNote(await onePager())}>Download the one-pager</button>
          <p className="note" id="opnote">{note}</p>
        </>
      ) : <p className="note">No messages yet.</p>}
    </div>
  );
}

function Extra() {
  const S = st();
  if (["duo3", "common", "ifduo"].includes(S.kind)) {
    const ch = S.kind === "duo3" ? 3 : S.kind === "common" ? 4 : 5;
    const pct = Math.round(progress() * 100);
    return (
      <div className="pane"><h3>Rooms</h3>
        <div className="rooms">
          {rooms(ch).map((d: string[], i: number) => (
            <div key={i} className="roomrow"><span>Room {i + 1} · {d.map(x => person(x).name).join(" & ")}</span><div className="bar"><i style={{ width: `${pct}%` }} /></div></div>
          ))}
        </div>
      </div>
    );
  }
  if (S.kind === "choose3") return <div className="pane"><h3>Time</h3><p className="note">Time left: {mmss((G.SH.t0 + 120000 - now()) / 1000)}</p></div>;
  if (S.kind === "swipe") {
    const end = G.SH.t0 + 240000 + G.SH.extra;
    return (
      <div className="pane"><h3>Swiping</h3><span className="note">Time left: {mmss((end - now()) / 1000)}</span>
        {everyone().map(id => { const n = swipePos(id); return <div key={id} className="prog"><span>{person(id).name}</span><div className="bar"><i style={{ width: `${(n / IDN.length) * 100}%` }} /></div><span>{n}</span></div>; })}
      </div>
    );
  }
  if (S.kind === "gallery") {
    const started = !!(G.SH.gal && G.SH.gal.started);
    return (
      <div className="pane"><h3>Gallery</h3>
        <div className="setting">
          <label htmlFor="gs">Seconds per person</label>
          <input id="gs" type="range" min={20} max={60} step={5} value={G.SH.galS} disabled={started} onChange={e => setSH((s: typeof G.SH) => { s.galS = +e.target.value; })} />
          <b>{G.SH.galS} s</b>
          <span className="note">≈ {Math.round((G.SH.galS * everyone().length) / 6) / 10} min in total</span>
        </div>
        <p className="note">{started ? "The carousel is running." : "Set the time per person before you start the carousel (maximum 1 minute)."}</p>
      </div>
    );
  }
  if (S.kind === "round" && G.SH.round && !G.SH.round.speaker) {
    return (
      <div className="pane"><h3>Call the first person</h3>
        <div className="fbtns">{everyone().map(id => <button key={id} type="button" className="fbtn" data-call={id} onClick={() => callFirst(id)}>{person(id).name}</button>)}</div>
      </div>
    );
  }
  if (S.kind === "survey" || S.kind === "post") return <CodePane />;
  if (S.kind === "end") return <Messages />;
  return null;
}

export default function Console() {
  const S = st();
  const nx = STEPS[G.SH.i + 1];
  const vis = S.vis === "S" ? <span className="pill s">Card on screen</span> : S.vis === "Q" ? <span className="pill q">Question cards in rooms</span> : <span className="pill r">Read aloud</span>;
  const script = S.kind === "round" && G.SH.round && G.SH.round.done ? (F as Record<string, string>).F16 : scriptOf(S);
  const hint = actHint(S);
  return (
    <div className="console">
      <div className="pane">
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}><span className="mono">{S.id} · {CHNAME[S.ch]}</span>{vis}</div>
        <h3>Say</h3>
        <div className="script">{script}</div>
        {hint && <p className="act"><b>Action</b> {hint}</p>}
        <p className="tone">Tone: {S.kind === "takeaway" ? "Read slowly and seriously. No space for comments." : TONE[S.ch]}</p>
        <div className="next"><b>Next card · {nx ? nx.id : "—"}</b><div className="script" style={{ fontSize: ".92rem", marginTop: 4 }}>{nx ? scriptOf(nx) : "End of session"}</div></div>
      </div>
      <Extra />
      <div className="pane">
        <h3>Room board</h3>
        <div className="people">
          {everyone().map(id => {
            const [tx, ok] = statusOf(id);
            return <div key={id} className="person"><span>{person(id).name}{id === G.ME.id ? " (you)" : ""}{G.PEERS.some(q => q.id === id) ? " · live" : ""}</span><span className={`st ${ok ? "ok" : ""}`}>{tx}</span></div>;
          })}
        </div>
        <p className="note">You see progress, never which identity cards someone takes.</p>
      </div>
    </div>
  );
}
