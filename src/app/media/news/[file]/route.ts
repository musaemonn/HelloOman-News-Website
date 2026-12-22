import { getPhoto } from "@/server/news-store";

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const photo = await getPhoto(file);
  if (!photo) return new Response("Not found", { status: 404, headers: { "Cache-Control": "public, max-age=60" } });
  // The name changes whenever the photo changes, so the exact name can be kept for a year.
  const cache = photo.name === file ? "public, max-age=31536000, immutable" : "public, max-age=300";
  return new Response(new Uint8Array(photo.body), { headers: { "Content-Type": photo.type, "Cache-Control": cache, "X-Content-Type-Options": "nosniff" } });
}
