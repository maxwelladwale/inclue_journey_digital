import type { VideoAdapter, VideoParticipant } from "./types";

/** No-camera stand-in that connects browser tabs of one machine through BroadcastChannel. For tests and offline development (`?video=mock`). */
export class MockAdapter implements VideoAdapter {
  room: string | null = null;
  private ch: BroadcastChannel | null = null;
  private subs = new Set<() => void>();
  private dataSubs = new Set<(f: { identity: string; name: string }, t: string, p: unknown) => void>();
  private seen = new Map<string, { name: string; at: number }>();
  private identity = "m" + Math.random().toString(36).slice(2, 8);
  private name = "";
  private beat?: ReturnType<typeof setInterval>;
  private emit = () => this.subs.forEach(f => f());

  async connect(room: string, displayName: string) {
    this.room = room; this.name = displayName;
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
    this.beat = setInterval(() => this.hello(), 1000);
    this.emit();
  }
  private hello() { this.ch?.postMessage({ k: "hello", id: this.identity, name: this.name }); }
  async disconnect() { clearInterval(this.beat); this.ch?.close(); this.ch = null; this.room = null; this.seen.clear(); this.emit(); }
  participants(): VideoParticipant[] {
    const me: VideoParticipant = { identity: this.identity, name: this.name, local: true, speaking: false, cam: false, mic: false };
    return [me, ...[...this.seen].map(([identity, v]) => ({ identity, name: v.name, local: false, speaking: false, cam: false, mic: false }))];
  }
  attach() { return () => {}; }
  async setCam() {}
  async setMic() {}
  sendData(topic: string, payload: unknown) { this.ch?.postMessage({ k: "data", id: this.identity, name: this.name, topic, payload }); }
  onData(cb: (f: { identity: string; name: string }, t: string, p: unknown) => void) { this.dataSubs.add(cb); return () => { this.dataSubs.delete(cb); }; }
  subscribe(cb: () => void) { this.subs.add(cb); return () => { this.subs.delete(cb); }; }
}
