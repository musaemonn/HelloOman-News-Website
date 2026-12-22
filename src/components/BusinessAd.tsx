import type { NewsArticle } from "@/data/news";

/** Own-brand banner that fits the news topic. None on news about deaths, accidents, crime or war. */
const SAD = /নিহত|মৃত|মারা (গে|যা)|লাশ|মরদেহ|দুর্ঘটনা|আহত|হামলা|হত্যা|খুন|ধর্ষ|আত্মহত্যা|বিধ্বস্ত|ক্ষেপণাস্ত্র|যুদ্ধ|বিস্ফোরণ|আগুন|অগ্নিকাণ্ড|গ্রেপ্তার|গ্রেফতার|অপহরণ|নিখোঁজ|জানাজা|ভূমিকম্প|ডুবে|নির্যাতন|প্রতারণা|প্রতারক|মাদক|কারাদণ্ড|মৃত্যুদণ্ড|বজ্রপাত|শোক/;
const TRAVEL = /ভিসা|টিকিট|টিকেট|ফ্লাইট|বিমান|এয়ারলাইন|এয়ার(ওয়েজ)?(?=\s|$)|পাসপোর্ট|পর্যট|ভ্রমণ|ট্রানজিট|লটারি|ইমিগ্রেশন/;
const BUSINESS = /ব্যবসা|কোম্পানি|বিনিয়োগ|বাণিজ্য|উদ্যোক্তা|লাইসেন্স|প্রতিষ্ঠান খোলা|শিল্প(খাত|এলাকা)|রপ্তানি|আমদানি/;
const EXPAT = ["ওমান", "প্রবাস", "মধ্যপ্রাচ্য"];

export type Brand = "musafly" | "founders" | "sheba";
export function brandFor(a: Pick<NewsArticle, "title" | "category">): Brand | null {
  const t = a.title.normalize("NFC");
  const is = (r: RegExp) => new RegExp(r.source.normalize("NFC")).test(t);
  if (is(SAD)) return null;
  if (is(TRAVEL)) return "musafly";
  if (is(BUSINESS)) return "founders";
  return EXPAT.includes(a.category) ? "sheba" : null;
}

const PHONE = "+968 94578538";
const wa = (text: string) => `https://wa.me/96894578538?text=${encodeURIComponent(text)}`;
const ADS = {
  musafly: { name: "MusaFly", logo: "/ads/ad-musafly.png", text: "Visa & Ticket", site: "https://musafly.com", cta: PHONE, go: wa("Hello MusaFly, I need help with a visa / ticket."), box: "bg-[#01084B] text-white", btn: "bg-[#FFBE00] text-[#01084B]" },
  founders: { name: "Hello Founders", logo: "/ads/ad-hellofounders.png", text: "Company Setup in Oman", site: "https://hellofoundershq.com", cta: PHONE, go: wa("Hello Hello Founders, I want to set up a company in Oman."), box: "bg-white text-[#02205F] border border-slate-300", btn: "bg-[#02205F] text-white" },
  sheba: { name: "Hello Probash Sheba", logo: "/ads/sheba.webp", text: "Jobs, Rooms & Services in Oman", site: "https://helloprobashsheba.com", cta: "Free App", go: "https://helloprobashsheba.com", box: "bg-[#0D2266] text-white", btn: "bg-[#E8231B] text-white" },
} as const;

export default function BusinessAd({ brand, className = "" }: { brand: Brand | null; className?: string }) {
  if (!brand) return null;
  const a = ADS[brand];
  return (
    <aside aria-label="Advertisement" className={`relative flex flex-wrap sm:flex-nowrap items-center justify-center gap-x-4 gap-y-3 w-full max-w-[760px] mx-auto min-h-[90px] rounded-xl px-4 py-3 overflow-hidden ${a.box} ${className}`}>
      <span className="absolute right-1.5 top-0.5 text-[9px] opacity-60">Ad</span>
      <a href={a.site} target="_blank" rel="noopener sponsored" className="flex flex-1 basis-full sm:basis-auto items-center justify-center sm:justify-start gap-4 min-w-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={a.logo} alt={a.name} loading="lazy" className={`h-12 sm:h-[60px] w-auto shrink-0 ${brand === "sheba" ? "rounded-xl bg-white" : ""}`} />
        <b className="text-xl sm:text-[26px] font-extrabold leading-tight">{a.text}</b>
      </a>
      <a href={a.go} target="_blank" rel="noopener sponsored" className={`shrink-0 basis-full sm:basis-auto text-center rounded-lg px-4 py-2.5 font-extrabold whitespace-nowrap ${a.btn}`}>{a.cta}</a>
    </aside>
  );
}
