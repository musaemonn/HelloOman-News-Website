import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { formatDate } from "@/data/news";
import PaperButtons from "./PaperButtons";

export const dynamic = "force-dynamic";
interface Paper { id: number; title: string; date: string; image_url: string | null; created_at: string }

/** Only pages made with today's design (they carry their own image). Made in the admin panel, /epapers. */
async function papers(): Promise<Paper[]> {
  try {
    const r = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://46.225.103.236:8000/api"}/epapers`, { cache: "no-store", signal: AbortSignal.timeout(10_000) });
    return ((await r.json()).data as Paper[]).filter((p) => p.image_url).map((p) => ({ ...p, image_url: `${p.image_url}?v=${Date.parse(p.created_at)}` }));
  } catch { return []; }
}
const pick = (list: Paper[], d?: string) => list.find((p) => p.date === d) || list[0];
type Props = { searchParams: Promise<{ d?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const p = pick(await papers(), (await searchParams).d), title = p?.title || "ই-পেপার | হ্যালো প্রবাস";
  return { title, description: "হ্যালো প্রবাস দৈনিক ই-পেপার। এক পাতায় প্রবাসের সব খবর।", openGraph: { title, images: p ? [`https://helloprobash.com${p.image_url}`] : undefined } };
}

export default async function EPaperPage({ searchParams }: Props) {
  const list = await papers(), now = pick(list, (await searchParams).d), rest = list.filter((p) => p !== now);
  return (
    <>
      <Header />
      <main className="flex-1 bg-slate-100 dark:bg-slate-950 py-5 md:py-8 min-h-[70vh]">
        <div className="container mx-auto px-3 md:px-4 max-w-4xl">
          {!now ? <p className="text-center py-20 text-lg text-foreground">আজকের ই-পেপার শিগগিরই আসছে।</p> : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h1 className="text-xl md:text-2xl font-bold text-foreground">ই-পেপার, {formatDate(now.date)}</h1>
                <PaperButtons id={now.id} image={now.image_url!} date={now.date} title={now.title} />
              </div>
              <a href={now.image_url!} target="_blank" aria-label="বড় করে দেখুন">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={now.image_url!} alt={now.title} width={1600} height={2100} className="w-full h-auto rounded-md shadow-lg bg-white" />
              </a>
            </>
          )}
          {rest.length > 0 && (
            <section className="mt-10">
              <h2 className="text-lg font-bold text-foreground mb-4">আগের ই-পেপার</h2>
              <div className="grid grid-cols-3 md:grid-cols-5 gap-3">
                {rest.map((p) => (
                  <a key={p.id} href={`/epaper?d=${p.date}`} className="block">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.image_url!} alt="" width={1600} height={2100} loading="lazy" className="w-full h-auto rounded border border-slate-300 bg-white" />
                    <span className="block text-center text-sm mt-1 text-foreground">{formatDate(p.date)}</span>
                  </a>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
