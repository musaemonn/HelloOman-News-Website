// Makes today's e-paper with the admin panel's own drawing code (src/lib/epaper.ts, mounted at /panel), without a browser.
// The page always carries today's date (Bangladesh). It is drawn again when the news changes, never over a page made by hand in the panel.
// Exit 0: /out/page.jpg and /out/meta.json are ready. Exit 3: nothing to do (reason is printed). /out/state.json: what was published last.
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import { decodeHTML } from 'entities';
import { transform } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const PANEL = process.env.PANEL || '/panel', OUT = process.env.OUT || '/out', API = process.env.API || 'http://127.0.0.1:8000/api', SITE = process.env.SITE || 'http://127.0.0.1:3000';
const NEED = 6, DAY = 864e5, OLDEST = (Number(process.env.OLDEST_DAYS) || 30) * DAY; // six stories with a photo, newest first, none older than the site shows
const skip = (why) => { console.log('skip: ' + why); process.exit(3); };

// --- the few browser things epaper.ts uses
const local = (u) => PANEL + '/public' + u;
globalThis.FontFace = class { constructor(name, src) { this.name = name; this.path = local(src.match(/url\((.*?)\)/)[1]); } async load() { if (!GlobalFonts.registerFromPath(this.path, this.name)) throw new Error('font ' + this.path); return this; } };
globalThis.document = { fonts: { add() {} }, createElement: () => ({ set innerHTML(v) { this.value = decodeHTML(v); } }) };
globalThis.Image = class {
  set src(u) {
    const from = u.startsWith('/epaper/') ? readFile(local(u)) : u.startsWith('data:') ? Promise.resolve(Buffer.from(u.slice(u.indexOf(',') + 1), 'base64'))
      : fetch(u.startsWith('/site-images/') ? SITE + u.slice(12) : u, { signal: AbortSignal.timeout(20000) }).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(Buffer.from);
    from.then(loadImage).then((im) => { this.real = im; this.width = im.width; this.height = im.height; this.onload(); }).catch((e) => { console.log('no image: ' + String(u).slice(0, 80) + ' ' + e.message); this.onerror(); });
  }
};
const { code } = await transform((await readFile(PANEL + '/src/lib/epaper.ts', 'utf8')).replaceAll(', sans-serif', ', EpSans'), { loader: 'ts', format: 'esm' });
const { drawPaper, dayLine, PAPER_SLOTS } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));

// --- choose the news
const get = async (p) => { const r = await fetch(API + p, { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error(p + ' ' + r.status); return (await r.json()).data; };
const now = process.env.NOW ? new Date(process.env.NOW) : new Date(), dhaka = new Date(now.getTime() + 6 * 36e5), date = dhaka.toISOString().slice(0, 10);
const state = JSON.parse(await readFile(OUT + '/state.json', 'utf8').catch(() => '{}'));
const today = process.env.TEST ? null : (await get('/epapers')).find((p) => p.date === date && p.image_url);
if (today && today.id !== state.pk) skip(date + ' was made by hand, left as it is');
const seen = new Set(), news = (await get('/posts?status=published&page=1&limit=40')).map((n) => ({ ...n, at: new Date(n.published_date || n.created_at).getTime() }))
  .filter((n) => n.title && n.at <= now.getTime() + 6e4 && !seen.has(n.title.trim()) && seen.add(n.title.trim())).sort((a, b) => b.at - a.at);
const lead = [];
for (const n of news) { if (now - n.at > OLDEST) break; if (lead.length === NEED) break; if (n.image) lead.push(n); }
if (lead.length < NEED) skip(`${lead.length} stories with a photo, ${NEED} needed`);
const list = [...lead, ...news.filter((n) => !lead.includes(n) && now - n.at < 3 * DAY)].slice(0, PAPER_SLOTS);
const sig = createHash('sha256').update(JSON.stringify([date, code, process.env.HIJRI_SHIFT || 0, list.map((n) => [n.id, n.title, n.content, n.image])])).digest('hex');
if (today && state.sig === sig) skip(date + ' is up to date');

// --- draw
const canvas = createCanvas(1600, 2100), ctx = canvas.getContext('2d'), draw = ctx.drawImage.bind(ctx);
ctx.drawImage = (im, ...a) => draw(im.real || im, ...a);
canvas.getContext = () => ctx;
const day = new Date(dhaka.getUTCFullYear(), dhaka.getUTCMonth(), dhaka.getUTCDate());
await drawPaper(canvas, list, day, Number(process.env.HIJRI_SHIFT) || 0);
await writeFile(OUT + '/page.jpg', await canvas.encode('jpeg', 90));
await writeFile(OUT + '/meta.json', JSON.stringify({ date, sig, pk: today ? today.id : 0, title: `হ্যালো প্রবাস ই-পেপার, ${dayLine(day)}` }));
console.log(`drawn ${date}: ${lead.length} photo stories, ${list.length} in all`);
