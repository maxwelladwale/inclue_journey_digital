// Session state container, people, simulated-time clock, per-participant data and selectors. Lifted from the prototype; typed incrementally.
import data from "../content/data.json";
import type { GState, Person, MyState, SessionState } from "./types";
const DATA = data;

export const hooks: { publish: () => void; render: () => void; sync: () => void } = { publish: () => {}, render: () => {}, sync: () => {} };

/** All mutable session state lives here so modules can share and reassign it. */
export const G: GState = {
  MODE: null,
  ME: { id: "me", name: "Sofia", hue: "#7C5CC4" },
  PEERS: [], skew: 0, FACME: false,
  FAKES: [],
  SIZE: 8,
  SPEED: 10, simNow: Date.now(), lastPerf: performance.now(), nextFake: Infinity,
  MY: {f:{}, cond:[], ident:[], x:{}, out:{}, votes:{}, thumb:null, pick:{}, req:null, ans:null, show:null, raised:{}, resh:0, msg:null},
  MYv: 0, PEERD: {}, peerV: 0,
  SH: {i:0, t0:Date.now(), seq:0, ph:"silent", qshown:false, flip:false, shownAt:0, round:null, duo:null, poll:null, com:null, gal:null, ifr:null, resh:{}, code:false, galS:60, extra:0, missShown:false, closed:false, msgs:[]},
  lastStepSeen: -1,
};
export const F = Object.fromEntries(DATA.scenario_cards.map(c => [c.id, c.text]));
export const COND = DATA.conversation_cards, IDN = DATA.identity_cards;
export const IDMAP: Record<string, (typeof IDN)[number]> = Object.fromEntries(IDN.map(c => [c.id, c])), CMAP: Record<string, (typeof COND)[number]> = Object.fromEntries(COND.map(c => [c.id, c]));
export const CODE = "4821";
export function rng(seed: number){ return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function hsh(s: string){ let h = 2166136261; for (let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 100000) / 100000; }

/* ---------------- people ---------------- */


export const ALLFAKES = [{id:"marc",name:"Marc",hue:"#2F7BB6"},{id:"aicha",name:"Aïcha",hue:"#C2558A"},{id:"wei",name:"Wei",hue:"#2F9C8F"},{id:"joana",name:"Joana",hue:"#C77B2A"},{id:"pieter",name:"Pieter",hue:"#5A7A2E"},{id:"lina",name:"Lina",hue:"#A2453A"},{id:"tomas",name:"Tomás",hue:"#4B5BB0"}];
G.FAKES = ALLFAKES;

export const people = () => [G.ME, ...G.PEERS, ...G.FAKES];
/** Live modes seat the room at 8: simulated colleagues fill whatever the real people leave empty. */
export function refillFakes(){ G.FAKES = ALLFAKES.slice(0, Math.max(0, 8 - 1 - G.PEERS.length)); }
export const isReal = (id: string) => id === G.ME.id || G.PEERS.some(p => p.id === id);
export function facPerson(){ if (G.MODE === "host") return {id:"fac", name:G.ME.name + " · facilitator", hue:G.ME.hue}; const h = G.MODE === "guest" ? G.PEERS.find(p => p.id === "host") : null; if (h) return {id:"fac", name:h.name + " · facilitator", hue:h.hue}; return {id:"fac", name:"Alan · facilitator", hue:"#3B4A9A"}; }
export const person = (id: string): Person => id === "fac" ? facPerson() : (people().find(p => p.id === id) || {id, name:"Someone", hue:"#555"});
export const isFake = (id: string) => G.FAKES.some(f => f.id === id);
export const R = rng(7);
export const FCOND: Record<string, string[]> = {}, FIDN: Record<string, string[]> = {};
export const RARE = new Set(["I63","I40","I31","I10","I49","I07","I19","I22","I03","I14","I55","I68","I25","I42"]);
export const EXTRAFAKES = [{id:"noor",name:"Noor",hue:"#8A5A9E"},{id:"kofi",name:"Kofi",hue:"#B0702F"},{id:"elif",name:"Elif",hue:"#2E7F7A"},{id:"mateo",name:"Mateo",hue:"#6D6F2A"}];

[...ALLFAKES, ...EXTRAFAKES].forEach(f => { FCOND[f.id] = COND.map(c => c.id).sort(() => R() - .5).slice(0, 3); FIDN[f.id] = IDN.filter(c => R() < (RARE.has(c.id) ? .05 : .3)).map(c => c.id); });

/* ---------------- clock ---------------- */

export const now = () => G.MODE === "solo" ? G.simNow : Date.now() + (G.MODE === "guest" ? G.skew : 0);

export function fakeAt(id: string, key: string, lo: number, hi: number, base: number){ return base + (lo + hsh(id + "|" + key) * (hi - lo)) * 1000; }
export function fakeDone(id: string, key: string, lo: number, hi: number, base: number){ const t = fakeAt(id, key, lo, hi, base); if (now() < t){ if (t < G.nextFake) G.nextFake = t; return false; } return true; }
export function wake(t: number){ if (t > now() && t < G.nextFake) G.nextFake = t; }

/* ---------------- my data ---------------- */


export function touch(){ G.MYv++; hooks.publish(); hooks.sync(); }
export const pd = (id: string): Partial<MyState> | null => id === G.ME.id ? G.MY : (G.PEERS.some(p => p.id === id) ? (G.PEERD[id] || {}) : null);
export function flag(id: string, key: string, lo = 1, hi = 6, base?: number){ const d = pd(id); if (d) return !!(d.f && d.fi === G.SH.i && d.f[key]); return fakeDone(id, key, lo, hi, base ?? G.SH.t0); }
export function condOf(id: string): string[]{ const d = pd(id); if (d) return d.cond || []; return FCOND[id]; }
export function identOf(id: string): string[]{ const d = pd(id); if (d) return d.ident || []; return FIDN[id]; }

/* ---------------- shared state ---------------- */

export const owner = () => G.MODE === "solo" || G.MODE === "host";
export function setSH(fn: (s: SessionState) => void){ fn(G.SH); G.SH.seq++; hooks.publish(); hooks.sync(); }
export const everyone = () => people().map(p => p.id);
