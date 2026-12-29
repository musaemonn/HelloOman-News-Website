import { siteFile, startSite } from "@/server/site-store";
import { START } from "@/lib/site";

/** Logos uploaded in the admin panel. The name changes with the picture, so browsers may keep it. */
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  // The built-in home page, where the admin panel starts from until the owner saves his own. Nothing here is secret.
  if (file === "start.json") return Response.json(START, { headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=60" } });
  await startSite();
  const f = siteFile(file);
  if (!f) return new Response("Not found", { status: 404, headers: { "Cache-Control": "public, max-age=60" } });
  return new Response(new Uint8Array(f.body), { headers: { "Content-Type": f.type, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } });
}
