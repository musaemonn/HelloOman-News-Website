/** Paid banner: Roky World, mobile accessories in Oman. Same slim shape as the Sheba banner. */
export default function RokyAd() {
  return (
    <div className="container mx-auto px-4 my-4">
      <a href="https://wa.me/96891644415" target="_blank" rel="noopener sponsored" aria-label="Roky World, ওমানে বাংলাদেশি মোবাইল এক্সেসরিজ ব্র্যান্ড, WhatsApp 9164 4415"
        className="relative flex items-center gap-2 md:gap-3 w-full max-w-[640px] mx-auto h-[62px] md:h-[70px] rounded-lg border border-red-200 bg-white pl-2 pr-2 overflow-hidden">
        <span className="absolute right-1 top-0 text-[8px] leading-3 text-slate-500 z-10">Ad</span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/ads/roky-logo.webp" alt="Roky World" width={316} height={100} loading="lazy" className="h-8 md:h-11 w-auto shrink-0" />
        <span className="relative flex-1 h-11 min-w-0 font-bold text-center text-[#0B1B5C] text-[12.5px] md:text-base leading-[19px] md:leading-6">
          <span className="sheba-line"><span>ওমানে বাংলাদেশি নিজস্ব ব্র্যান্ড<br />মোবাইল এক্সেসরিজ</span></span>
          <span className="sheba-line sheba-line-2"><span>কিনতে যোগাযোগ করুন<br /><b className="text-[#C8000B] whitespace-nowrap">9164 4415, 9077 2737</b></span></span>
        </span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/ads/roky-products.webp" alt="" width={352} height={220} loading="lazy" className="hidden sm:block h-full w-auto shrink-0 roky-move" />
        <span className="shrink-0 rounded-md bg-[#C8000B] text-white font-bold text-[12px] md:text-sm px-2.5 md:px-4 py-1.5">WhatsApp</span>
      </a>
    </div>
  );
}
