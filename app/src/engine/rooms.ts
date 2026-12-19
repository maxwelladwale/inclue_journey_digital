import { G } from "./state";
import { duoRoomNo } from "./logic";
import { st } from "./steps";
import { notify } from "./store";
import { video, roomFor } from "../video";

/** Steps where the two real people work as a pair, away from the main room. Chapter 4 pairs you with a simulated partner, so it stays in the main room. */
const DUO_KINDS = new Set(["duo3", "ifduo"]);

/** The breakout room this person should be in right now, or null for the main room. */
export function breakoutWanted(): string | null {
  if (!DUO_KINDS.has(st().kind)) return null;
  const n = duoRoomNo(st().kind === "duo3" ? 3 : 5);
  return n ? roomFor(`duo-${n}`, video.code) : null;
}

let moving = false;

/** Move to the wanted room if not already there. Safe to call on every state change. */
export function followRoom() {
  const a = video.adapter;
  if (!a || moving || !G.MODE || G.MODE === "solo") return;
  const want = breakoutWanted() ?? a.mainRoom;
  if (!a.mainRoom || a.room === want) return;
  moving = true;
  a.setBreakout(want === a.mainRoom ? null : want).catch(() => {}).finally(() => { moving = false; notify(); });
}
