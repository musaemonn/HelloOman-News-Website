"use client";
import { useState } from "react";
import { PlayCircle } from "lucide-react";

/** Shows the picture first; the YouTube player loads only when someone presses play. */
export default function VideoCard({ id, title, date, className = "" }: { id: string; title: string; date: string; className?: string }) {
  const [playing, setPlaying] = useState(false);
  return (
    <article className={`overflow-hidden bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 ${className}`}>
      <div className="relative aspect-video bg-slate-900">
        {playing ? (
          <iframe src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`} title={title} allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen className="absolute inset-0 w-full h-full border-0" />
        ) : (
          <button onClick={() => setPlaying(true)} aria-label={`ভিডিও চালান: ${title}`} className="group absolute inset-0 w-full h-full cursor-pointer">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" className="w-full h-full object-cover" />
            <span className="absolute inset-0 flex items-center justify-center bg-black/15 group-hover:bg-black/35 transition-colors"><span className="w-12 h-12 rounded-full bg-red-600 flex items-center justify-center"><PlayCircle size={26} className="text-white" /></span></span>
          </button>
        )}
      </div>
      <div className="p-3 md:p-4">
        <h3 className="font-bold text-sm md:text-base text-slate-900 dark:text-white line-clamp-2 leading-snug">{title}</h3>
        <p className="text-slate-500 dark:text-slate-400 text-xs mt-2">{date}</p>
      </div>
    </article>
  );
}
