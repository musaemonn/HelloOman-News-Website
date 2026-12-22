import "server-only";

/** Newest long videos of the Musa Emon channel, read from YouTube's public feed every 20 minutes. Shorts are left out. */
export const CHANNEL_URL = "https://www.youtube.com/@musaemon";
const ID = "DGyPiqGSAZA_y-_9HDCOLg";
const FEEDS = [`playlist_id=UULF${ID}`, `channel_id=UC${ID}`]; // long videos only; then everything, if that feed fails
const FRESH_MS = 20 * 60_000;

export interface YtVideo { id: string; title: string; published: string }
interface State { list: YtVideo[]; at: number; busy: Promise<void> | null }
const g = globalThis as unknown as { __yt?: State };
const S: State = (g.__yt ??= { list: [], at: 0, busy: null });

const plain = (t: string) => t.replace(/&(lt|gt|quot|#39|apos|amp);/g, (_, e) => ({ lt: "<", gt: ">", quot: '"', "#39": "'", apos: "'", amp: "&" })[e as string]!);

async function refresh() {
  for (const feed of FEEDS) {
    try {
      const r = await fetch(`https://www.youtube.com/feeds/videos.xml?${feed}`, { cache: "no-store", signal: AbortSignal.timeout(8_000) });
      if (!r.ok) throw new Error(`feed ${r.status}`);
      const list = [...(await r.text()).matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => ({
        id: /<yt:videoId>([\w-]{11})<\/yt:videoId>/.exec(e)?.[1] || "", title: plain(/<title>([\s\S]*?)<\/title>/.exec(e)?.[1] || ""), published: /<published>(.*?)<\/published>/.exec(e)?.[1] || "",
      })).filter((v) => v.id && v.title);
      if (list.length) { S.list = list; S.at = Date.now(); return; }
    } catch (e) { console.error("YouTube feed:", feed, String(e)); }
  }
  S.at = Date.now() - FRESH_MS + 60_000; // keep the last good list, try again in a minute
}

export async function latestVideos(limit: number): Promise<YtVideo[]> {
  if (!S.busy && Date.now() - S.at > FRESH_MS) S.busy = refresh().finally(() => { S.busy = null; });
  if (!S.list.length && S.busy) await S.busy;
  return S.list.slice(0, limit);
}
