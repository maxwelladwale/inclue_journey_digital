import { G } from "../engine/state";
import { video } from "./index";
import { liveFor } from "./live";

/**
 * Temporary bridge for screens the old renderer still draws as HTML: after each draw, put a live <video> into every face that has a camera.
 * One persistent element per face is moved into the fresh markup, so playback survives redraws. Delete when the last screen is React.
 */
type Entry = { el: HTMLVideoElement; off: () => void };
const pool = new Map<string, Entry>();

export function decorateFaces(root: ParentNode = document) {
  const a = video.adapter;
  const used = new Set<string>();
  if (a) {
    root.querySelectorAll<HTMLElement>(".face[data-id]").forEach(f => {
      const id = f.dataset.id!;
      const live = liveFor(id);
      if (!live) return;
      const nm = f.querySelector<HTMLElement>(".nm");
      if (nm) nm.textContent = live.name + (id === G.ME.id ? " (you)" : "");
      if (!live.cam) return;
      const key = live.identity + "|" + id;
      used.add(key);
      let e = pool.get(key);
      if (!e) {
        const el = document.createElement("video");
        el.className = "vid"; el.autoplay = true; el.playsInline = true; el.muted = true;
        e = { el, off: a.attach(live.identity, el) };
        pool.set(key, e);
      }
      if (e.el.parentElement !== f) f.prepend(e.el);
      if (e.el.paused) e.el.play().catch(() => {});
      f.classList.add("hasvid");
    });
  }
  for (const [k, e] of pool) if (!used.has(k)) { e.off(); e.el.remove(); pool.delete(k); }
}
