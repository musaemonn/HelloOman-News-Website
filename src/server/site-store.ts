import "server-only";
import { createHash } from "crypto";
import { START, type Ad, type Kind, type MenuItem, type Part } from "@/lib/site";

/**
 * What the owner set in the admin panel, kept in memory and read again every 30 seconds (src/instrumentation.ts).
 * Pages only read the memory, so visitors never wait. No answer, or nothing saved yet: the built-in page (START).
 */
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://46.225.103.236:8000/api";
const EVERY_MS = 30_000;
interface File { type: string; body: Buffer }
interface State { parts: Part[]; files: Map<string, File>; seen: string; started: Promise<void> | null }
const g = globalThis as unknown as { __siteStore?: State };
const S: State = (g.__siteStore ??= { parts: START, files: new Map(), seen: "", started: null });

const KINDS: Kind[] = ["header", "ticker", "slider", "ad", "latest", "news", "google", "video", "footer"];
const str = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const num = (v: unknown, min: number, max: number, or: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : or);
const color = (v: unknown, or: string) => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : or);
const link = (v: unknown) => (/^(https:\/\/|tel:|mailto:)\S+$/.test(str(v, 1000)) ? str(v, 1000) : "");

/** An uploaded logo becomes a normal file address; the text itself never goes into a page. */
function picture(v: unknown, files: Map<string, File>): string {
  if (typeof v !== "string" || !v) return "";
  if (/^\/(ads|images)\/[\w.-]+$/.test(v)) return v;
  const m = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(v);
  if (!m) return "";
  const name = `${createHash("sha1").update(v).digest("hex").slice(0, 16)}.${m[1]}`;
  files.set(name, { type: `image/${m[1]}`, body: Buffer.from(m[2], "base64") });
  return `/media/site/${name}`;
}
const menu = (v: unknown, or: MenuItem[]): MenuItem[] => {
  const list = Array.isArray(v) ? v.map((x) => ({ name: str(x?.name, 40), category: str(x?.category, 100) })).filter((x) => x.name) : [];
  return list.length ? list : or;
};

export function clean(raw: unknown): { parts: Part[]; files: Map<string, File> } {
  const files = new Map<string, File>(), used = new Set<string>(), parts: Part[] = [];
  for (const r of Array.isArray(raw) ? raw.slice(0, 80) : []) {
    const id = str(r?.id, 40), kind = r?.kind as Kind;
    if (!id || used.has(id) || !KINDS.includes(kind)) continue;
    const base = START.find((p) => p.id === id && p.kind === kind);
    const p: Part = { id, kind, name: str(r.name, 80) || base?.name || "", on: r.on !== false, edited: r.edited === true };
    if (kind === "slider" || kind === "ticker") {
      p.count = kind === "slider" ? 5 : 10; p.auto = r.auto !== false;
      p.picks = Array.isArray(r.picks) ? r.picks.filter((n: unknown) => Number.isInteger(n)).slice(0, 10) : [];
    }
    if (kind === "latest" || kind === "news") p.count = num(r.count, 1, 5, 5);
    if (kind === "video") p.count = num(r.count, 1, 10, 7);
    if (kind === "news") { p.category = str(r.category, 100); if (!p.category) continue; }
    if (kind === "ad") {
      const a = (r.ad || {}) as Partial<Ad>;
      p.ad = { logo: picture(a.logo, files), line1: str(a.line1, 120), line2: str(a.line2, 120), button: str(a.button, 30), link: link(a.link), bg: color(a.bg, "#ffffff"), ink: color(a.ink, "#0b1b5c"), btn: color(a.btn, "#0a7a3d"), btnInk: color(a.btnInk, "#ffffff") };
      if (!base) p.edited = true;
      if (p.edited && (!p.ad.link || !p.ad.line1)) p.on = false;
    }
    if (kind === "header") { p.text = { logo: picture(r.text?.logo, files) }; p.phone = menu(r.phone, base!.phone!); p.wide = menu(r.wide, base!.wide!); }
    if (kind === "footer") {
      p.text = {};
      for (const k of Object.keys(base!.text!)) p.text[k] = str(r.text?.[k] ?? base!.text![k], 600);
      p.text.logo = picture(r.text?.logo, files); p.text.whatsapp = p.text.whatsapp.replace(/\D/g, "");
      p.text.facebook = link(p.text.facebook); p.text.youtube = link(p.text.youtube);
    }
    used.add(id); parts.push(p);
  }
  if (parts.length < 3) return { parts: START, files: new Map() };
  for (const kind of ["header", "footer"] as const) if (!parts.some((p) => p.kind === kind)) parts.push(START.find((p) => p.kind === kind)!);
  return { parts, files };
}

async function refresh() {
  try {
    const r = await fetch(`${API_URL}/site`, { cache: "no-store", signal: AbortSignal.timeout(15_000) });
    if (!r.ok) throw new Error(`API ${r.status}`);
    const text = await r.text();
    if (text === S.seen) return;
    const next = clean(JSON.parse(text)?.data?.home);
    for (const [k, f] of S.files) if (!next.files.has(k) && next.files.size + S.files.size < 60) next.files.set(k, f); // pages opened a minute ago may still ask for the old logo
    S.parts = next.parts; S.files = next.files; S.seen = text;
  } catch (e) { console.error("Site settings:", String(e)); }
}

export function startSite(): Promise<void> {
  if (!S.started) { S.started = refresh(); setInterval(() => void refresh(), EVERY_MS).unref(); }
  return S.started;
}
export const siteParts = (): Part[] => S.parts;
export const siteFile = (name: string): File | undefined => S.files.get(name);

/** The little that the header, footer and ads need in the browser. */
export function siteChrome() {
  const header = S.parts.find((p) => p.kind === "header")!, footer = S.parts.find((p) => p.kind === "footer")!;
  return { logo: header.text!.logo, phone: header.phone!, wide: header.wide!, footer: footer.text!, google: S.parts.find((p) => p.kind === "google")?.on !== false };
}
