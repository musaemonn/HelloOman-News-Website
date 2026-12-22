import type { Metadata } from "next";
import { PlayCircle } from "lucide-react";
import { FaYoutube } from "react-icons/fa";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import VideoCard from "@/components/VideoCard";
import { formatDate } from "@/data/news";
import { CHANNEL_URL, latestVideos } from "@/server/youtube";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "সর্বশেষ ভিডিও | হ্যালো প্রবাস", description: "মুসা ইমনের ইউটিউব চ্যানেলের সর্বশেষ ভিডিও।" };

export default async function VideoPage() {
  const videos = await latestVideos(10);
  return (
    <>
      <Header />
      <main className="flex-1 bg-slate-50 dark:bg-slate-950 py-6">
        <div className="container mx-auto px-4">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6 border-b border-slate-200 dark:border-slate-800 pb-4">
            <h1 className="flex items-center gap-3 text-2xl font-bold text-foreground"><span className="bg-red-600 text-white p-2 rounded-lg"><PlayCircle size={24} /></span>সর্বশেষ ভিডিও</h1>
            <a href={`${CHANNEL_URL}?sub_confirmation=1`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-red-600 hover:bg-red-700 text-white font-bold px-5 min-h-11"><FaYoutube size={20} /> সাবস্ক্রাইব করুন</a>
          </div>
          {videos.length === 0 && <p className="text-center py-12 text-foreground">ভিডিও এখন আনা যাচ্ছে না। <a className="text-brand underline font-bold" href={CHANNEL_URL}>ইউটিউবে দেখুন</a></p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {videos.map((v) => <VideoCard key={v.id} id={v.id} title={v.title} date={formatDate(v.published)} />)}
          </div>
          {videos.length > 0 && <p className="text-center mt-8"><a href={`${CHANNEL_URL}/videos`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 text-foreground font-bold px-6 min-h-12"><FaYoutube size={20} className="text-red-600" /> ইউটিউবে সব ভিডিও দেখুন</a></p>}
        </div>
      </main>
      <Footer />
    </>
  );
}
