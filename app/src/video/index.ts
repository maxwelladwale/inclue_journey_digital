import { notify } from "../engine/store";
import { LiveKitAdapter } from "./livekit";
import { MockAdapter } from "./mock";
import { decorateFaces } from "./bridge";
import type { VideoAdapter, VideoParticipant } from "./types";

export type { VideoAdapter, VideoParticipant };

/** The active adapter, or null while the session runs on simulated tiles only. */
export const video: { adapter: VideoAdapter | null; error: string | null; name: string; code: string } = { adapter: null, error: null, name: "", code: "" };
const MODE = typeof location !== "undefined" ? new URLSearchParams(location.search).get("video") : null;
if (MODE === "mock" || MODE === "mockcam") (window as unknown as { __kv: unknown }).__kv = video;

/** Room name for a session code: "main" alone, or "main-<code>" so several demos can run at once. */
export const roomFor = (kind: "main" | `duo-${number}`, code: string) => {
  const c = code.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 16);
  return c ? `${kind}-${c}` : kind;
};

export async function startVideo(room: string, name: string, code = "") {
  video.name = name; video.code = code;
  const a: VideoAdapter = MODE === "mock" || MODE === "mockcam" ? new MockAdapter() : new LiveKitAdapter();
  a.subscribe(notify);
  a.subscribe(() => decorateFaces());
  video.error = null;
  try {
    await a.connect(room, name);
    video.adapter = a;
  } catch (e) {
    video.adapter = null;
    video.error = e instanceof Error ? e.message : "Could not start video.";
  }
  notify();
}

export async function stopVideo() {
  await video.adapter?.disconnect();
  video.adapter = null;
  notify();
}
