// Two-tab test of the host/guest sync using the mock video adapter. Run `npm run build && npx vite preview --port 4173` in app/, then `node scripts/live.mjs`.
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
  return { errs, ev: async ex => (await send("Runtime.evaluate", { expression: ex, returnByValue: true, awaitPromise: true })).result?.value };
};
const U = "http://localhost:4173/?video=mockcam";
const host = await mk(U); const guest = await mk(U);
await sleep(1500);
const setName = (t, n) => t.ev(`(()=>{const i=document.querySelector('#nm');const s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;s.call(i,'${n}');i.dispatchEvent(new Event('input',{bubbles:true}));})()`);
const setCode = t => t.ev(`(()=>{const i=document.querySelector('#code');const s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;s.call(i,'t${Date.now()%100000}');i.dispatchEvent(new Event('input',{bubbles:true}));})()`);
const code = "t" + (Date.now() % 100000);
for (const [t, n, b] of [[host, "Hanna", "#m-host"], [guest, "Gus", "#m-guest"]]) {
  await t.ev(`(()=>{const i=document.querySelector('#nm');const s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;s.call(i,'${n}');i.dispatchEvent(new Event('input',{bubbles:true}));const c=document.querySelector('#code');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(c,'${code}');c.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  await sleep(200); await t.ev(`document.querySelector('${b}').click()`); await sleep(800);
}
await sleep(2500);
const sub = t => t.ev(`document.querySelector('#sub')?.textContent`);
const step = t => t.ev(`(document.querySelector('#stepname')?.textContent || "-") + " / " + (document.querySelector('.screen .where')?.textContent||"-") + " / " + (document.querySelector('.screen .body')?.textContent||"").slice(0,40)`);
console.log("host sub:", await sub(host)); console.log("guest sub:", await sub(guest));
console.log("guest peer name on faces:", await guest.ev(`[...document.querySelectorAll('.face .nm')].map(e=>e.textContent).join(' | ')`));
console.log("host step:", await step(host), "| guest step:", await step(guest));
await host.ev(`document.querySelector('#next').click()`); await sleep(1500);
console.log("after host next → host:", await step(host), "| guest:", await step(guest));
const room = t => t.ev(`window.__kv.adapter?.room`);
const counts = t => t.ev(`[document.querySelectorAll('.face video').length, document.querySelectorAll('.vtile video').length, [...document.querySelectorAll('.face video')].filter(v=>!v.paused&&v.readyState>1).length].join('/')`);
await host.ev(`document.querySelector('#journey [data-ch="${process.env.CH||1}"]').click()`); await sleep(800);
for (let i = 0; i < +(process.env.N||14); i++) {
  await sleep(1300);
  console.log((await host.ev(`document.querySelector('#stepname').textContent.slice(0,28)`)), "| room", await room(host), await room(guest), "| face/strip/playing host:", await counts(host), "guest:", await counts(guest));
  await host.ev(`(()=>{const n=document.querySelector('#next'); if(n&&!n.disabled) n.click(); else document.querySelectorAll('#factions button').forEach(b=>b.click());})()`);
}
console.log("errors host/guest:", host.errs.length, guest.errs.length, host.errs.concat(guest.errs).slice(0, 3));
chrome.kill(); process.exit(0);
