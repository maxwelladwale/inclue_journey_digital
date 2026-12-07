// Usage: node scripts/extract.mjs <prototype.html>
// Extracts DATA (json), IMG (webp files) and GIFTPDF (pdf) from the prototype into app/src.
import fs from "node:fs";
import path from "node:path";

const src = process.argv[2];
if (!src) { console.error("usage: node scripts/extract.mjs <prototype.html>"); process.exit(1); }
const html = fs.readFileSync(src, "utf8");

// Find `const NAME = <value>;` and return the raw value text (balanced braces, string-aware).
function grab(name) {
  const m = new RegExp(`const\\s+${name}\\s*=\\s*`).exec(html);
  if (!m) throw new Error(`const ${name} not found`);
  let i = m.index + m[0].length;
  const open = html[i];
  if (open === '"' || open === "'") {
    const q = open; let j = i + 1;
    while (html[j] !== q) { if (html[j] === "\\") j++; j++; }
    return html.slice(i, j + 1);
  }
  const close = open === "{" ? "}" : "]";
  let depth = 0, inStr = null;
  for (let j = i; j < html.length; j++) {
    const c = html[j];
    if (inStr) { if (c === "\\") j++; else if (c === inStr) inStr = null; continue; }
    if (c === '"' || c === "'" || c === "`") inStr = c;
    else if (c === open) depth++;
    else if (c === close && --depth === 0) return html.slice(i, j + 1);
  }
  throw new Error(`unbalanced ${name}`);
}
const evalLit = (txt) => new Function(`return (${txt})`)();

const app = path.resolve("app/src");
const cards = path.join(app, "assets/cards");
fs.mkdirSync(cards, { recursive: true });
fs.mkdirSync(path.join(app, "content"), { recursive: true });

const DATA = evalLit(grab("DATA"));
fs.writeFileSync(path.join(app, "content/data.json"), JSON.stringify(DATA, null, 2));
console.log("DATA keys:", Object.keys(DATA).join(", "));

const IMG = evalLit(grab("IMG"));
let n = 0;
for (const [key, uri] of Object.entries(IMG)) {
  const m = /^data:image\/(\w+);base64,(.*)$/s.exec(uri);
  if (!m) { console.warn("skip", key); continue; }
  fs.writeFileSync(path.join(cards, `${key}.${m[1]}`), Buffer.from(m[2], "base64"));
  n++;
}
console.log(`IMG: wrote ${n} files`);

const pdf = evalLit(grab("GIFTPDF"));
fs.writeFileSync(path.join(app, "assets/gift-card.pdf"), Buffer.from(pdf.replace(/^data:.*?base64,/, ""), "base64"));
console.log("GIFTPDF written");
