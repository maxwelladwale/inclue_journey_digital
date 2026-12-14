import { useEffect, useLayoutEffect } from "react";
import { G, owner, hooks } from "./engine/state";
import Participant from "./steps/Participant";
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
  // The facilitator console is still drawn by the legacy script into #con; redraw it when the layout changes.
  useLayoutEffect(() => { if (mode) hooks.render(); }, [mode]);
  const wide = !!mode && owner() && ui.VIEW === "b";
  return (
    <div className={"wrap" + (wide ? " wide" : "")} id="wrap">
      <TopBar />
      <JourneyNav />
      {!mode ? <main><StartScreen /></main> : (
        <main id="main" key="react">
          {wide ? (
            <div className="dual"><div id="con" /><div id="par"><Participant /></div></div>
          ) : <Participant />}
        </main>
      )}
      <StepBar />
      <p className="note" id="footnote">{footnote(mode)}</p>
    </div>
  );
}
