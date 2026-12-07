import { video } from "../video";
import { G } from "../engine/state";
import { VideoEl } from "../steps/parts";

/** Live tiles of everyone in the video room, shown on screens that do not draw live faces themselves. */
export default function VideoStrip() {
  const a = video.adapter;
  if (!a || !G.MODE) return null;
  const ps = a.participants();
  if (!ps.length) return null;
  return (
    <div className="vstrip" aria-label="People in the room">
      {a.room?.startsWith("duo") && <span className="vroom">Your duo room</span>}
      {ps.map(p => (
        <div key={p.identity} className={`vtile ${p.local ? "me" : ""} ${p.speaking ? "hi" : ""}`}>
          {p.cam ? <VideoEl identity={p.identity} local={p.local} /> : <span className="ini">{p.name.slice(0, 1)}</span>}
          <span className="nm">{p.name}{p.local ? " (you)" : ""}</span>
          {!p.mic && <span className="off" title="Microphone off">mic off</span>}
        </div>
      ))}
    </div>
  );
}
