import { G, ALLFAKES, EXTRAFAKES, now } from "./state";
import { notify, ui } from "./store";
import type { Mode } from "./types";

/** Start a session. Only solo mode works until SessionApi/VideoAdapter replace the claude.ai live-room sync. */
export function startSession(mode: Mode, name: string, size = 8) {
  const n = name.trim().slice(0, 30);
  if (n) G.ME.name = n;
  G.MODE = mode;
  if (mode === "solo") {
    G.SIZE = size;
    if (size > 8) G.FAKES = [...ALLFAKES, ...EXTRAFAKES];
  } else {
    G.ME.id = mode;
    G.ME.hue = mode === "host" ? "#2F7BB6" : "#2F9C8F";
    G.FAKES = ALLFAKES.filter((f: { id: string }) => f.id !== "tomas");
    G.SPEED = 1;
  }
  G.SH.t0 = now();
  G.lastStepSeen = -1;
  if (mode === "guest") ui.VIEW = "p";
  notify();
}

export const subtitle = (mode: Mode | null) =>
  mode === "solo" ? "EN for EU package · you and seven simulated colleagues"
  : mode === "host" ? "Live test · you lead and take part"
  : mode === "guest" ? "Live test · you follow the session leader"
  : "EN for EU package";

export const footnote = (mode: Mode | null) =>
  mode === "guest" ? "The session leader moves the session forward. Keep your video call open next to this page."
  : "Prototype: faces are placeholders. In the finished app the video is built in.";
