/**
 * Draws the one-page Hello Probash e-paper (1600 x 2100 JPG) in the browser.
 * Every line is measured, so text never runs out of its box and columns stay straight.
 */
export interface PaperNews { id: number | string; title: string; content: string; image?: string | null }

const W = 1600, H = 2100, M = 48;
const RED = '#E30613', NAVY = '#0B1B5C', INK = '#111', GREY = '#1f2226', LINE = '#c9ced8';
/** Kalpurush, the face Bangla newspapers use. Latin addresses and numbers are set in a plain sans. */
const HEAD = 'EpNews', BODY = 'EpNews', SANS = 'EpSans';
const SITE = 'www.helloprobash.com', PHONE = '+968 94578538', ADS = 'ads@helloprobash.com';
/** How many stories the page holds: 1 lead, 3 on the right, 2 below, 4 titles. */
export const PAPER_SLOTS = 10;

let fonts: Promise<void> | null = null;
function loadFonts() {
  return (fonts ??= (async () => {
    const all = [new FontFace(HEAD, 'url(/epaper/kalpurush.ttf)'), new FontFace(SANS, 'url(/epaper/hind-siliguri-latin-700-normal.woff2)', { weight: '700' })];
    await Promise.all(all.map(async (f) => { await f.load(); document.fonts.add(f); }));
  })().catch((e) => { fonts = null; throw e; }));
}

function loadImage(src?: string | null): Promise<HTMLImageElement | null> {
  return new Promise((done) => {
    if (!src) return done(null);
    const im = new Image();
    im.onload = () => done(im); im.onerror = () => done(null);
    im.src = src.startsWith('/') && !src.startsWith('/epaper/') ? '/site-images' + src : src;
  });
}

const clean = (t: string) => {
  const d = document.createElement('textarea');
  for (let i = 0; i < 2; i++) { d.innerHTML = t.replace(/<[^>]*>/g, ' '); t = d.value; } // old posts are encoded twice
  return t.replace(/\uFFFD/g, '').replace(/।(?=\S)/g, '। ').replace(/\s+/g, ' ').trim();
};
const bn = (n: number | string) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[+d]);

/** Bangladesh's own calendar: Poila Boishakh is always 14 April. */
export function banglaDate(d: Date) {
  const y = d.getFullYear(), start = new Date(y, 3, 14), before = d < start, from = before ? new Date(y - 1, 3, 14) : start;
  const g = from.getFullYear() + 1, leap = (g % 4 === 0 && g % 100 !== 0) || g % 400 === 0;
  const names = ['বৈশাখ', 'জ্যৈষ্ঠ', 'আষাঢ়', 'শ্রাবণ', 'ভাদ্র', 'আশ্বিন', 'কার্তিক', 'অগ্রহায়ণ', 'পৌষ', 'মাঘ', 'ফাল্গুন', 'চৈত্র'];
  let n = Math.round((Date.UTC(y, d.getMonth(), d.getDate()) - Date.UTC(from.getFullYear(), 3, 14)) / 864e5), m = 0;
  for (const len of [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, leap ? 30 : 29, 30]) { if (n < len) break; n -= len; m++; }
  return `${bn(n + 1)} ${names[m]} ${bn(from.getFullYear() - 593)}`;
}
/** Bangladesh usually runs one day behind the Saudi calendar. The admin can shift it a day after a moon sighting. */
export function hijriDate(d: Date, shift = 0) {
  const names = ['মহররম', 'সফর', 'রবিউল আউয়াল', 'রবিউস সানি', 'জমাদিউল আউয়াল', 'জমাদিউস সানি', 'রজব', 'শাবান', 'রমজান', 'শাওয়াল', 'জিলকদ', 'জিলহজ'];
  const at = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate() - 1 + shift));
  const part = Object.fromEntries(new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' }).formatToParts(at).map((x) => [x.type, x.value]));
  return `${bn(part.day)} ${names[+part.month - 1]} ${bn(part.year)}`;
}
export const dayLine = (d: Date) => {
  const days = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
  const months = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
  return `${days[d.getDay()]}, ${bn(d.getDate())} ${months[d.getMonth()]} ${bn(d.getFullYear())}`;
};

export async function drawPaper(canvas: HTMLCanvasElement, news: PaperNews[], date: Date, hijriShift = 0) {
  await loadFonts();
  const [logo, banner, ...photos] = await Promise.all([loadImage('/epaper/logo.png'), loadImage('/epaper/ad-banner.png'), ...news.slice(0, 6).map((n) => loadImage(n.image))]);
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.textBaseline = 'alphabetic';

  // Kalpurush has one weight; bold is the same letter with a thin outline, as newspapers print it.
  let bold = 0;
  const font = (size: number, weight = 400, family = BODY) => { c.font = `${family === SANS ? 700 : 400} ${size}px ${family}, sans-serif`; bold = weight >= 700 && family !== SANS ? size * (weight >= 800 ? 0.045 : 0.03) : family === SANS ? 0 : size * 0.009; };
  const wrap = (text: string, width: number) => {
    const out: string[] = []; let line = '';
    for (const w of text.split(' ')) { const t = line ? line + ' ' + w : w; if (line && c.measureText(t).width > width) { out.push(line); line = w; } else line = t; }
    if (line) out.push(line);
    return out;
  };
  let dry = false; // measure without drawing
  const text = (t: string, x: number, y: number, color = INK, align: CanvasTextAlign = 'left') => {
    if (dry) return; c.fillStyle = color; c.textAlign = align; c.fillText(t, x, y);
    if (bold) { c.strokeStyle = color; c.lineWidth = bold; c.lineJoin = 'round'; c.strokeText(t, x, y); }
  };
  /** Straight right edge, like a newspaper column. */
  const justified = (t: string, x: number, y: number, w: number, size: number) => {
    const words = t.split(' '), gap = (w - words.reduce((n, k) => n + c.measureText(k).width, 0)) / Math.max(1, words.length - 1);
    if (words.length < 3 || gap > size * 1.4) return text(t, x, y, GREY);
    for (const k of words) { text(k, x, y, GREY); x += c.measureText(k).width + gap; }
  };
  /** Biggest size at which the headline fits its box; the last resort trims at a word. */
  const headline = (t: string, x: number, y: number, w: number, maxLines: number, big: number, small: number, colors = [INK], lead = 1.2) => {
    let size = big, lines: string[] = [];
    for (; size >= small; size -= 2) { font(size, 800, HEAD); lines = wrap(t, w); if (lines.length <= maxLines && lines.every((l) => c.measureText(l).width <= w)) break; }
    if (size < small) { size = small; font(size, 800, HEAD); lines = trim(wrap(t, w), maxLines, w); }
    lines.forEach((l, i) => text(l, x, y + size * 0.86 + i * size * lead, colors[Math.min(i, colors.length - 1)]));
    return y + lines.length * size * lead;
  };
  const trim = (lines: string[], max: number, w: number) => {
    if (lines.length <= max) return lines;
    const keep = lines.slice(0, max); let last = keep[max - 1];
    if (!/[।?!]$/.test(last)) { while (last.includes(' ') && c.measureText(last + ' …').width > w) last = last.slice(0, last.lastIndexOf(' ')); keep[max - 1] = last.replace(/[,;:\-–]$/, '') + ' …'; }
    return keep;
  };
  /** The lines of a story that fit in `max`. Ends on a full sentence when one ends near the bottom. */
  const fit = (t: string, w: number, max: number) => {
    const all = wrap(clean(t), w);
    if (all.length > max) for (let i = max - 1; i >= Math.max(1, max - 2); i--) { const at = all[i].lastIndexOf('।'); if (at > 0) return [...all.slice(0, i), all[i].slice(0, at + 1)]; }
    return trim(all, max, w);
  };
  const column = (lines: string[], x: number, y: number, w: number, size: number, lead: number, ends = true) =>
    lines.forEach((l, i) => { const at = y + size + i * size * lead; if (ends && i === lines.length - 1) text(l, x, at, GREY); else justified(l, x, at, w, size); });
  const more = (x: number, y: number, size = 21) => { font(size, 700); text('» বিস্তারিত সাইটে পড়ুন', x, y, RED); };
  const photo = (im: HTMLImageElement | null, x: number, y: number, w: number, h: number) => {
    if (!im) { c.fillStyle = '#eef1f7'; c.fillRect(x, y, w, h); if (logo) { const lw = w * 0.5, lh = lw * logo.height / logo.width; c.globalAlpha = 0.35; c.drawImage(logo, x + (w - lw) / 2, y + (h - lh) / 2, lw, lh); c.globalAlpha = 1; } return; }
    const k = Math.max(w / im.width, h / im.height), sw = w / k, sh = h / k;
    c.imageSmoothingQuality = 'high'; c.drawImage(im, im.width - sw, 0, sw, sh, x, y, w, h); // our logo sits in the top right corner: crop only from the bottom and the left
  };
  const rule = (x1: number, y1: number, x2: number, y2: number, color = LINE, width = 2) => { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
  const title = (i: number) => clean(news[i]?.title || '');

  // ---- Masthead: mark on top, name below it, everything on the centre line
  const nw = 740, nh = nw * 112 / 663, nx = (W - nw) / 2;
  if (logo) { c.imageSmoothingQuality = 'high'; c.drawImage(logo, 0, 0, 246, 240, (W - 139) / 2, 16, 139, 136); c.drawImage(logo, 278, 72, 663, 112, nx, 162, nw, nh); }
  font(44, 700); text('দৈনিক ই-পেপার', W / 2, 330, RED, 'center');
  const bw = 350, by0 = 92, bh0 = 178;
  c.fillStyle = RED; c.fillRect(M, by0, 6, bh0); c.fillRect(M + bw - 6, by0, 6, bh0);
  font(33); ['প্রবাসীদের খবর,', 'সেবা ও সমাধানের', 'বিশ্বাসযোগ্য ডিজিটাল', 'সংবাদমাধ্যম'].forEach((t, i) => text(t, M + bw / 2, by0 + 37 + i * 42, INK, 'center'));
  const ax = W - M - bw; c.strokeStyle = RED; c.lineWidth = 3; c.setLineDash([10, 7]); c.strokeRect(ax, by0, bw, bh0); c.setLineDash([]);
  font(37, 700); text('বিজ্ঞাপনের জন্য', ax + bw / 2, by0 + 50, NAVY, 'center'); text('যোগাযোগ করুন', ax + bw / 2, by0 + 95, NAVY, 'center');
  font(36, 700, SANS); text(PHONE, ax + bw / 2, by0 + 150, RED, 'center');

  // ---- Date line
  const dy = 348; rule(M, dy, W - M, dy, LINE); rule(M, dy + 62, W - M, dy + 62, NAVY, 4);
  font(31, 700); text(dayLine(date), M, dy + 42, INK); font(31); text(`${banglaDate(date)} বঙ্গাব্দ  |  ${hijriDate(date, hijriShift)} হিজরি`, W / 2 + 10, dy + 41, INK, 'center');
  c.fillStyle = RED; c.beginPath(); c.moveTo(W - M - 366, dy + 6); c.lineTo(W - M, dy + 6); c.lineTo(W - M, dy + 56); c.lineTo(W - M - 390, dy + 56); c.closePath(); c.fill();
  font(29, 700, SANS); text(SITE, W - M - 188, dy + 41, '#fff', 'center');

  // ---- Columns
  const rest = news.slice(6, 10), bh = rest.length ? 128 : 0; // no more news: no strip, the stories take its place
  const top = 440, foot = 1918 - bh, col = 1128, right = col + 26, rw = W - M - right, lw = col - 26 - M;
  rule(col, top, col, foot - 20);
  let y = headline(title(0), M, top, lw, 2, 108, 56, [RED, NAVY], 1.12) + 14;
  const split = foot - 448, cw2 = (lw - 40) / 2, size0 = 30, lead0 = 1.36;
  font(size0); const room = Math.max(3, Math.floor(240 / (size0 * lead0))), body0 = fit(news[0]?.content || '', cw2, room * 2), rows = Math.ceil(body0.length / 2);
  const textTop = split - 58 - rows * size0 * lead0;
  photo(photos[0], M, y, lw, textTop - 14 - y);
  font(size0); column(body0.slice(0, rows), M, textTop, cw2, size0, lead0, body0.length <= rows); column(body0.slice(rows), M + cw2 + 40, textTop, cw2, size0, lead0);
  if (body0.length > rows) rule(M + cw2 + 20, textTop + 6, M + cw2 + 20, split - 58, LINE, 1.5);
  more(M, split - 22, 26);
  rule(M, split, col - 26, split);

  /** Photo, headline, text. Short stories get a taller photo, so no box is left empty. */
  const cell = (n: number, x: number, y: number, w: number, bottom: number, minPhoto: number, lines: number, big: number, small: number, size: number) => {
    if (!news[n]) return;
    dry = true; const e = headline(title(n), x, 0, w, lines, big, small); dry = false;
    const lead = 1.36, space = bottom - 44 - (y + minPhoto + 14 + e + 6);
    font(size); const body = fit(news[n].content, w, Math.max(1, Math.floor(space / (size * lead))));
    const h = Math.round(Math.min(w * 0.75, minPhoto + Math.max(0, space - body.length * size * lead)));
    photo(photos[n], x, y, w, h);
    const at = headline(title(n), x, y + h + 14, w, lines, big, small) + 6;
    font(size); column(body, x, at, w, size, lead); more(x, bottom - 10, 23);
  };

  // two stories below the lead, three on the right
  const half = (lw - 44) / 2; rule(M + half + 22, split + 24, M + half + 22, foot - 20);
  cell(1, M, split + 24, half, foot - 20, 156, 2, 46, 32, 25);
  cell(2, M + half + 44, split + 24, half, foot - 20, 156, 2, 46, 32, 25);
  const rh = (foot - top) / 3;
  [3, 4, 5].forEach((n, i) => { const t = top + i * rh; if (i && news[n]) rule(right, t - 14, W - M, t - 14); cell(n, right, t + 2, rw, t + rh - 24, 142, 3, 40, 31, 24); });

  // ---- More news
  const by = foot;
  if (rest.length) {
    c.fillStyle = '#f1f3f8'; c.fillRect(M, by, W - 2 * M, bh);
    c.fillStyle = RED; c.beginPath(); c.moveTo(M, by); c.lineTo(M + 196, by); c.lineTo(M + 226, by + bh / 2); c.lineTo(M + 196, by + bh); c.lineTo(M, by + bh); c.closePath(); c.fill();
    font(43, 800, HEAD); text('আজকের', M + 100, by + 56, '#fff', 'center'); text('আরও খবর', M + 100, by + 98, '#fff', 'center');
    const cw = (W - 2 * M - 244) / Math.max(rest.length, 1);
    rest.forEach((n, i) => {
      const x = M + 248 + i * cw; font(27, 700); const lines = trim(wrap(clean(n.title), cw - 46), 3, cw - 46), y0 = by + bh / 2 - (lines.length - 1) * 17 + 8;
      c.fillStyle = RED; c.fillRect(x, y0 - 17, 12, 12); lines.forEach((l, k) => text(l, x + 22, y0 + k * 34, INK));
      if (i) rule(x - 14, by + 20, x - 14, by + bh - 20);
    });
  }

  // ---- Bottom: "advertise here" banner. Its art is stretched only in the plain middle.
  font(33, 700); const say = 'সব খবর বিস্তারিত পড়ুন', sw = c.measureText(say).width; font(31, 700, SANS); const tw = c.measureText(SITE).width, sx = (W - sw - tw - 16) / 2, sy = by + bh + 41;
  font(33, 700); text(say, sx, sy, NAVY); font(31, 700, SANS); text(SITE, sx + sw + 16, sy, RED);
  const h = 124, top2 = H - h;
  c.fillStyle = '#0a2c7a'; c.fillRect(0, top2, W, h);
  if (banner) {
    const k = h / banner.height, l = 150, r = 800;
    c.drawImage(banner, 0, 0, l, banner.height, 0, top2, l * k, h);
    c.drawImage(banner, r, 0, banner.width - r, banner.height, W - (banner.width - r) * k, top2, (banner.width - r) * k, h);
    c.drawImage(banner, l, 0, r - l, banner.height, l * k - 1, top2, W - (banner.width - r) * k - l * k + 2, h);
  }
  font(38, 700); text('আপনার প্রতিষ্ঠানের', 330, top2 + 38, '#fff', 'center'); font(66, 800); text('বিজ্ঞাপন দিন', 330, top2 + 108, '#ffe21a', 'center');
  rule(560, top2 + 20, 560, H - 20, '#fff', 3);
  font(34, 700); text('হ্যালো প্রবাস ই-পেপারে বিজ্ঞাপনের জন্য যোগাযোগ করুন', 930, top2 + 48, '#fff', 'center');
  c.fillStyle = '#fff'; c.beginPath(); c.roundRect(600, top2 + 64, 660, 46, 10); c.fill();
  font(28, 700, SANS); text(PHONE, 618, top2 + 97, INK); text(ADS, 1242, top2 + 97, INK, 'right');
}
