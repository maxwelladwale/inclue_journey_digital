import { useEffect, useLayoutEffect } from "react";
import { G, owner, hooks } from "./engine/state";
import { st } from "./engine/steps";
import VideoStrip from "./shell/VideoStrip";
import Participant, { MIGRATED } from "./steps/Participant";
import { useStore, ui } from "./engine/store";
import { footnote } from "./engine/session";
import { TopBar, JourneyNav, StepBar } from "./shell/Chrome";
import StartScreen from "./shell/StartScreen";

let booted = false;

export default function App() {
  useStore();
  useEffect(() => {
    if (booted) return;
    booted = true;
    import("./legacy/prototype"); // starts the legacy render loop
  }, []);
  const mode = G.MODE;
  const migrated = !!mode && MIGRATED.has(st().kind);
  // When the structure switches between React and legacy rendering, let legacy redraw into the fresh container.
  useLayoutEffect(() => { if (mode) hooks.render(); }, [migrated, mode]);
  const wide = !!mode && owner() && ui.VIEW === "b";
  return (
    <div className={"wrap" + (wide ? " wide" : "")} id="wrap">
      <TopBar />
      <JourneyNav />
      {mode && !migrated && <VideoStrip />}
      {!mode ? <main><StartScreen /></main> : migrated ? (
        <main id="main" key="react">
          {wide ? (
            <div className="dual"><div id="con" /><div id="par"><Participant /></div></div>
          ) : <Participant />}
        </main>
      ) : <main id="main" key="legacy"><div id="lg" /></main>}
      <StepBar />
      <p className="note" id="footnote">{footnote(mode)}</p>
    </div>
  );
}
