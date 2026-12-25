"use client";
import { useState } from "react";
import { Check, Download, LoaderCircle, Share2 } from "lucide-react";

export default function PaperButtons({ id, image, date, title }: { id: number; image: string; date: string; title: string }) {
  const [note, setNote] = useState("");
  const [step, setStep] = useState<"" | "busy" | "done">("");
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
  // The browser saves the file itself; the answer carries a short cookie, so the button knows when it has started.
  const download = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (step === "busy") return e.preventDefault();
    const tap = String(Date.now()), until = Date.now() + 30_000;
    e.currentTarget.href = `/epaper/download?id=${id}&d=${date}&t=${tap}`;
    setStep("busy"); setNote("");
    const timer = setInterval(() => {
      const ok = document.cookie.includes(`epaper_dl=${tap}`);
      if (!ok && Date.now() < until) return;
      clearInterval(timer); setStep(ok ? "done" : "");
      setNote(ok ? "ফাইলটা ফোনের Downloads-এ পাবেন" : "নামল না, আবার চাপুন");
      if (ok) setTimeout(() => { setStep(""); setNote(""); }, 8000);
    }, 300);
  };
  const b = "inline-flex items-center gap-2 rounded-lg px-4 min-h-11 font-bold transition active:scale-95";
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <a href={`/epaper/download?id=${id}&d=${date}`} download={name} onClick={download} aria-busy={step === "busy"} className={`${b} text-white ${step === "done" ? "bg-green-700" : "bg-brand"} ${step === "busy" ? "opacity-80" : ""}`}>
        {step === "busy" ? <><LoaderCircle size={18} className="animate-spin" /> ডাউনলোড হচ্ছে...</> : step === "done" ? <><Check size={18} /> ডাউনলোড শুরু হয়েছে</> : <><Download size={18} /> JPG ডাউনলোড</>}
      </a>
      <button onClick={share} className={`${b} border border-slate-300 dark:border-slate-700 text-foreground bg-white dark:bg-slate-900`}><Share2 size={18} /> শেয়ার</button>
      <span aria-live="polite" className="text-sm text-foreground">{note}</span>
    </div>
  );
}
