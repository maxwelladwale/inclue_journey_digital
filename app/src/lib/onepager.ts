import { saveBlob } from "./download";
import { allMsgs, COMPANY } from "../engine/logic";

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxW: number){ const words = text.split(/\s+/), lines = []; let line = ""; for (const w of words){ const t = line ? line + " " + w : w; if (ctx.measureText(t).width > maxW && line){ lines.push(line); line = w; } else line = t; } if (line) lines.push(line); return lines; }
export async function onePager(): Promise<string> {
  const msgs = allMsgs(); if (!msgs.length) return "";
  const W = 1240, H = 1754, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d")!;
  x.fillStyle = "#1D2252"; x.fillRect(0, 0, W, H); x.fillStyle = "#FFFFFF"; x.font = "800 54px 'Libre Franklin', sans-serif"; x.fillText("What our team said", 90, 150);
  x.font = "500 26px 'Libre Franklin', sans-serif"; x.fillStyle = "#A9AFDA"; x.fillText("iN-Clue Kick-off · " + COMPANY + " · " + new Date().toLocaleDateString(), 90, 200);
  const cols = [["#F2D52A","#2d2600"],["#E2452F","#FFFFFF"],["#11905A","#FFFFFF"],["#3B4A9A","#FFFFFF"]]; let y = 270;
  msgs.forEach((m, i) => { const [bg, fg] = cols[i % 4]; x.font = "600 30px 'Libre Franklin', sans-serif"; const lines = wrapText(x, "“" + m.text + "”", W - 260); const h = 70 + lines.length * 42 + 40;
    if (y + h > H - 80) return; x.fillStyle = bg; x.beginPath(); x.roundRect(90, y, W - 180, h, 24); x.fill(); x.fillStyle = fg; lines.forEach((l, k) => x.fillText(l, 130, y + 70 + k * 42));
    x.font = "700 24px 'Libre Franklin', sans-serif"; x.fillText(m.name + " · " + m.company, 130, y + 70 + lines.length * 42 + 14); y += h + 28; });
  x.font = "800 34px 'Libre Franklin', sans-serif"; x.fillStyle = "#FFFFFF"; x.fillText("iN·Clue", 90, H - 80);
  const blob = await new Promise<Blob>(r => c.toBlob(b => r(b!), "image/png"));
  try { saveBlob("iN-Clue Kick-off messages.png", blob); return "Saved."; }
  catch { return "Download is not available in this view."; }
}

