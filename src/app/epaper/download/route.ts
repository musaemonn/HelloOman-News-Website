import { type NextRequest } from "next/server";

/** The e-paper page as a file to save. "attachment" makes phones save it instead of opening the picture. */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams, id = q.get("id") || "", date = q.get("d") || "", tap = q.get("t") || "";
  if (!/^\d{1,9}$/.test(id) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return new Response("Not found", { status: 404 });
  try {
    const r = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://46.225.103.236:8000/api"}/epapers/${id}/page.jpg`, { cache: "no-store", signal: AbortSignal.timeout(20_000) });
    if (!r.ok) return new Response("Not found", { status: 404 });
    const body = await r.arrayBuffer();
    const headers = new Headers({ "Content-Type": "image/jpeg", "Content-Length": String(body.byteLength), "Content-Disposition": `attachment; filename="hello-probash-epaper-${date}.jpg"`, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
    if (/^\d{1,15}$/.test(tap)) headers.set("Set-Cookie", `epaper_dl=${tap}; Path=/epaper; Max-Age=60; SameSite=Lax`); // tells the button that the file is on its way
    return new Response(body, { headers });
  } catch { return new Response("Try again", { status: 502 }); }
}
