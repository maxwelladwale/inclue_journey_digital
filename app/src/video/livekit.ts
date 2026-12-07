import type { Room as LKRoom, Participant } from "livekit-client";
import type { VideoAdapter, VideoParticipant } from "./types";

const API = "/api/token";

export class LiveKitAdapter implements VideoAdapter {
  room: string | null = null;
  private lk: LKRoom | null = null;
  private subs = new Set<() => void>();
  private identity = "u" + Math.random().toString(36).slice(2, 8);
  private dataSubs = new Set<(f: { identity: string; name: string }, t: string, p: unknown) => void>();
  private emit = () => this.subs.forEach(f => f());

  async connect(room: string, displayName: string) {
    await this.disconnect();
    const res = await fetch(`${API}?room=${encodeURIComponent(room)}&identity=${this.identity}&name=${encodeURIComponent(displayName)}`);
    if (!res.ok) throw new Error(res.status === 503 ? "Video is not configured on this server." : `Token request failed (${res.status}).`);
    const { token, url } = await res.json();
    const { Room, RoomEvent } = await import("livekit-client");
    const lk = new Room({ adaptiveStream: true, dynacast: true });
    for (const ev of [RoomEvent.ParticipantConnected, RoomEvent.ParticipantDisconnected, RoomEvent.TrackSubscribed, RoomEvent.TrackUnsubscribed, RoomEvent.TrackMuted, RoomEvent.TrackUnmuted, RoomEvent.LocalTrackPublished, RoomEvent.LocalTrackUnpublished, RoomEvent.ActiveSpeakersChanged, RoomEvent.ParticipantNameChanged])
      (lk as { on(e: unknown, f: () => void): void }).on(ev, this.emit);
    lk.on(RoomEvent.Disconnected, this.emit);
    // Remote audio has to be attached to an element to be heard; video is attached by the tiles.
    lk.on(RoomEvent.TrackSubscribed, track => { if (track.kind === "audio") document.body.appendChild(track.attach()); });
    lk.on(RoomEvent.TrackUnsubscribed, track => { if (track.kind === "audio") track.detach().forEach(el => el.remove()); });
    lk.on(RoomEvent.DataReceived, (bytes, part, _kind, topic) => {
      if (!part || !topic) return;
      try {
        const payload = JSON.parse(new TextDecoder().decode(bytes));
        this.dataSubs.forEach(f => f({ identity: part.identity, name: part.name || part.identity }, topic, payload));
      } catch { /* ignore malformed */ }
    });
    await lk.connect(url, token);
    await lk.startAudio().catch(() => {});
    this.lk = lk;
    this.room = room;
    // Mic and camera fail independently: someone without a camera still joins.
    await lk.localParticipant.setMicrophoneEnabled(true).catch(() => {});
    await lk.localParticipant.setCameraEnabled(true).catch(() => {});
    this.emit();
  }

  async disconnect() {
    const lk = this.lk;
    this.lk = null; this.room = null;
    if (lk) await lk.disconnect();
    this.emit();
  }

  private all(): Participant[] { return this.lk ? [this.lk.localParticipant, ...this.lk.remoteParticipants.values()] : []; }

  participants(): VideoParticipant[] {
    return this.all().map(p => {
      const pub = p.getTrackPublication("camera" as never);
      return { identity: p.identity, name: p.name || p.identity, local: p.isLocal, speaking: p.isSpeaking, cam: !!pub?.track && !pub.isMuted, mic: p.isMicrophoneEnabled };
    });
  }

  attach(identity: string, el: HTMLVideoElement) {
    const track = this.all().find(p => p.identity === identity)?.getTrackPublication("camera" as never)?.track;
    if (!track) return () => {};
    track.attach(el);
    return () => { track.detach(el); };
  }

  async setCam(on: boolean) { await this.lk?.localParticipant.setCameraEnabled(on); this.emit(); }
  async setMic(on: boolean) { await this.lk?.localParticipant.setMicrophoneEnabled(on); this.emit(); }
  sendData(topic: string, payload: unknown) {
    if (!this.lk) return;
    this.lk.localParticipant.publishData(new TextEncoder().encode(JSON.stringify(payload)), { reliable: true, topic }).catch(() => {});
  }
  onData(cb: (f: { identity: string; name: string }, t: string, p: unknown) => void) { this.dataSubs.add(cb); return () => { this.dataSubs.delete(cb); }; }
  subscribe(cb: () => void) { this.subs.add(cb); return () => { this.subs.delete(cb); }; }
}
