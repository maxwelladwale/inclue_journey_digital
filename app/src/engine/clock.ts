// The session clock: advances simulated time, runs the owner reducer and wakes the React store.
import { G, hooks, now, touch, owner } from "./state";
import { st } from "./steps";
import { onStepChanged, ownerLogic } from "./logic";
import { notify, ui } from "./store";

hooks.publish = () => notify();

let sigLast = "", lastConsole = 0, started = false;

function tick() {
  const p = performance.now(), dt = p - G.lastPerf;
  G.lastPerf = p;
  if (G.MODE) {
    if (G.MODE === "solo") G.simNow += dt * G.SPEED;
    if (G.SH.i !== G.lastStepSeen) { G.lastStepSeen = G.SH.i; onStepChanged(); }
    if (st().kind === "swipe" && G.SH.resh && G.SH.resh[G.ME.id] && G.SH.resh[G.ME.id] !== G.MY.resh) {
      G.MY.resh = G.SH.resh[G.ME.id]; G.MY.deckPos = 0; G.MY.hist = []; G.MY.ident = []; touch();
    }
    if (owner()) ownerLogic();
    const sig = G.SH.seq + ":" + G.MYv + ":" + G.peerV + ":" + ui.VIEW;
    if (sig !== sigLast || now() >= G.nextFake) {
      sigLast = sig;
      G.nextFake = Infinity; // screens call wake() while rendering to set the next wake-up
      notify();
    } else {
      updateTimers();
    }
  }
  requestAnimationFrame(tick);
}

function updateTimers() {
  document.querySelectorAll<HTMLElement>(".tlw[data-until]").forEach(w => {
    const rem = (+(w.dataset.until ?? 0) - now()) / 1000 - +(w.dataset.sub ?? 0);
    const i = w.querySelector("i"), red = !!w.querySelector(".tl.red");
    if (i && (!red || rem > 0)) i.style.width = Math.max(0, Math.min(100, (rem / +(w.dataset.total ?? 1)) * 100)) + "%";
    const l = w.querySelector(".lbl");
    if (l && w.dataset.fmt) {
      const pre = w.dataset.pre || "", r = Math.max(0, Math.ceil(rem));
      l.textContent = pre + (w.dataset.fmt === "s" ? r + " s" : Math.floor(r / 60) + ":" + String(r % 60).padStart(2, "0"));
    }
  });
  document.querySelectorAll<HTMLElement>("[data-cu]").forEach(e => { e.textContent = String(Math.ceil(Math.max(0, (+(e.dataset.cu ?? 0) - now()) / 1000))); });
  // the console shows live timers and progress: refresh it about once a second
  if (owner() && ui.VIEW === "b" && performance.now() - lastConsole > 1000) { lastConsole = performance.now(); notify(); }
}

export function startClock() {
  if (started) return;
  started = true;
  requestAnimationFrame(tick);
}
