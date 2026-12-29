import "server-only";
import { createHash } from "crypto";
import { formatDate, type NewsArticle } from "@/data/news";

/**
 * The backend keeps every photo as base64 text inside the post, so the full list is ~22 MB.
 * This store reads it in the background, keeps it in memory, and hands pages only small text
 * plus a normal image URL (/media/news/...). Visitors never wait for the backend.
 */
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://46.225.103.236:8000/api";
const DEFAULT_IMAGE = "/images/hero_news_oman_1783894879641.png";
const FRESH_MS = 60_000; // look for new or edited posts
const FULL_MS = 10 * 60_000; // re-read everything (deleted posts, old edits)
const RECENT = 15;
const SHOW_MS = 30 * 24 * 60 * 60_000; // lists show 30 days; older news still opens by its own link
const SHOW_MIN = 6; // after a long pause the lists fall back to the newest 15 instead of going empty

interface ApiPost {
  id: number | string; slug?: string; title?: string; content?: string; excerpt?: string | null; image?: string | null;
  reporter?: string | null; reporter_photo?: string; published_date?: string | null; created_at?: string | null; category?: { name?: string } | null; status?: string;
}
interface Stored { key: string; article: NewsArticle; time: number }
interface Photo { type: string; body: Buffer; name: string }
interface State { posts: Map<string, Stored>; photos: Map<string, Photo>; sorted: NewsArticle[]; recentAt: number; fullAt: number; busy: Promise<void> | null }

const g = globalThis as unknown as { __newsStore?: State };
const S: State = (g.__newsStore ??= { posts: new Map(), photos: new Map(), sorted: [], recentAt: 0, fullAt: 0, busy: null });

async function call(path: string): Promise<unknown> {
  const r = await fetch(API_URL + path, { cache: "no-store", signal: AbortSignal.timeout(45_000) });
  if (!r.ok) throw new Error(`API ${r.status}`);
  const j = await r.json();
  if (!j.success) throw new Error(j.message || "API error");
  return j.data;
}

function photoUrl(key: string, image?: string | null): string {
  if (!image) return DEFAULT_IMAGE;
  const m = /^data:(image\/(?:jpeg|jpg|png|webp|gif|avif));base64,/i.exec(image);
  if (!m) return /^(https:\/\/|\/)/.test(image) ? image : DEFAULT_IMAGE;
  const hash = createHash("sha1").update(image).digest("hex").slice(0, 10);
  const type = m[1].toLowerCase().replace("jpg", "jpeg");
  const name = `${key}-${hash}.${type.split("/")[1].replace("jpeg", "jpg")}`;
  if (S.photos.get(key)?.name !== name) S.photos.set(key, { type, name, body: Buffer.from(image.slice(m[0].length), "base64") });
  return `/media/news/${name}`;
}

const forget = (key: string) => { S.posts.delete(key); S.photos.delete(key); S.photos.delete(`r${key}`); };
function put(p: ApiPost) {
  const key = String(p.id);
  if (p.status && p.status !== "published") { forget(key); return; }
  const when = p.published_date || p.created_at || new Date().toISOString();
  const text = p.content || "";
  S.posts.set(key, { key, time: new Date(when).getTime() || 0, article: {
    id: p.slug || key, title: p.title || "", category: p.category?.name || "সর্বশেষ", image: photoUrl(key, p.image),
    date: formatDate(when), excerpt: p.excerpt || (text ? text.substring(0, 150) + "..." : ""), content: text,
    reporter: p.reporter || "", reporterPhoto: p.reporter_photo ? photoUrl(`r${key}`, p.reporter_photo) : undefined, published_date: when,
  } });
}
function sort() { S.sorted = [...S.posts.values()].sort((a, b) => b.time - a.time || Number(b.key) - Number(a.key)).map((x) => x.article); }

async function refresh(full: boolean) {
  const data = (await call(full ? "/posts?status=published" : `/posts?status=published&page=1&limit=${RECENT}`)) as ApiPost[];
  if (!Array.isArray(data)) throw new Error("Unexpected API answer");
  if (full && data.length) {
    const alive = new Set(data.map((p) => String(p.id)));
    for (const k of S.posts.keys()) if (!alive.has(k)) forget(k);
  }
  data.forEach(put); sort();
  S.recentAt = Date.now(); if (full) S.fullAt = S.recentAt;
}

export async function ensureNews(): Promise<void> {
  const now = Date.now(), full = now - S.fullAt > FULL_MS;
  if (!S.busy && (full || now - S.recentAt > FRESH_MS)) {
    S.busy = refresh(full).catch((e) => { console.error("News refresh failed:", e); if (S.sorted.length) S.recentAt = Date.now(); }).finally(() => { S.busy = null; });
  }
  if (!S.sorted.length && S.busy) await S.busy; // only the very first visit after a restart waits
}

/** What visitors see in lists and search: the last 30 days. */
function shown(): NewsArticle[] {
  const from = Date.now() - SHOW_MS;
  const recent = S.sorted.filter((a) => new Date(a.published_date || 0).getTime() >= from);
  return recent.length >= SHOW_MIN ? recent : S.sorted.slice(0, RECENT);
}

/** List items never carry the full text, so pages stay small. */
const light = (a: NewsArticle): NewsArticle => ({ ...a, content: undefined });

export async function listNews(opts: { category?: string; limit?: number; offset?: number } = {}): Promise<NewsArticle[]> {
  await ensureNews();
  const news = shown(), all = opts.category ? news.filter((n) => n.category === opts.category) : news;
  const from = opts.offset || 0;
  return all.slice(from, opts.limit ? from + opts.limit : undefined).map(light);
}
/** Stories the owner picked by number in the admin panel; ones that are gone are left out. */
export async function newsByNumber(ids: number[]): Promise<NewsArticle[]> {
  await ensureNews();
  return ids.map((id) => S.posts.get(String(id))?.article).filter((a): a is NewsArticle => !!a).map(light);
}
export async function countNews(category?: string): Promise<number> {
  await ensureNews();
  const news = shown();
  return category ? news.filter((n) => n.category === category).length : news.length;
}
/** Every published story, old ones too, so search engines keep their links. For the sitemap only. */
export async function allNews(): Promise<NewsArticle[]> {
  await ensureNews();
  return S.sorted.map(light);
}
export async function findNews(slug: string): Promise<NewsArticle | null> {
  await ensureNews();
  let s = slug; try { s = decodeURIComponent(slug); } catch { /* keep as is */ }
  const hit = S.sorted.find((n) => n.id === s);
  if (hit) return hit;
  try { const p = (await call(`/posts/slug/${encodeURIComponent(s)}`)) as ApiPost; if (p?.id) { put(p); sort(); return S.posts.get(String(p.id))?.article || null; } } catch { /* not found */ }
  return null;
}
/** The backend counts views when a post is opened by slug, so keep telling it, without waiting. */
export function countView(slug: string) { fetch(`${API_URL}/posts/slug/${encodeURIComponent(slug)}`, { cache: "no-store", signal: AbortSignal.timeout(15_000) }).then((r) => r.arrayBuffer()).catch(() => {}); }

export async function searchNews(q: string, limit = 30): Promise<NewsArticle[]> {
  await ensureNews();
  const words = q.normalize("NFC").toLowerCase().split(/\s+/).filter(Boolean).slice(0, 8);
  if (!words.length) return [];
  const has = (t: string) => { const x = t.normalize("NFC").toLowerCase(); return words.every((w) => x.includes(w)); };
  const news = shown(), inTitle = news.filter((n) => has(`${n.title} ${n.category}`)), seen = new Set(inTitle);
  return [...inTitle, ...news.filter((n) => !seen.has(n) && has(`${n.title} ${n.category} ${n.content}`))].slice(0, limit).map(light);
}
export async function getPhoto(file: string): Promise<Photo | null> {
  await ensureNews();
  return S.photos.get(file.split("-")[0]) || null;
}
