import { useSyncExternalStore } from "react";

/** Minimal external store: engine code calls notify() after any state change; React components call useStore(). */
const listeners = new Set<() => void>();
let version = 0;

export const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const getVersion = () => version;
export function notify() { version++; listeners.forEach(l => l()); }
export const useStore = () => useSyncExternalStore(subscribe, getVersion);

/** UI-only state (not part of the session). */
export const ui: { VIEW: "b" | "p" } = { VIEW: "b" };
export function setView(v: "b" | "p") { ui.VIEW = v; notify(); }
