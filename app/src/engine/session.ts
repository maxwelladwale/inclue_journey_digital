import { G, ALLFAKES, EXTRAFAKES, now, refillFakes } from "./state";
import { notify, ui } from "./store";
import type { Mode } from "./types";

const GUEST_HUES = ["#2F9C8F", "#B8527A", "#7A5AA8", "#C47A2C", "#4E8A3A", "#A8433B"];

/** Start a session. Only solo mode works until SessionApi/VideoAdapter replace the claude.ai live-room sync. */
export function startSession(mode: Mode, name: string, size = 8, facMe = false) {
  const n = name.trim().slice(0, 30);
  if (n) G.ME.name = n;
  G.MODE = mode;
  G.FACME = mode === "solo" && facMe;
  if (mode === "solo") {
    G.SIZE = size;
    if (size > 8) G.FAKES = [...ALLFAKES, ...EXTRAFAKES];
  } else {
    // the leader is always "host"; each guest gets its own id so any number of guests can join
    G.ME.id = mode === "host" ? "host" : "g-" + Math.random().toString(36).slice(2, 7);
    G.ME.hue = mode === "host" ? "#2F7BB6" : GUEST_HUES[Math.floor(Math.random() * GUEST_HUES.length)];
    G.PEERS = []; G.PEERD = {};
    refillFakes();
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
