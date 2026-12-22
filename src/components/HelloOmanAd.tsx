/** Slim Hello Probash Sheba banner under the header. Text changes with CSS only, so it costs nothing to load. */
export default function HelloOmanAd() {
  return (
    <div className="container mx-auto px-4 mt-3">
      <a href="https://helloprobashsheba.com/" target="_blank" rel="noopener sponsored" aria-label="হ্যালো প্রবাস সেবা ডাউনলোড করুন"
        className="relative flex items-center gap-3 w-full max-w-[640px] mx-auto h-[54px] md:h-[62px] rounded-lg border border-blue-200 bg-white px-3 overflow-hidden">
        <span className="absolute right-1 top-0 text-[8px] leading-3 text-slate-400">Ad</span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/ads/sheba-logo.png" alt="হ্যালো প্রবাস সেবা" width={480} height={165} className="h-7 md:h-9 w-auto shrink-0" />
        <span className="relative flex-1 h-9 min-w-0 text-[#02205F] font-bold text-[13px] md:text-base leading-[18px] md:leading-5 text-center">
          <span className="sheba-line">ওমানের কাজের খবর এবং সব কিছু জানতে</span>
          <span className="sheba-line sheba-line-2">ডাউনলোড করুন হ্যালো প্রবাস সেবা</span>
        </span>
        <span className="shrink-0 rounded-md bg-[#0078FF] text-white font-bold text-[12px] md:text-sm px-2.5 md:px-4 py-1.5">ডাউনলোড</span>
      </a>
    </div>
  );
}
