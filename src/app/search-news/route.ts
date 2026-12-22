import { searchNews } from "@/server/news-store";

export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") || "").slice(0, 100);
  return Response.json(await searchNews(q), { headers: { "Cache-Control": "public, max-age=30" } });
}
