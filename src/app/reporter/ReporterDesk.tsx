"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface Me { name: string; designation?: string; photo?: string; login_id?: string }
interface Sent { id: number; title: string; slug: string; status: string; category: string; review_note: string; sent_at: string; views: number }
interface Form { title: string; content: string; category: string; image: string }
const EMPTY: Form = { title: "", content: "", category: "", image: "" };
const DRAFT = "hp-reporter-draft";
const STATUS: Record<string, [string, string]> = {
  pending: ["অনুমোদনের অপেক্ষায়", "bg-amber-100 text-amber-900"], published: ["সাইটে প্রকাশিত", "bg-green-100 text-green-900"],
  rejected: ["ঠিক করে আবার পাঠান", "bg-red-100 text-red-900"], draft: ["সম্পাদকের কাছে", "bg-slate-200 text-slate-800"],
};

async function api(path: string, method = "GET", data?: unknown) {
  let r: Response;
  try { r = await fetch(`/reporter-api/${path}`, { method, headers: data ? { "Content-Type": "application/json" } : undefined, body: data ? JSON.stringify(data) : undefined, cache: "no-store" }); }
  catch { throw Object.assign(new Error("ইন্টারনেট সংযোগ নেই। লেখা থেকে গেছে, আবার চেষ্টা করুন।"), { status: 0 }); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.message || "সমস্যা হয়েছে, আবার চেষ্টা করুন।"), { status: r.status });
  return j.data;
}

/** Square from the middle (a little above it, where faces are), small enough for a round icon. */
function square(file: File): Promise<string> {
  return new Promise((done, fail) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const n = 256, side = Math.min(im.width, im.height), c = document.createElement("canvas"); c.width = c.height = n;
      const x = c.getContext("2d")!; x.fillStyle = "#fff"; x.fillRect(0, 0, n, n); x.imageSmoothingQuality = "high";
      x.drawImage(im, (im.width - side) / 2, (im.height - side) * 0.3, side, side, 0, 0, n, n); URL.revokeObjectURL(url); done(c.toDataURL("image/jpeg", 0.85));
    };
    im.onerror = () => { URL.revokeObjectURL(url); fail(new Error("ছবিটা পড়া গেল না, অন্য ছবি দিন।")); };
    im.src = url;
  });
}
const Face = ({ photo, name, size }: { photo?: string; name: string; size: string }) => photo
  // eslint-disable-next-line @next/next/no-img-element
  ? <img src={photo} alt="" className={`${size} rounded-full object-cover border-2 border-brand shrink-0`} />
  : <span className={`${size} rounded-full bg-brand/10 text-brand font-bold text-2xl flex items-center justify-center shrink-0`}>{name.slice(0, 1)}</span>;

function shrink(file: File): Promise<string> {
  return new Promise((done, fail) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const k = Math.min(1, 1100 / Math.max(im.width, im.height)), c = document.createElement("canvas");
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      const x = c.getContext("2d")!; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); done(c.toDataURL("image/jpeg", 0.78));
    };
    im.onerror = () => { URL.revokeObjectURL(url); fail(new Error("ছবিটা পড়া গেল না, অন্য ছবি দিন।")); };
    im.src = url;
  });
}

const field = "w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-foreground px-4 py-3 text-base focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20";
const card = "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 md:p-7";
const main = "rounded-lg bg-brand hover:bg-brand-dark text-white font-bold px-6 min-h-12 disabled:opacity-60";
const plain = "rounded-lg border border-slate-300 dark:border-slate-700 text-foreground font-medium px-4 min-h-11";
const label = "block font-bold text-foreground mb-2";

export default function ReporterDesk() {
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [cats, setCats] = useState<{ id: number; name: string }[]>([]);
  const [sent, setSent] = useState<Sent[] | null>(null);
  const [form, setForm] = useState<Form>(EMPTY);
  const [editing, setEditing] = useState<{ id: number; note: string } | null>(null);
  const [login, setLogin] = useState({ email: "", password: "" });
  const [seePass, setSeePass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [profile, setProfile] = useState<Me | null>(null); // open while being edited
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const say = (ok: boolean, text: string) => { setMsg({ ok, text }); top.current?.scrollIntoView({ behavior: "smooth", block: "center" }); };
  const failed = useCallback((e: unknown) => { const x = e as Error & { status?: number }; if (x.status === 401 || x.status === 403) setMe(null); setMsg({ ok: false, text: x.message }); }, []);

  const loadSent = useCallback(() => api("posts").then(setSent), []);
  const open = useCallback(async () => {
    const [c] = await Promise.all([api("categories"), loadSent()]);
    setCats((c as { id: number; name: string }[]).filter((x) => !["প্রচ্ছদ", "সর্বশেষ"].includes(x.name)));
    try { const d = JSON.parse(localStorage.getItem(DRAFT) || "null"); if (d) setForm({ ...EMPTY, ...d }); } catch { /* no draft */ }
  }, [loadSent]);
  useEffect(() => { api("me").then((d) => { setMe(d); return open(); }).catch((e) => { if (e.status === 401 || e.status === 403) setMe(null); else { setMe(null); failed(e); } }); }, [open, failed]);

  const change = (k: keyof Form, v: string) => { const next = { ...form, [k]: v }; setForm(next); if (!editing) try { localStorage.setItem(DRAFT, JSON.stringify({ ...next, image: "" })); } catch { /* fine without a draft */ } };
  const clear = () => { setForm(EMPTY); setEditing(null); try { localStorage.removeItem(DRAFT); } catch { /* fine */ } };

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg(null);
    try { setMe(await api("login", "POST", login)); setLogin({ email: "", password: "" }); await open(); } catch (x) { setMsg({ ok: false, text: (x as Error).message }); } finally { setBusy(false); }
  };
  const send = async (e: React.FormEvent) => {
    e.preventDefault(); if (!form.image) return say(false, "একটা ছবি দিন।");
    setBusy(true); setMsg(null);
    try {
      await (editing ? api(`posts/${editing.id}`, "PUT", form) : api("posts", "POST", form));
      clear(); say(true, "খবর পাঠানো হয়েছে। সম্পাদক দেখে অনুমোদন দিলে সাইটে যাবে, নিচে তার অবস্থা দেখতে পাবেন।"); loadSent().catch(() => {});
    } catch (x) { failed(x); top.current?.scrollIntoView({ block: "center" }); } finally { setBusy(false); }
  };
  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault(); if (!profile) return; setBusy(true); setMsg(null);
    try { await api("profile", "PUT", { name: profile.name, designation: profile.designation, photo: profile.photo }); setMe(profile); setProfile(null); say(true, "প্রোফাইল সেভ হয়েছে। এখন থেকে আপনার খবরে এই ছবি আর নাম দেখাবে।"); loadSent().catch(() => {}); }
    catch (x) { failed(x); top.current?.scrollIntoView({ block: "center" }); } finally { setBusy(false); }
  };
  const edit = async (p: Sent) => {
    setMsg(null);
    try { const d = await api(`posts/${p.id}`); setForm({ title: d.title, content: d.content, category: String(d.category), image: d.image }); setEditing({ id: p.id, note: d.review_note }); top.current?.scrollIntoView({ behavior: "smooth" }); }
    catch (x) { failed(x); loadSent().catch(() => {}); }
  };
  const remove = async (p: Sent) => {
    if (!confirm("এই খবরটা ফিরিয়ে নেবেন? মুছে যাবে।")) return;
    try { await api(`posts/${p.id}`, "DELETE"); if (editing?.id === p.id) clear(); await loadSent(); } catch (x) { failed(x); }
  };

  const notice = <div ref={top} aria-live="polite">{msg && <p className={`rounded-xl px-4 py-3 mb-4 font-medium ${msg.ok ? "bg-green-100 text-green-900" : "bg-red-100 text-red-900"}`}>{msg.text}</p>}</div>;

  if (me === undefined) return <p className="text-center py-16 text-slate-600 dark:text-slate-400">লোড হচ্ছে...</p>;
  if (!me) return (
    <div className="max-w-md mx-auto">
      {notice}
      <form onSubmit={signIn} className={card}>
        <h1 className="text-2xl font-bold text-foreground mb-1">খবর পাঠান</h1>
        <p className="text-slate-600 dark:text-slate-400 mb-6">হ্যালো প্রবাস প্রতিনিধিরা আইডি দিয়ে ঢুকুন।</p>
        <label className={label} htmlFor="rid">আইডি</label>
        <input id="rid" className={`${field} mb-4`} required autoCapitalize="none" autoComplete="username" value={login.email} onChange={(e) => setLogin({ ...login, email: e.target.value })} />
        <label className={label} htmlFor="rpw">পাসওয়ার্ড</label>
        <div className="relative mb-6">
          <input id="rpw" className={`${field} pr-20`} required type={seePass ? "text" : "password"} autoCapitalize="none" autoComplete="current-password" value={login.password} onChange={(e) => setLogin({ ...login, password: e.target.value })} />
          <button type="button" onClick={() => setSeePass(!seePass)} className="absolute right-1 inset-y-1 px-3 text-sm font-bold text-brand">{seePass ? "লুকান" : "দেখুন"}</button>
        </div>
        <button className={`${main} w-full`} disabled={busy}>{busy ? "ঢোকা হচ্ছে..." : "লগইন"}</button>
      </form>
      <p className="text-center text-slate-600 dark:text-slate-400 mt-5">আইডি নেই? প্রতিনিধি হতে চাইলে <a className="text-brand font-bold underline" target="_blank" rel="noopener noreferrer" href="https://wa.me/96894578538?text=আমি%20হ্যালো%20প্রবাসের%20প্রতিনিধি%20হতে%20চাই">WhatsApp করুন</a></p>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Face photo={me.photo} name={me.name} size="w-16 h-16" />
        <div className="flex-1 min-w-0"><h1 className="text-xl font-bold text-foreground leading-tight">{me.name}</h1><p className="text-slate-600 dark:text-slate-400">{me.designation || "প্রতিনিধি"}</p></div>
        <div className="flex flex-col sm:flex-row gap-2">
          <button className={plain} onClick={() => setProfile(profile ? null : { ...me })}>প্রোফাইল</button>
          <button className={plain} onClick={async () => { await api("logout", "POST").catch(() => {}); clear(); setProfile(null); setSent(null); setMsg(null); setMe(null); }}>লগআউট</button>
        </div>
      </div>
      {!me.photo && !profile && <button onClick={() => setProfile({ ...me })} className="w-full rounded-xl bg-amber-100 text-amber-900 font-bold px-4 py-3 text-left">আপনার ছবি দিন। খবর প্রকাশ হলে নামের পাশে গোল করে দেখাবে →</button>}
      {profile && (
        <form onSubmit={saveProfile} className={`${card} space-y-4`}>
          <h2 className="text-xl font-bold text-foreground">আমার প্রোফাইল</h2>
          <div className="flex items-center gap-4"><Face photo={profile.photo} name={profile.name} size="w-24 h-24" />
            <label className="inline-flex items-center justify-center rounded-lg border-2 border-dashed border-brand/50 text-brand font-bold min-h-12 px-4 cursor-pointer focus-within:ring-2 focus-within:ring-brand">{profile.photo ? "ছবি বদলান" : "+ আপনার ছবি"}
              <input type="file" accept="image/*" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) try { const photo = await square(f); setProfile((x) => x && { ...x, photo }); } catch (x) { say(false, (x as Error).message); } }} /></label></div>
          <div><label className={label} htmlFor="pn">নাম</label><input id="pn" className={field} required maxLength={60} value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} /></div>
          <div><label className={label} htmlFor="pd">এলাকা বা পরিচয়</label><input id="pd" className={field} maxLength={60} placeholder="মাস্কাট প্রতিনিধি" value={profile.designation || ""} onChange={(e) => setProfile({ ...profile, designation: e.target.value })} /></div>
          {me.login_id && <p className="text-slate-600 dark:text-slate-400">আইডি: <b>{me.login_id}</b></p>}
          <div className="flex gap-3"><button className={`${main} flex-1`} disabled={busy}>সেভ করুন</button><button type="button" className={plain} onClick={() => setProfile(null)}>বাতিল</button></div>
        </form>)}
      <div>{notice}
        <form onSubmit={send} className={`${card} space-y-5`}>
          <h2 className="text-xl font-bold text-foreground">{editing ? "খবর ঠিক করুন" : "নতুন খবর"}</h2>
          {editing?.note && <p className="rounded-lg bg-red-100 text-red-900 px-4 py-3"><b>সম্পাদক লিখেছেন:</b> {editing.note}</p>}
          <div><label className={label} htmlFor="t">শিরোনাম</label><input id="t" className={field} required maxLength={250} value={form.title} onChange={(e) => change("title", e.target.value)} /></div>
          <div><label className={label} htmlFor="c">বিস্তারিত</label><textarea id="c" className={field} required rows={10} value={form.content} onChange={(e) => change("content", e.target.value)} placeholder="কী হয়েছে, কোথায়, কখন, কে বলেছেন" /></div>
          <div><label className={label} htmlFor="k">ক্যাটাগরি</label>
            <select id="k" className={field} required value={form.category} onChange={(e) => change("category", e.target.value)}><option value="">বেছে নিন</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div><span className={label}>ছবি</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {form.image && <img src={form.image} alt="আপনার দেওয়া ছবি" className="w-full max-h-80 object-contain rounded-lg bg-slate-100 dark:bg-slate-800 mb-3" />}
            <label className="flex items-center justify-center rounded-lg border-2 border-dashed border-brand/50 text-brand font-bold min-h-14 cursor-pointer focus-within:ring-2 focus-within:ring-brand">{form.image ? "ছবি বদলান" : "+ ছবি দিন"}
              <input type="file" accept="image/*" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) try { const image = await shrink(f); setForm((x) => ({ ...x, image })); } catch (x) { say(false, (x as Error).message); } }} /></label></div>
          <div className="flex gap-3"><button className={`${main} flex-1`} disabled={busy}>{busy ? "পাঠানো হচ্ছে..." : editing ? "আবার পাঠান" : "খবর পাঠান"}</button>{editing && <button type="button" className={plain} onClick={clear}>বাতিল</button>}</div>
        </form>
      </div>
      <section>
        <div className="flex items-center justify-between mb-3"><h2 className="text-xl font-bold text-foreground">আমার পাঠানো খবর</h2><button className={plain} onClick={() => loadSent().catch(failed)}>আবার দেখুন</button></div>
        {sent?.length === 0 && <p className={card}>এখনো কোনো খবর পাঠাননি।</p>}
        <ul className="space-y-3">
          {sent?.map((p) => (
            <li key={p.id} className={`${card} !p-4`}>
              <span className={`inline-block rounded-full px-3 py-1 text-sm font-bold ${STATUS[p.status]?.[1]}`}>{STATUS[p.status]?.[0] || p.status}</span>
              <p className="font-bold text-foreground mt-2 break-words">{p.title}</p>
              <p className="text-sm text-slate-600 dark:text-slate-400">{p.category} · {new Date(p.sent_at).toLocaleString("bn-BD", { dateStyle: "medium", timeStyle: "short" })}</p>
              {p.status === "rejected" && p.review_note && <p className="mt-2 rounded-lg bg-red-100 text-red-900 px-3 py-2">{p.review_note}</p>}
              <div className="flex gap-2 mt-3">
                {p.status === "published" && <a className={`${plain} inline-flex items-center`} href={`/news/${encodeURIComponent(p.slug)}`}>সাইটে দেখুন</a>}
                {["pending", "rejected"].includes(p.status) && <><button className={plain} onClick={() => edit(p)}>ঠিক করুন</button><button className={plain} onClick={() => remove(p)}>ফিরিয়ে নিন</button></>}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
