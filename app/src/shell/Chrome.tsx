import { video } from "../video";
import { G, owner } from "../engine/state";
import { STEPS, CHNAME } from "../engine/steps";
import { goStep } from "../engine/logic";
import { actions, allReady, allSurvey } from "../engine/actions";
import { setView, ui } from "../engine/store";
import { subtitle } from "../engine/session";
import type { ChapterId } from "../engine/types";

const CHAPTERS: ChapterId[] = ["L", "1", "2", "3", "4", "5", "6", "C"];

const liveStatus = (mode: "host" | "guest") => {
  const n = G.PEERS.length;
  if (mode === "host") return n ? `${n} ${n === 1 ? "guest" : "guests"} connected` : "Waiting for guests…";
  return G.PEERS.some((p: { id: string }) => p.id === "host") ? `Following the session leader · ${n + 1} people live` : "Waiting for the session leader…";
};

export function TopBar() {
  const mode = G.MODE;
  return (
    <div className="topbar">
      <div className="brand">
        <b>iN-Clue Kick-off Digital · prototype 8</b>
        <span id="sub">{subtitle(mode)}{mode === "host" || mode === "guest" ? " · " + liveStatus(mode) : ""}</span>
      </div>
      <div className="controls" id="topctl" hidden={!mode}>
        <div className="seg" role="group" aria-label="View" id="viewseg" hidden={mode === "guest"}>
          <button type="button" id="v-b" aria-pressed={ui.VIEW === "b"} onClick={() => setView("b")}>Console + screen</button>
          <button type="button" id="v-p" aria-pressed={ui.VIEW === "p"} onClick={() => setView("p")}>Participant screen</button>
        </div>
        {video.adapter && (
          <div className="seg" role="group" aria-label="Camera and microphone" id="avseg">
            <button type="button" id="av-mic" aria-pressed={!!video.adapter.participants().find(p => p.local)?.mic} onClick={() => { const me = video.adapter!.participants().find(p => p.local); video.adapter!.setMic(!me?.mic); }}>Mic</button>
            <button type="button" id="av-cam" aria-pressed={!!video.adapter.participants().find(p => p.local)?.cam} onClick={() => { const me = video.adapter!.participants().find(p => p.local); video.adapter!.setCam(!me?.cam); }}>Camera</button>
          </div>
        )}
        <div className="seg" role="group" aria-label="Speed" id="speedseg" hidden={mode !== "solo"}>
          <button type="button" id="sp1" aria-pressed={G.SPEED === 1} onClick={() => { G.SPEED = 1; setView(ui.VIEW); }}>Real time</button>
          <button type="button" id="sp10" aria-pressed={G.SPEED === 10} onClick={() => { G.SPEED = 10; setView(ui.VIEW); }}>10× faster</button>
        </div>
      </div>
    </div>
  );
}

export function JourneyNav() {
  const cur = STEPS[G.SH.i]?.ch;
  return (
    <nav className="journey" id="journey" aria-label="Jump to chapter" hidden={!G.MODE || G.MODE === "guest"}>
      {CHAPTERS.map(c => (
        <button key={c} type="button" data-ch={c} className={c === cur ? "on" : ""} onClick={() => goStep(STEPS.findIndex(s => s.ch === c))}>
          {c === "L" ? "Welcome" : c === "C" ? "Closure" : "Ch " + c}
        </button>
      ))}
    </nav>
  );
}

export function StepBar() {
  const S = STEPS[G.SH.i];
  const show = !!G.MODE && owner();
  if (!show || !S) return <div className="stepbar" id="stepbar" hidden />;
  const ti = G.SH.ti || 0;
  const gate = (S.kind === "survey" && !allSurvey()) || (!!S.ready && !(ti === (S.texts?.length ?? 0) && allReady()));
  return (
    <div className="stepbar" id="stepbar">
      <button type="button" className="fbtn" id="prev" disabled={G.SH.i === 0} onClick={() => goStep(G.SH.i - 1)}>← Back</button>
      <div className="lab">
        <b id="stepname">{`${S.id} · ${CHNAME[S.ch]}`}</b>
        <span id="stepsub">{S.vis === "S" ? "Card on everyone's screen" : "Facilitator speaks"}</span>
      </div>
      <div className="fbtns" id="factions">
        {actions().map(([label, fn]) => (
          <button key={label} type="button" className="fbtn" onClick={fn}>{label}</button>
        ))}
      </div>
      <button type="button" className="fbtn primary" id="next"
        disabled={G.SH.i === STEPS.length - 1 || gate}
        title={gate ? (S.ready ? "Show all texts and wait until everyone is ready" : "Everyone must answer the six questions first") : ""}
        onClick={() => goStep(G.SH.i + 1)}>Next card →</button>
    </div>
  );
}
