"use client";
import { useState } from "react";
import { Download, Share2 } from "lucide-react";

export default function PaperButtons({ id, image, date, title }: { id: number; image: string; date: string; title: string }) {
  const [note, setNote] = useState("");
  const name = `hello-probash-epaper-${date}.jpg`;
  const share = async () => {
    const url = `https://helloprobash.com/epaper?d=${date}`;
    try {
      const file = new File([await (await fetch(image)).blob()], name, { type: "image/jpeg" });
      if (navigator.canShare?.({ files: [file] })) return await navigator.share({ files: [file], text: `${title}\n${url}` });
      if (navigator.share) return await navigator.share({ title, url });
      await navigator.clipboard.writeText(url); setNote("লিংক কপি হয়েছে");
    } catch (e) { if ((e as Error).name !== "AbortError") setNote("শেয়ার হলো না, JPG নামিয়ে পাঠান"); }
  };
  const b = "inline-flex items-center gap-2 rounded-lg px-4 min-h-11 font-bold";
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <a href={`/epaper/download?id=${id}&d=${date}`} download={name} className={`${b} bg-brand text-white`}><Download size={18} /> JPG ডাউনলোড</a>
      <button onClick={share} className={`${b} border border-slate-300 dark:border-slate-700 text-foreground bg-white dark:bg-slate-900`}><Share2 size={18} /> শেয়ার</button>
      <span aria-live="polite" className="text-sm text-foreground">{note}</span>
    </div>
  );
}
