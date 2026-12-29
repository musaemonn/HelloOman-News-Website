import Link from "next/link";
import VideoCard from "./VideoCard";
import { formatDate } from "@/data/news";
import { latestVideos } from "@/server/youtube";

export default async function VideoGalleryHome({ title, count }: { title: string; count: number }) {
  const videos = await latestVideos(count);
  if (!videos.length) return null;
  return (
    <section className="py-8 bg-slate-50 dark:bg-slate-900/50">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center mb-6 border-b-2 border-slate-200 dark:border-slate-800 pb-2">
          <h2 className="text-xl md:text-2xl font-bold text-foreground flex items-center gap-2"><span className="w-1.5 h-5 md:h-6 bg-brand inline-block rounded-sm" />{title}</h2>
          <Link href="/video" className="text-sm font-semibold text-brand hover:text-brand-dark whitespace-nowrap">সব দেখুন &rarr;</Link>
        </div>
        <div className="flex overflow-x-auto gap-3 md:gap-4 pb-4 snap-x no-scrollbar">
          {videos.map((v) => <VideoCard key={v.id} id={v.id} title={v.title} date={formatDate(v.published)} className="shrink-0 snap-start w-[72%] sm:w-[280px] lg:w-[320px]" />)}
        </div>
      </div>
    </section>
  );
}
