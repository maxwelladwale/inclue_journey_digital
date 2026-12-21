import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { video } from "../video";
import { liveFor } from "../video/live";
import { G, everyone, person, IDMAP, CMAP, now, condOf } from "../engine/state";
import { rowOrder } from "../engine/logic";
import { st, CHNAME } from "../engine/steps";
import { IMG } from "../content/images";

export type FaceOpts = { hi?: boolean; on?: React.HTMLAttributes<HTMLDivElement>; drag?: boolean; badge?: string | null; bc?: string; muted?: boolean; away?: boolean };

const Mic = () => (
  <svg viewBox="0 0 12 12" aria-hidden="true">
    <path d="M2 2l8 8M6 1.5a1.6 1.6 0 0 1 1.6 1.6v2.2M4.4 3.6v1.6A1.6 1.6 0 0 0 7 6.6M3 5.5a3 3 0 0 0 5 2.2M6 8.6V10.5" stroke="#fff" strokeWidth="1.2" fill="none" strokeLinecap="round" />
  </svg>
);

export function VideoEl({ identity }: { identity: string; local?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !video.adapter) return;
    const detach = video.adapter.attach(identity, el);
    el.play().catch(() => {});
    return detach;
  }, [identity]);
  // Audio is played by the adapter's own <audio> elements, so tiles are always muted.
  return <video ref={ref} className="vid" autoPlay playsInline muted />;
}

// Glide: when a screen change unmounts a face and the next screen mounts the same person,
// the new tile animates from the old tile's on-screen box to its own (FLIP).
const POS = new Map<string, { r: DOMRect; t: number }>();

export function Face({ id, o = {} }: { id: string; o?: FaceOpts }) {
  const sim = person(id);
  const live = liveFor(id);
  const p = live ? { ...sim, name: id === "fac" ? `${live.name} · facilitator` : live.name } : sim;
  const me = id === G.ME.id;
  const real = G.PEERS.some((q: { id: string }) => q.id === id) || !!live;
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const prev = POS.get(id);
    POS.delete(id);
    if (prev && performance.now() - prev.t < 600 && el.animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const r = el.getBoundingClientRect();
      const dx = prev.r.left - r.left, dy = prev.r.top - r.top, sx = prev.r.width / (r.width || 1), sy = prev.r.height / (r.height || 1);
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2 || Math.abs(sx - 1) > 0.02) {
        el.style.zIndex = "5";
        const a = el.animate(
          [{ transformOrigin: "0 0", transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})` }, { transformOrigin: "0 0", transform: "none" }],
          { duration: 500, easing: "cubic-bezier(.3,.7,.2,1)" },
        );
        a.onfinish = a.oncancel = () => { el.style.zIndex = ""; };
      }
    }
    return () => { POS.set(id, { r: el.getBoundingClientRect(), t: performance.now() }); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  return (
    <div ref={box} className={`face ${me ? "me" : ""} ${o.hi || live?.speaking ? "hi" : ""} ${o.drag ? "drag" : ""}`} data-id={id} style={{ background: `linear-gradient(140deg, ${p.hue}, ${p.hue}99)` }} {...o.on}>
      {live?.cam ? <VideoEl key={live.identity} identity={live.identity} local={live.local} /> : <span className="ini">{p.name.slice(0, 1)}</span>}
      <span className="nm">{p.name}{me ? " (you)" : ""}</span>
      {real && !live?.cam && live && <span className="call">live</span>}
      {o.badge && <span className={`badge ${o.bc || ""}`}>{o.badge}</span>}
      {o.muted && <span className="mute"><Mic /></span>}
    </div>
  );
}

let ROWDONE = -1;

export function rowTarget(id: string): [number, number, number] {
  const o = rowOrder(), n = o.length, two = n > 8;
  if (id === "fac") return [50, 17, two ? 14 : 20];
  const i = o.indexOf(id);
  if (!two) return [+(7 + i * (86 / Math.max(1, n - 1))).toFixed(2), 74, 11];
  const per = Math.ceil(n / 2), r = Math.floor(i / per), c = i % per;
  return [+(7 + c * (86 / Math.max(1, per - 1))).toFixed(2), r ? 86 : 66, 11];
}

export function Circle({ center, wide, each, row, under }: { center: ReactNode; wide?: boolean; each?: (id: string) => FaceOpts; row?: boolean; under?: (id: string) => ReactNode }) {
  const ids = ["fac", ...everyone()];
  const n = ids.length;
  const instant = row && ROWDONE === G.SH.i;
  const [go, setGo] = useState(!!instant);
  useEffect(() => {
    if (!row || go) return;
    ROWDONE = G.SH.i;
    const t = setTimeout(() => setGo(true), 700);
    return () => clearTimeout(t);
  }, [row, go]);
  return (
    <div className={`circle ${row ? "torow" : ""} ${under ? "tall" : ""}`}>
      {ids.map((id, i) => {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
        const e = each ? each(id) : {};
        let x = 50 + 41 * Math.cos(a), y = 50 + (under ? 37 : 39.5) * Math.sin(a), w: number | undefined = n > 9 ? 14 : undefined;
        if (row && go) [x, y, w] = rowTarget(id);
        const style: CSSProperties = { left: `${x.toFixed(2)}%`, top: `${y.toFixed(2)}%` };
        if (w) style.width = `${w}%`;
        if (instant) style.transition = "none";
        return (
          <div key={id} className={`seat ${e.away ? "away" : ""}`} style={style}>
            <Face id={id} o={e} />
            {under && id !== "fac" && <div className="under">{under(id)}</div>}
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

export function Mini({ id, i = 0, pick, delay, still, onClick, rm }: { id: string; i?: number; pick?: boolean; delay?: number; still?: boolean; onClick?: () => void; rm?: (el: HTMLElement) => void }) {
  const c = IDMAP[id] || CMAP[id];
  const style: CSSProperties = still ? { animation: "none" } : { animationDelay: `${(delay ?? Math.min(i, 20) * 0.06).toFixed(2)}s` };
  const cls = `mini ${c.colour} ${still ? "" : "appear"} ${pick ? "pick" : ""}`;
  if (rm) return <button type="button" className={cls} style={style} aria-label={`Take out: ${c.text}`} data-rm={id} onClick={e => rm(e.currentTarget)}>{c.text}</button>;
  if (onClick) return <button type="button" className={cls} style={style} data-pick={id} onClick={onClick}>{c.text}</button>;
  return <div className={cls} style={style}>{c.text}</div>;
}

export function Spread({ ids, mode = "plain", rm }: { ids: string[]; mode?: "plain" | "fall" | "big"; rm?: (el: HTMLElement, id: string) => void }) {
  const sorted = [...ids].sort((a, b) => IDMAP[a].number - IDMAP[b].number);
  const by = (col: string) => sorted.filter(i => IDMAP[i].colour === col);
  const order = [...by("yellow"), ...by("red"), ...by("green")];
  let n = 0;
  return (
    <div className={`spread ${mode === "fall" ? "fall" : ""} ${mode === "big" ? "big sparkle" : ""}`}>
      {(["green", "red", "yellow"] as const).map(col => (
        <div className="rowc" key={col}>
          {by(col).map(i => (
            <Mini key={i} id={i} i={n++} rm={rm ? el => rm(el, i) : undefined}
              delay={mode === "fall" ? order.indexOf(i) * 0.09 : mode === "big" ? n * 0.08 : undefined} />
          ))}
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

export const mmss = (s: number) => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

/** Countdown bar. The shell's tick loop animates `.tlw[data-until]` and `[data-cu]` elements in place. */
export function Timeline({ until, total, pre = "", fmt = "", red, full, sub = 0 }: { until: number; total: number; pre?: string; fmt?: "s" | "mmss" | ""; red?: boolean; full?: boolean; sub?: number }) {
  const rem = (until - now()) / 1000 - sub;
  const pct = Math.max(0, Math.min(100, (rem / total) * 100));
  const label = pre + (fmt === "s" ? `${Math.ceil(Math.max(0, rem))} s` : fmt === "mmss" ? mmss(rem) : "");
  return (
    <div className="tlw" data-until={until} data-total={total} data-sub={sub} data-pre={pre} data-fmt={fmt}>
      <div className={`tl ${red ? "red" : ""}`}><i style={{ width: `${red && full ? 100 : pct}%` }} /></div>
      {(fmt || pre) && <span className="lbl">{label}</span>}
    </div>
  );
}

export const Countdown = ({ until }: { until: number }) => <span data-cu={until}>{Math.ceil(Math.max(0, (until - now()) / 1000))}</span>;

export function MiniBtn({ id, onClick, dim }: { id: string; onClick?: () => void; dim?: boolean }) {
  const c = IDMAP[id] || CMAP[id];
  const cls = `mini ${c.colour} ${dim ? "dim" : ""}`;
  return onClick
    ? <button type="button" data-pick={id} className={cls} onClick={onClick}>{c.text}</button>
    : <div className={cls}>{c.text}</div>;
}

export function PartnerConds({ p }: { p: string }) {
  const c = condOf(p) || [];
  if (!c.length) return null;
  return <aside className="mycond" aria-label={`Conversation conditions of ${person(p).name}`}><b>{person(p).name}'s conditions</b>{c.map((x: string) => <Mini key={x} id={x} />)}</aside>;
}
