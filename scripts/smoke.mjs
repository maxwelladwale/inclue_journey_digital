// Smoke test: run `npm run build && npx vite preview --port 4173` in app/, then `node scripts/smoke.mjs`. Needs google-chrome. Walks every step in solo mode and reports page errors.
// drive headless chrome via CDP: start solo, step forward, capture errors + screenshot
import { spawn } from "node:child_process";
import fs from "node:fs";
const chrome = spawn("google-chrome", ["--headless=new","--no-sandbox","--disable-gpu","--remote-debugging-port=9333","--window-size=1300,1000","about:blank"],{stdio:"ignore"});
await new Promise(r=>setTimeout(r,2500));
const tabs = await (await fetch("http://localhost:9333/json")).json();
const ws = new WebSocket(tabs.find(t=>t.type==="page").webSocketDebuggerUrl);
await new Promise(r=>ws.onopen=r);
let id=0; const pend=new Map(); const errs=[];
ws.onmessage=e=>{const m=JSON.parse(e.data); if(m.id&&pend.has(m.id)){pend.get(m.id)(m.result);pend.delete(m.id)} if(m.method==="Runtime.exceptionThrown") errs.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text); if(m.method==="Runtime.consoleAPICalled"&&m.params.type==="error") errs.push("console: "+m.params.args.map(a=>a.value||a.description).join(" "));};
const send=(method,params={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method,params}))});
const ev=async ex=>(await send("Runtime.evaluate",{expression:ex,returnByValue:true,awaitPromise:true})).result?.value;
await send("Runtime.enable"); await send("Page.enable");
await send("Page.navigate",{url:"http://localhost:4173/"}); await new Promise(r=>setTimeout(r,2000));
const shot=async n=>{const r=await send("Page.captureScreenshot",{format:"png"});fs.writeFileSync(n,Buffer.from(r.data,"base64"))};
await ev(`document.querySelector('#m-solo').click()`); await new Promise(r=>setTimeout(r,800));
const steps=[];
for(let i=0;i<260;i++){
  const name=await ev(`document.querySelector('#stepname')?.textContent`);
  if(steps[steps.length-1]!==name) steps.push(name);
  if(name==="C.5 · Closure"||name==="End · Closure") { if(name.startsWith("End")) break; }
  await ev(`(()=>{
    const q=s=>document.querySelector(s);
    const clickAll=sel=>document.querySelectorAll(sel).forEach(b=>{if(!b.disabled)b.click()});
    const fa=[...document.querySelectorAll('#factions button')]; fa.forEach(b=>{ if(/Send code|Show the|Start the|Call|Turn the|Switch to Check|Next question|Unmute/.test(b.textContent)) b.click(); });
    const setv=(el,v)=>{ const P=el.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(P,'value').set.call(el,v); el.dispatchEvent(new Event('input',{bubbles:true})); };
    const fc=q('#fcode'); if(fc){setv(fc,'4821'); q('#fsend')&&q('#fsend').click();}
    if(q('#code')){ setv(q('#code'),'4821'); q('#codego')&&q('#codego').click(); q('#codego2')&&q('#codego2').click(); }
    ['#surveydone','#svy2done','#noshot','#ready41','#inrow','#agree','#commit','#respect','#qready','#reveal','#showcards','#swstart','#msg'].forEach(s=>{});
    clickAll('#surveydone,#svy2done,#noshot,#ready41,#inrow,#agree,#commit,#respect,#qready,#reveal,#showcards,#hand,#sw,#ifyes');
    const tx=q('#msg'); if(tx){setv(tx,'Great session'); q('#sendmsg')&&q('#sendmsg').click();}
    const c=[...document.querySelectorAll('[data-c]')].slice(0,3); c.forEach(b=>b.click());
    const sh=[...document.querySelectorAll('[data-show]')][0]; sh&&sh.click();
    document.querySelectorAll('[data-vote="up"],[data-thumb="up"]').forEach(b=>b.click());
    for(let k=0;k<70;k++){ const r=q('#swR'); if(r) r.click(); }
    const pk=document.querySelector('[data-pick]'); pk&&pk.click();
    const nx=q('#next'); if(nx&&!nx.disabled) nx.click();
  })()`);
  await new Promise(r=>setTimeout(r,350));
  for (const k of (process.env.SHOTS||"4.5").split(",")) if(name.startsWith(k)){ await new Promise(r=>setTimeout(r,+(process.env.SHOTDELAY||1200))); await shot("/tmp/s"+k+".png"); }
}
console.log(steps.length+" steps visited:", steps.join(", "));
console.log("errors:",errs.length, errs.slice(0,3));
chrome.kill(); process.exit(0);
