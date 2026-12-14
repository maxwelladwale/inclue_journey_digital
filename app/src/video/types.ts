/** A person in the video room, as the UI sees them. */
export interface VideoParticipant {
  identity: string;
  name: string;
  local: boolean;
  speaking: boolean;
  cam: boolean;
  mic: boolean;
}

/** Provider-neutral video layer. Implemented by LiveKit now; the app never imports a provider directly. */
export interface VideoAdapter {
  /** The room whose people and video are shown: the breakout if one is active, otherwise the main room. */
  readonly room: string | null;
  /** The always-connected main room; it carries control messages. */
  readonly mainRoom: string | null;
  connect(room: string, displayName: string): Promise<void>;
  /** Join (or leave, with null) a media-only breakout room. Control messages stay in the main room. */
  setBreakout(room: string | null): Promise<void>;
  disconnect(): Promise<void>;
  participants(): VideoParticipant[];
  /** Attach a participant's camera to a <video>. Returns a detach function. */
  attach(identity: string, el: HTMLVideoElement): () => void;
  setCam(on: boolean): Promise<void>;
  setMic(on: boolean): Promise<void>;
  /** Broadcast a small JSON message to everyone in the room. */
  sendData(topic: string, payload: unknown): void;
  /** Receive messages from others. Returns an unsubscribe. */
  onData(cb: (from: { identity: string; name: string }, topic: string, payload: unknown) => void): () => void;
  /** Called after any change; returns an unsubscribe. */
  subscribe(cb: () => void): () => void;
}
