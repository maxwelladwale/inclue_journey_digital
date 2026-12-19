// Multi-tab test (1 leader + 3 guests) of the host/guest sync using the mock video adapter. Run `npm run build && npx vite preview --port 4173` in app/, then `node scripts/live4.mjs`.
import { spawn } from "node:child_process";
const chrome = spawn("google-chrome", ["--headless=new","--no-sandbox","--disable-gpu","--remote-debugging-port=9334","--window-size=1300,1000","about:blank"],{stdio:"ignore"});
const sleep = ms => new Promise(r => setTimeout(r, ms));
await sleep(2500);
const mk = async url => {
  const t = await (await fetch("http://localhost:9334/json/new?" + url, { method: "PUT" })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = new Map(); const errs = [];
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result); pend.delete(m.id); } if (m.method === "Runtime.exceptionThrown") errs.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await send("Runtime.enable");
  return { errs, ev: async ex => Promise.race([send("Runtime.evaluate", { expression: ex, returnByValue: true, awaitPromise: true }).then(r => r.result?.value), new Promise(r => setTimeout(() => r("HUNG"), 4000))]) };
};
const U = "http://localhost:4173/?video=mock";
const tabs = [await mk(U), await mk(U), await mk(U), await mk(U)];
await sleep(1500);
const code = "t" + (Date.now() % 100000);
const names = ["Hanna", "Gus", "Ida", "Jon"];
for (let k = 0; k < 4; k++) {
  const t = tabs[k];
  await t.ev(`(()=>{const set=(sel,v)=>{const i=document.querySelector(sel);const s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;s.call(i,v);i.dispatchEvent(new Event('input',{bubbles:true}));};set('#nm','${names[k]}');set('#code','${code}');})()`);
  await sleep(200); await t.ev(`document.querySelector('${k ? "#m-guest" : "#m-host"}').click()`); await sleep(900);
}
await sleep(3000);
const host = tabs[0];
const room = t => t.ev(`window.__kv.adapter?.room`);
const info = t => t.ev(`(document.querySelector('#sub')?.textContent||'') + ' | ' + (document.querySelector('.screen .meta')?.textContent||'-') + ' | faces ' + document.querySelectorAll('.face video').length`);
for (const t of tabs) console.log(await info(t));
await host.ev(`document.querySelector('#journey [data-ch="${process.env.CH||3}"]').click()`); await sleep(800);
for (let i = 0; i < +(process.env.N||5); i++) {
  await sleep(1500);
  console.log((await host.ev(`document.querySelector('#stepname').textContent.slice(0,22)`)));
  for (let k = 0; k < 4; k++) console.log("  ", names[k], "|", await room(tabs[k]), "|", await tabs[k].ev(`(document.querySelector('.screen .meta')?.textContent||'-')`));
  await host.ev(`(()=>{const n=document.querySelector('#next'); if(n&&!n.disabled) n.click(); else document.querySelectorAll('#factions button').forEach(b=>b.click());})()`);
}
console.log("errors:", tabs.map(t => t.errs.length), tabs.flatMap(t => t.errs).slice(0, 3));
chrome.kill(); process.exit(0);
