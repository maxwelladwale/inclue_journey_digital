import { useEffect } from "react";
import { G, owner } from "./engine/state";
import { startClock } from "./engine/clock";
import Console from "./shell/Console";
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
    startClock();
  }, []);
  const mode = G.MODE;
  const wide = !!mode && owner() && ui.VIEW === "b";
  return (
    <div className={"wrap" + (wide ? " wide" : "")} id="wrap">
      <TopBar />
      <JourneyNav />
      {!mode ? <main><StartScreen /></main> : (
        <main id="main" key="react">
          {wide ? (
            <div className="dual"><div id="con"><Console /></div><div id="par"><Participant /></div></div>
          ) : <Participant />}
        </main>
      )}
      <StepBar />
      <p className="note" id="footnote">{footnote(mode)}</p>
    </div>
  );
}
