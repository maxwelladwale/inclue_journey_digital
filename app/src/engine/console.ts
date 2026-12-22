// Facilitator-console helpers: per-person status text, action hints and duo-room progress.
import { G, pd, flag, condOf, fakeDone } from "./state";
import { IDN } from "./state";
import { st } from "./steps";
import type { Step } from "./types";
import { surveyDone, raisedHand, chooseCount, swipePos, isOut } from "./logic";
import { readyOf } from "./actions";
import { now } from "./state";

export function statusOf(id: string): [string, boolean]{ const S = st(); const f = (k: string, lo?: number, hi?: number, base?: number) => flag(id, k, lo, hi, base);
  switch (S.kind){
    case "survey": return surveyDone(id) ? ["Answered", true] : ["Answering", false];
    case "noscreens": return f("noshot", 1, 6) ? ["Agreed", true] : ["—", false];
    case "row": return f("inrow", 1, 6) ? ["Standing", true] : ["—", false];
    case "lineup": return isOut(id) ? ["Prefers not to", false] : ["In the line-up", true];
    case "choose3": { const n = chooseCount(id); return [n + " / 3 cards", n === 3]; }
    case "swipe": { const n = swipePos(id); return [n + " / " + IDN.length, n >= IDN.length]; }
    case "card": if (S.ready && (G.SH.ti || 0) === (S.texts?.length ?? 0)) return readyOf(id) ? ["Ready", true] : ["Not ready yet", false]; return S.commit ? (f("commit", 1, 5) ? ["Committed", true] : ["—", false]) : ["Connected", true];
    case "post": { const d = pd(id); const ok = d ? !!d.svy2 : fakeDone(id, "svy2", 10, 40, G.SH.t0); return ok ? ["Answered", true] : ["Answering", false]; }
    case "round": { const r = G.SH.round; if (!r) return ["—", false]; if (r.done) return f("agree", 1, 5, r.doneT || G.SH.t0) ? ["Agreed", true] : ["—", false]; if (!r.card) return [r.speaker === id ? "Called" : "—", r.speaker === id];
      return id === r.speaker ? ["Showing", true] : raisedHand(id, r) && condOf(id).includes(r.card) ? ["Hand up", true] : condOf(id).includes(r.card) ? ["Has this card", false] : ["—", false]; }
    default: return ["Connected", true];
  }
}

export const ACT: Record<string, string> = {
  survey:"Type the code from your email and send it to the screens. You can go on once everyone is in the circle.",
  noscreens:"Wait until everyone has agreed.",
  lineup:"Press “Show the question” when you have read it aloud. Press “Switch to Check” when the row is complete.",
  takeaway:"Press “Turn the card” to show the text side, then read it slowly.",
  choose3:"Press “Show the sentence and cards” when you are ready. Go on when everyone has 3 cards or the time is up.",
  round:"Call the first person. The tool calls the next people by itself.",
  duo3:"The rooms run on their own. Close them early only if needed.",
  poll:"Ask each question aloud. The next one appears when everyone has answered.",
  swipe:"Give everyone an extra minute if needed. Reshuffle a deck if someone wants to start over.",
  brieftext:"Press “Show the text on screen” when you want participants to read it.",
  common:"The rooms run on their own. Close them early only if needed.",
  gallery:"Read the text aloud, then press “Start the carousel” when everyone is ready to focus.",
  ifduo:"The rooms run on their own. Close them early only if needed.",
  missing:"Press “Show the cards nobody took”, then explain them.",
  post:"Type the code from your email and send it to the screens.",
  end:"Close the session when everyone has written their message.",
  follow:"Explain the follow-ups, then press \u201cShow the follow-up cards\u201d."};
export function actHint(S: Step): string{ if (S.act) return S.act; if (S.kind === "card" && S.commit) return "Wait until everyone has committed.";
  if (S.id === "4.1") return "Press \u201cShow the text\u201d three times, one text at a time. Go on when everyone has clicked \u201cI'm ready\u201d.";
  if (S.kind === "card" && S.texts) return "Read the card, then press \u201cShow the text\u201d: the text replaces the card in the circle.";
  if (S.kind === "gallery") return "Read the text aloud and press \u201cStart the carousel\u201d when everyone is ready to focus. When everyone's cards have been seen, press \u201cShow the text\u201d for the duo-room instructions.";
  if (S.kind === "choose3") return "The cards appear on everyone's screen. Go on when everyone has 3 cards or the time is up.";
  if (S.kind === "missing") return "Explain the cards nobody took.";
  if (S.kind === "reflect") return "Ask the question. Press \u201cUnmute everyone\u201d if you want to hear reactions.";
  if (S.kind === "takeaway") return "Press \u201cTurn the card\u201d to show the text side, then read it slowly. Microphones stay open."; return ACT[S.kind] || ""; }
export function progress(){ const t = now(), k = st().kind;
  if (k === "duo3" && G.SH.duo){ const d = G.SH.duo; if (d.ph === "q") return ((d.qn - 1) + (1 - (d.until - t) / 180000)) / 3; if (d.ph === "recto" || d.ph === "think") return (d.qn - 1) / 3; return d.ph === "back" ? 1 : 0; }
  if (k === "common" && G.SH.com){ const c = G.SH.com; return c.ph === "thanks" ? 1 : c.ph === "talk" ? .33 + .67 * (1 - ((c.talkEnd ?? 0) - t) / 120000) : Math.min(.33, (t - c.t0) / 180000); }
  if (k === "ifduo" && G.SH.ifr){ const r = G.SH.ifr; return r.ph === "ask1" ? (1 - (r.until - t) / 180000) / 2 : r.ph === "ask2" ? .5 + (1 - (r.until - t) / 180000) / 2 : r.ph === "thanks" ? 1 : 0; }
  return 0; }

