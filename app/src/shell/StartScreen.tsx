import { useState } from "react";
import { G } from "../engine/state";
import { startSession } from "../engine/session";
import { startVideo, video, roomFor } from "../video";
import { startSync } from "../engine/sync";
import { useStore } from "../engine/store";

export default function StartScreen() {
  const [name, setName] = useState<string>(G.ME.name);
  const [size, setSize] = useState(8);
  const [cam, setCam] = useState(false);
  const [facMe, setFacMe] = useState(false);
  useStore();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const begin = async (mode: "solo" | "host" | "guest") => {
    setBusy(true);
    if (mode === "solo" && !cam) { startSession("solo", name, size); return; }
    await startVideo(roomFor("main", code), name.trim() || G.ME.name, code);
    setBusy(false);
    if (mode !== "solo" && !video.adapter) return; // live test needs video; the error shows below
    startSession(mode, name, size, facMe);
    if (mode !== "solo") startSync();
  };
  return (
    <section className="start">
      <div>
        <h2>How do you want to try it?</h2>
        <p className="note">Faces are placeholders unless you turn on the camera below.</p>
      </div>
      <div className="field">
        <label htmlFor="nm">Your first name</label>
        <input id="nm" value={name} maxLength={30} autoComplete="given-name" onChange={e => setName(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="code">Session code (optional, same for everyone who should meet)</label>
        <input id="code" value={code} maxLength={16} autoComplete="off" onChange={e => setCode(e.target.value)} />
      </div>
      <div className="opts">
        <div className="opt">
          <h3>Try it alone</h3>
          <div className="setting">
            <label htmlFor="gsz">Group size</label>
            <select id="gsz" value={size} onChange={e => setSize(+e.target.value)}>
              <option value="8">8 participants</option>
              <option value="12">12 participants</option>
            </select>
          </div>
          <p>You see the facilitator console and a participant screen side by side, and you take part as a participant. Seven simulated colleagues join you.</p>
          <label className="setting"><input type="checkbox" id="usecam" checked={cam} onChange={e => setCam(e.target.checked)} /> Use my camera and microphone. Other people who open this page and do the same take the place of simulated colleagues.</label>
          {cam && <label className="setting"><input type="checkbox" id="facme" checked={facMe} onChange={e => setFacMe(e.target.checked)} /> I present as the facilitator: my video fills the facilitator tile, not my participant tile.</label>}
          <button className="pbtn" type="button" id="m-solo" disabled={busy} onClick={() => begin("solo")}>Start alone</button>
        </div>
        <div className="opt">
          <h3>Live test · I lead</h3>
          <p>You lead the session and take part. A second real person joins; you are duo partners in chapters 3 and 5.</p>
          <button className="pbtn" type="button" id="m-host" disabled={busy} onClick={() => begin("host")}>Start as leader</button>
        </div>
        <div className="opt">
          <h3>Live test · I join</h3>
          <p>You follow the leader's session as a participant.</p>
          <button className="pbtn" type="button" id="m-guest" disabled={busy} onClick={() => begin("guest")}>Join as guest</button>
        </div>
      </div>
      <p className="note">The live test uses your camera and microphone. The leader moves the session forward and both of you are duo partners in chapters 3 and 5.</p>
      {video.error && <p className="note" role="alert">{video.error}</p>}
    </section>
  );
}
