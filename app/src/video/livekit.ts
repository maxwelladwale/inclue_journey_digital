import type { Room as LKRoom, Participant } from "livekit-client";
import type { VideoAdapter, VideoParticipant } from "./types";

const API = "/api/token";
type DataCb = (f: { identity: string; name: string }, t: string, p: unknown) => void;

/**
 * Two connections at most. The main room is always connected: it carries control messages (step state) and, outside a breakout, camera and microphone.
 * A breakout is a second, media-only room (a duo). While in it, camera and microphone move there and the main room is silent, but control keeps flowing.
 */
export class LiveKitAdapter implements VideoAdapter {
  mainRoom: string | null = null;
  private lk: LKRoom | null = null;
  private bo: LKRoom | null = null;
  private boName: string | null = null;
  private subs = new Set<() => void>();
  private identity = "u" + Math.random().toString(36).slice(2, 8);
  private name = "";
  private dataSubs = new Set<DataCb>();
  private mainAudio = new Set<HTMLMediaElement>();
  private wantCam = true;
  private wantMic = true;
  private emit = () => this.subs.forEach(f => f());

  get room() { return this.boName ?? this.mainRoom; }

  private async open(room: string, isMain: boolean): Promise<LKRoom> {
    const res = await fetch(`${API}?room=${encodeURIComponent(room)}&identity=${this.identity}&name=${encodeURIComponent(this.name)}`);
    if (!res.ok) throw new Error(res.status === 503 ? "Video is not configured on this server." : `Token request failed (${res.status}).`);
    const { token, url } = await res.json();
    const { Room, RoomEvent } = await import("livekit-client");
    const lk = new Room({ adaptiveStream: true, dynacast: true });
    for (const ev of [RoomEvent.ParticipantConnected, RoomEvent.ParticipantDisconnected, RoomEvent.TrackSubscribed, RoomEvent.TrackUnsubscribed, RoomEvent.TrackMuted, RoomEvent.TrackUnmuted, RoomEvent.LocalTrackPublished, RoomEvent.LocalTrackUnpublished, RoomEvent.ActiveSpeakersChanged, RoomEvent.ParticipantNameChanged])
      (lk as { on(e: unknown, f: () => void): void }).on(ev, this.emit);
    lk.on(RoomEvent.Disconnected, this.emit);
    // Remote audio has to be attached to an element to be heard; video is attached by the tiles.
    lk.on(RoomEvent.TrackSubscribed, track => {
      if (track.kind !== "audio") return;
      const el = track.attach();
      if (isMain) { this.mainAudio.add(el); el.muted = !!this.bo; }
      document.body.appendChild(el);
    });
    lk.on(RoomEvent.TrackUnsubscribed, track => { if (track.kind === "audio") track.detach().forEach(el => { this.mainAudio.delete(el); el.remove(); }); });
    if (isMain) {
      lk.on(RoomEvent.DataReceived, (bytes, part, _kind, topic) => {
        if (!part || !topic) return;
        try {
          const payload = JSON.parse(new TextDecoder().decode(bytes));
          this.dataSubs.forEach(f => f({ identity: part.identity, name: part.name || part.identity }, topic, payload));
        } catch { /* ignore malformed */ }
      });
    }
    await lk.connect(url, token);
    await lk.startAudio().catch(() => {});
    return lk;
  }

  async connect(room: string, displayName: string) {
    await this.disconnect();
    this.name = displayName;
    const lk = await this.open(room, true);
    this.lk = lk;
    this.mainRoom = room;
    // Mic and camera fail independently: someone without a camera still joins.
    await lk.localParticipant.setMicrophoneEnabled(true).catch(() => { this.wantMic = false; });
    await lk.localParticipant.setCameraEnabled(true).catch(() => { this.wantCam = false; });
    this.emit();
  }

  async setBreakout(room: string | null) {
    if (!this.lk || room === this.boName) return;
    const old = this.bo;
    this.bo = null; this.boName = null;
    if (old) await old.disconnect();
    if (room) {
      const bo = await this.open(room, false);
      this.bo = bo; this.boName = room;
      this.mainAudio.forEach(el => { el.muted = true; });
      await this.lk.localParticipant.setCameraEnabled(false).catch(() => {});
      await this.lk.localParticipant.setMicrophoneEnabled(false).catch(() => {});
      await bo.localParticipant.setMicrophoneEnabled(this.wantMic).catch(() => {});
      await bo.localParticipant.setCameraEnabled(this.wantCam).catch(() => {});
    } else {
      this.mainAudio.forEach(el => { el.muted = false; });
      await this.lk.localParticipant.setMicrophoneEnabled(this.wantMic).catch(() => {});
      await this.lk.localParticipant.setCameraEnabled(this.wantCam).catch(() => {});
    }
    this.emit();
  }

  async disconnect() {
    const lk = this.lk, bo = this.bo;
    this.lk = null; this.bo = null; this.mainRoom = null; this.boName = null;
    this.mainAudio.clear();
    if (bo) await bo.disconnect();
    if (lk) await lk.disconnect();
    this.emit();
  }

  private active(): LKRoom | null { return this.bo ?? this.lk; }
  private all(): Participant[] { const r = this.active(); return r ? [r.localParticipant, ...r.remoteParticipants.values()] : []; }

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

  async setCam(on: boolean) { this.wantCam = on; await this.active()?.localParticipant.setCameraEnabled(on); this.emit(); }
  async setMic(on: boolean) { this.wantMic = on; await this.active()?.localParticipant.setMicrophoneEnabled(on); this.emit(); }
  sendData(topic: string, payload: unknown) {
    this.lk?.localParticipant.publishData(new TextEncoder().encode(JSON.stringify(payload)), { reliable: true, topic }).catch(() => {});
  }
  onData(cb: DataCb) { this.dataSubs.add(cb); return () => { this.dataSubs.delete(cb); }; }
  subscribe(cb: () => void) { this.subs.add(cb); return () => { this.subs.delete(cb); }; }
}
