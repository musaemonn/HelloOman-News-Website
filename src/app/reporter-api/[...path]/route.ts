import { NextRequest, NextResponse } from "next/server";

/**
 * The only door between the reporter page and the backend. The login token stays in an
 * HttpOnly cookie, so scripts on the page can never read it, and only these paths pass.
 */
const API = process.env.NEXT_PUBLIC_API_URL || "http://46.225.103.236:8000/api";
const COOKIE = "hp_reporter";
const cookie = { httpOnly: true, secure: true, sameSite: "strict" as const, path: "/reporter-api" };
const no = (message: string, status: number) => NextResponse.json({ success: false, message }, { status });

async function handle(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const path = (await params).path.join("/"), method = req.method;
  if (method !== "GET" && req.headers.get("origin") && new URL(req.headers.get("origin")!).host !== req.headers.get("host")) return no("অনুমতি নেই", 403);
  if (path === "logout" && method === "POST") { const r = NextResponse.json({ success: true }); r.cookies.set(COOKIE, "", { ...cookie, maxAge: 0 }); return r; }

  const login = path === "login" && method === "POST";
  const target = login ? "auth/login" : path === "me" && method === "GET" ? "auth/me" : path === "profile" && method === "PUT" ? "reporter/profile" : path === "categories" && method === "GET" ? "categories"
    : path === "posts" && ["GET", "POST"].includes(method) ? "reporter/posts" : /^posts\/\d+$/.test(path) && ["GET", "PUT", "DELETE"].includes(method) ? `reporter/${path}` : null;
  if (!target) return no("পাওয়া যায়নি", 404);
  const token = req.cookies.get(COOKIE)?.value;
  if (!login && !token) return no("লগইন করুন", 401);
  const body = method === "POST" || method === "PUT" ? await req.text() : undefined;
  if (body && body.length > 4_000_000) return no("ছবিটা বেশি বড়", 413);
  try {
    const r = await fetch(`${API}/${target}`, { method, body, cache: "no-store", signal: AbortSignal.timeout(40_000),
      headers: { "Content-Type": "application/json", ...(login ? {} : { Authorization: `Bearer ${token}` }) } });
    const j = await r.json();
    if (login && r.ok) {
      if (j.data?.role !== "reporter") return no("এটা প্রতিনিধিদের পাতা। অ্যাডমিন হলে admin.helloprobash.com এ লগইন করুন।", 403);
      const ok = NextResponse.json({ success: true, data: j.data && { name: j.data.name, designation: j.data.designation, photo: j.data.photo, login_id: j.data.login_id } });
      ok.cookies.set(COOKIE, j.data.token, { ...cookie, maxAge: 30 * 86400 }); return ok;
    }
    if (path === "me" && r.ok && j.data?.role !== "reporter") return no("লগইন করুন", 401);
    return NextResponse.json({ success: r.ok, data: j.data, message: j.message || (r.status === 401 || r.status === 403 ? "আবার লগইন করুন" : undefined) }, { status: r.status });
  } catch { return no("সার্ভার সাড়া দিচ্ছে না। একটু পরে আবার চেষ্টা করুন।", 502); }
}
export { handle as GET, handle as POST, handle as PUT, handle as DELETE };
