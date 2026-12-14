import type { VideoAdapter, VideoParticipant } from "./types";

const MOCKCAM = typeof location !== "undefined" && new URLSearchParams(location.search).get("video") === "mockcam";

/** No-camera stand-in that connects browser tabs of one machine through BroadcastChannel. For tests and offline development (`?video=mock`). */
export class MockAdapter implements VideoAdapter {
  mainRoom: string | null = null;
  private boCh: BroadcastChannel | null = null;
  private boName: string | null = null;
  private boSeen = new Map<string, { name: string; at: number }>();
  get room() { return this.boName ?? this.mainRoom; }
  private ch: BroadcastChannel | null = null;
  private subs = new Set<() => void>();
  private dataSubs = new Set<(f: { identity: string; name: string }, t: string, p: unknown) => void>();
  private seen = new Map<string, { name: string; at: number }>();
  private identity = "m" + Math.random().toString(36).slice(2, 8);
  private name = "";
  private beat?: ReturnType<typeof setInterval>;
  private emit = () => this.subs.forEach(f => f());

  async connect(room: string, displayName: string) {
    this.mainRoom = room; this.name = displayName;
    this.ch = new BroadcastChannel("kickoff-mock-" + room);
    this.ch.onmessage = e => {
      const m = e.data;
      if (m.k === "hello") {
        const isNew = !this.seen.has(m.id);
        this.seen.set(m.id, { name: m.name, at: Date.now() });
        if (isNew) { this.hello(); this.emit(); }
      } else if (m.k === "data") {
        this.dataSubs.forEach(f => f({ identity: m.id, name: m.name }, m.topic, m.payload));
      }
    };
    this.hello();
    this.beat = setInterval(() => { this.hello(); this.boHello(); }, 1000);
    this.emit();
  }
  private hello() { this.ch?.postMessage({ k: "hello", id: this.identity, name: this.name }); }
  async setBreakout(room: string | null) {
    this.boCh?.close(); this.boCh = null; this.boName = null; this.boSeen.clear();
    if (room) {
      this.boName = room;
      this.boCh = new BroadcastChannel("kickoff-mock-" + room);
      this.boCh.onmessage = e => { const m = e.data; if (m.k === "hello") { const isNew = !this.boSeen.has(m.id); this.boSeen.set(m.id, { name: m.name, at: Date.now() }); if (isNew) { this.boHello(); this.emit(); } } };
      this.boHello();
    }
    this.emit();
  }
  private boHello() { this.boCh?.postMessage({ k: "hello", id: this.identity, name: this.name }); }
  async disconnect() { clearInterval(this.beat); this.ch?.close(); this.ch = null; this.boCh?.close(); this.boCh = null; this.boName = null; this.boSeen.clear(); this.mainRoom = null; this.seen.clear(); this.emit(); }
  participants(): VideoParticipant[] {
    const me: VideoParticipant = { identity: this.identity, name: this.name, local: true, speaking: false, cam: MOCKCAM, mic: false };
    return [me, ...[...(this.boName ? this.boSeen : this.seen)].map(([identity, v]) => ({ identity, name: v.name, local: false, speaking: false, cam: MOCKCAM, mic: false }))];
  }
  /** With ?cam=1 every participant has a colour-coded test camera, so face and tile plumbing can be tested without hardware. */
  attach(identity: string, el: HTMLVideoElement) {
    if (!MOCKCAM) return () => {};
    const c = document.createElement("canvas"); c.width = 160; c.height = 120;
    const g = c.getContext("2d")!; let n = 0;
    const hue = [...identity].reduce((h, ch) => h + ch.charCodeAt(0), 0) % 360;
    const t = setInterval(() => { g.fillStyle = `hsl(${hue} 60% 45%)`; g.fillRect(0, 0, 160, 120); g.fillStyle = "#fff"; g.fillRect((n++ * 4) % 160, 50, 20, 20); }, 100);
    el.srcObject = c.captureStream(10);
    return () => { clearInterval(t); el.srcObject = null; };
  }
  async setCam() {}
  async setMic() {}
  sendData(topic: string, payload: unknown) { this.ch?.postMessage({ k: "data", id: this.identity, name: this.name, topic, payload }); }
  onData(cb: (f: { identity: string; name: string }, t: string, p: unknown) => void) { this.dataSubs.add(cb); return () => { this.dataSubs.delete(cb); }; }
  subscribe(cb: () => void) { this.subs.add(cb); return () => { this.subs.delete(cb); }; }
}
