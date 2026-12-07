import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { video, type VideoParticipant } from "../video";
import { G, everyone, person, IDMAP, CMAP } from "../engine/state";
import { st, CHNAME } from "../engine/steps";
import { IMG } from "../content/images";

export type FaceOpts = { hi?: boolean; drag?: boolean; badge?: string | null; bc?: string; muted?: boolean; away?: boolean };

const Mic = () => (
  <svg viewBox="0 0 12 12" aria-hidden="true">
    <path d="M2 2l8 8M6 1.5a1.6 1.6 0 0 1 1.6 1.6v2.2M4.4 3.6v1.6A1.6 1.6 0 0 0 7 6.6M3 5.5a3 3 0 0 0 5 2.2M6 8.6V10.5" stroke="#fff" strokeWidth="1.2" fill="none" strokeLinecap="round" />
  </svg>
);

/** The live participant shown in this tile: me, or the Nth other person who joined the room taking over the Nth simulated colleague. */
function liveFor(id: string): VideoParticipant | null {
  const a = video.adapter;
  if (!a) return null;
  const ps = a.participants();
  const local = ps.find(p => p.local) ?? null;
  const peer = G.PEER?.identity ? ps.find(p => p.identity === G.PEER!.identity) ?? null : null;
  if (id === "fac") return G.MODE === "host" ? local : G.MODE === "guest" ? peer : null;
  if (id === G.ME.id) return local;
  if (G.PEER && id === G.PEER.id) return peer;
  if (G.MODE !== "solo") return null;
  const k = G.FAKES.findIndex((f: { id: string }) => f.id === id);
  if (k < 0) return null;
  return ps.filter(p => !p.local).sort((x, y) => x.identity.localeCompare(y.identity))[k] ?? null;
}

export function VideoEl({ identity, local }: { identity: string; local: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !video.adapter) return;
    return video.adapter.attach(identity, el);
  }, [identity]);
  return <video ref={ref} className="vid" autoPlay playsInline muted={local} />;
}

export function Face({ id, o = {} }: { id: string; o?: FaceOpts }) {
  const sim = person(id);
  const live = liveFor(id);
  const p = live ? { ...sim, name: live.name } : sim;
  const me = id === G.ME.id;
  const real = (G.PEER && id === G.PEER.id) || !!live;
  return (
    <div className={`face ${me ? "me" : ""} ${o.hi || live?.speaking ? "hi" : ""} ${o.drag ? "drag" : ""}`} data-id={id} style={{ background: `linear-gradient(140deg, ${p.hue}, ${p.hue}99)` }}>
      {live?.cam ? <VideoEl key={live.identity} identity={live.identity} local={live.local} /> : <span className="ini">{p.name.slice(0, 1)}</span>}
      <span className="nm">{p.name}{me ? " (you)" : ""}</span>
      {real && !live?.cam && live && <span className="call">live</span>}
      {o.badge && <span className={`badge ${o.bc || ""}`}>{o.badge}</span>}
      {o.muted && <span className="mute"><Mic /></span>}
    </div>
  );
}

export function Circle({ center, wide, each }: { center: ReactNode; wide?: boolean; each?: (id: string) => FaceOpts }) {
  const ids = ["fac", ...everyone()];
  const n = ids.length;
  return (
    <div className="circle">
      {ids.map((id, i) => {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
        const e = each ? each(id) : {};
        const style: CSSProperties = { left: `${(50 + 41 * Math.cos(a)).toFixed(2)}%`, top: `${(50 + 39.5 * Math.sin(a)).toFixed(2)}%` };
        if (n > 9) style.width = "14%";
        return (
          <div key={id} className={`seat ${e.away ? "away" : ""}`} style={style}>
            <Face id={id} o={e} />
          </div>
        );
      })}
      <div className={`ccenter ${wide ? "wide" : ""}`}>{center}</div>
    </div>
  );
}

export const CImg = ({ k, cls = "" }: { k: string; cls?: string }) => (
  <div className={`cw ${cls}`}><img className="cimg" src={IMG[k]} alt="" /></div>
);

export type Box = [number, number, number, number];
export const BOX1: Box = [9.7, 36, 80.6, 28];
export const BOX19: Box = [9.7, 44.4, 80.6, 11.5];

export function TextCard({ art, text, box, cls = "" }: { art: string; text: string; box: Box; cls?: string }) {
  return (
    <div className={`cw ${cls} tc`}>
      <img className="cimg" src={IMG[art]} alt="" />
      <div className="tbox" style={{ left: `${box[0]}%`, top: `${box[1]}%`, width: `${box[2]}%`, height: `${box[3]}%` }}>{text}</div>
    </div>
  );
}

export function Mini({ id, i = 0 }: { id: string; i?: number }) {
  const c = IDMAP[id] || CMAP[id];
  return <div className={`mini ${c.colour} appear`} style={{ animationDelay: `${(Math.min(i, 20) * 0.06).toFixed(2)}s` }}>{c.text}</div>;
}

export function Spread({ ids }: { ids: string[] }) {
  const sorted = [...ids].sort((a, b) => IDMAP[a].number - IDMAP[b].number);
  let n = 0;
  return (
    <div className="spread">
      {(["green", "red", "yellow"] as const).map(col => (
        <div className="rowc" key={col}>
          {sorted.filter(i => IDMAP[i].colour === col).map(i => <Mini key={i} id={i} i={n++} />)}
        </div>
      ))}
    </div>
  );
}

export function Head({ where, meta }: { where: string; meta?: string }) {
  const chs = ["1", "2", "3", "4", "5", "6"];
  const cur = st().ch;
  const ci = chs.indexOf(cur);
  return (
    <div className="screen-head">
      <div><div className="where">{where}</div><div className="meta">{meta || ""}</div></div>
      <div className="chapters" aria-label="Journey">
        {chs.map((c, i) => <i key={c} className={`${i < ci || cur === "C" ? "done" : ""} ${c === cur ? "now" : ""}`} />)}
      </div>
    </div>
  );
}

export { CHNAME };
