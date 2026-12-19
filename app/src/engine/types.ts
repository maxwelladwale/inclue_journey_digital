/** Core types for the kick-off engine. Shapes are taken from the prototype's runtime state. */

export type ChapterId = "L" | "1" | "2" | "3" | "4" | "5" | "6" | "C";
export type Mode = "solo" | "host" | "guest";

export type StepKind =
  | "welcome" | "survey" | "noscreens" | "card" | "takeaway" | "brieftext" | "row" | "torow" | "greet"
  | "lineup" | "choose3" | "round" | "brief" | "duo3" | "poll" | "swipe" | "sort" | "common"
  | "back" | "gallery" | "ifduo" | "missing" | "reflect" | "post" | "follow" | "gift" | "thumbs" | "end";

/** One entry of STEPS. Which fields are present depends on `kind`. */
export interface Step {
  id: string;
  ch: ChapterId;
  kind: StepKind;
  /** Facilitator script: either free text or scenario card ids (F01…). */
  say?: string;
  f?: string[];
  extraSay?: string;
  act?: string;
  /** "S" card on screen, "Q" question cards in rooms; otherwise read aloud. */
  vis?: "S" | "Q";
  /** Card artwork key, or [front, back] for takeaways. */
  img?: string | [string, string];
  /** Text card: [artwork key, title]. */
  tc?: [string, string];
  /** Text panels revealed one by one with "Show the text". */
  texts?: string[];
  screen?: string;
  ready?: boolean;
  commit?: boolean;
  own?: boolean;
  from?: string;
  /** Line-up ends [low, high]. */
  ends?: [string, string];
  /** Duo steps in chapter 4. */
  mode?: "same" | "diff";
  q?: string;
}

export interface Person { id: string; name: string; hue: string }

export interface ScenarioCard {
  id: string; deck_page: number; step: string; chapter: string; role: string;
  shown_to_participants: boolean; artwork: string; text: string;
}
export type CardColour = "red" | "yellow" | "green";
export interface ConversationCard { id: string; text: string; colour: CardColour; number?: number }
export interface IdentityCard { id: string; text: string; colour: CardColour; number: number }

/** Per-participant data. `f` holds one-shot flags for the current step (valid while `fi === SH.i`). */
export interface MyState {
  f: Record<string, boolean>;
  fi?: number;
  cond: string[];
  ident: string[];
  x: Record<number, number>;
  out: Record<number, boolean>;
  votes: Record<number, "up" | "down">;
  thumb: "up" | "mid" | "down" | null;
  pick: Record<string, string>;
  req: { card: string; n: number; t: number } | null;
  ans: { n: number; ans: "yes" | "no" } | null;
  show: string | null;
  raised: Record<string, boolean>;
  resh: number;
  msg: string | null;
  deckPos?: number;
  hist?: [string, boolean][];
  removed?: string[];
  keep?: string[];
  svy?: boolean; svy2?: boolean; svyStep?: "q"; svy2Step?: "q";
  codeTry?: string; codeTry2?: string; codeErr?: boolean;
  giftFlip?: boolean; msgSent?: boolean; draft?: string;
  swStarted?: boolean; didSwipe?: boolean; goneAt?: number;
}

export interface RoundState {
  speaker: string | null; card: string | null; cardT0: number; heard: string[]; spoken: string[];
  doneAt: number; spT0: number; done: boolean; doneT?: number;
}
export type DuoPhase = "checkin" | "recto" | "think" | "q" | "back";
export interface DuoState { ph: DuoPhase; qn: number; until: number; rt0?: number }
export interface PollState { qi: number; qT0: number; advAt: number }
export type CommonPhase = "closed" | "shown" | "talk" | "thanks";
export interface CommonState {
  ph: CommonPhase; t0: number; shownAt: number; auto: Record<string, string>; mode: "same" | "diff";
  talkEnd?: number; until?: number; autoDone?: boolean;
}
export interface GalleryState { idx: number; started: boolean; slideT0: number; order: string[] }
export type IfPhase = "arrive" | "ask1" | "ask2" | "thanks";
export interface IfDuoState { ph: IfPhase; until: number; t: number }

/** Shared session state, authored by the facilitator (SH in the prototype). */
export interface SessionState {
  i: number; t0: number; seq: number;
  ph: "silent" | "check"; qshown: boolean; qT?: number; flip: boolean; shownAt: number;
  round: RoundState | null; duo: DuoState | null; poll: PollState | null; com: CommonState | null;
  gal: GalleryState | null; ifr: IfDuoState | null;
  resh: Record<string, number>; code: string | false; galS: number; extra: number;
  missShown: boolean; closed: boolean; txt?: boolean; ti?: number; tiAt?: number;
  open?: boolean; fuShown?: boolean; msgs: unknown[];
}

/** The shared container every engine module reads and writes. */
export interface GState {
  MODE: Mode | null;
  ME: Person;
  /** The other real people in the room (leader and guests), keyed by their own Person id. */
  PEERS: Array<Person & { identity?: string }>;
  /** Guest only: host clock minus own clock, so timers agree. */
  skew: number;
  FAKES: Person[];
  SIZE: number;
  /** Solo mode with camera: my own video fills the facilitator tile instead of my participant tile. */
  FACME: boolean;
  SPEED: number; simNow: number; lastPerf: number; nextFake: number;
  MY: MyState; MYv: number; PEERD: Record<string, Partial<MyState>>; peerV: number;
  SH: SessionState;
  lastStepSeen: number;
}
