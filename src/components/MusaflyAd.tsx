/** Banner for MusaFly travel agency. Same slim shape as the Roky World banner. Opens MusaFly WhatsApp. */
export default function MusaflyAd() {
  return (
    <div className="container mx-auto px-4 my-4">
      <a href="https://wa.me/8801577512189?text=%E0%A6%86%E0%A6%B8%E0%A6%B8%E0%A6%BE%E0%A6%B2%E0%A6%BE%E0%A6%AE%E0%A7%81%20%E0%A6%86%E0%A6%B2%E0%A6%BE%E0%A6%87%E0%A6%95%E0%A7%81%E0%A6%AE%2C%20%E0%A6%B9%E0%A7%8D%E0%A6%AF%E0%A6%BE%E0%A6%B2%E0%A7%8B%20%E0%A6%AA%E0%A7%8D%E0%A6%B0%E0%A6%AC%E0%A6%BE%E0%A6%B8%20%E0%A6%A5%E0%A7%87%E0%A6%95%E0%A7%87%20%E0%A6%A6%E0%A7%87%E0%A6%96%E0%A7%87%20%E0%A6%AE%E0%A7%87%E0%A6%B8%E0%A7%87%E0%A6%9C%20%E0%A6%95%E0%A6%B0%E0%A6%9B%E0%A6%BF%E0%A5%A4%20%E0%A6%9F%E0%A6%BF%E0%A6%95%E0%A6%BF%E0%A6%9F/%E0%A6%AD%E0%A6%BF%E0%A6%B8%E0%A6%BE%20%E0%A6%B8%E0%A6%AE%E0%A7%8D%E0%A6%AA%E0%A6%B0%E0%A7%8D%E0%A6%95%E0%A7%87%20%E0%A6%9C%E0%A6%BE%E0%A6%A8%E0%A6%A4%E0%A7%87%20%E0%A6%9A%E0%A6%BE%E0%A6%87%E0%A5%A4" target="_blank" rel="noopener sponsored" aria-label="MusaFly, এয়ার টিকিট, ভিসা ও উমরাহ, WhatsApp"
        className="relative flex items-center gap-2 md:gap-4 w-full max-w-[640px] mx-auto h-[62px] md:h-[70px] rounded-lg bg-[#000348] pl-2.5 pr-2 md:px-4 overflow-hidden">
        <span className="absolute right-1 top-0 text-[8px] leading-3 text-slate-300 z-10">Ad</span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/ads/musafly-logo.webp" alt="MusaFly" width={422} height={140} loading="lazy" className="h-9 md:h-12 w-auto shrink-0" />
        <span className="relative flex-1 h-11 min-w-0 font-bold text-center text-white text-[12.5px] md:text-base leading-[19px] md:leading-6">
          <span className="sheba-line"><span>ওমান ও বাংলাদেশের<br /><b className="text-[#FFB403]">এয়ার টিকিট</b></span></span>
          <span className="sheba-line sheba-line-2"><span>ভিসা, উমরাহ<br />ও হোটেল বুকিং</span></span>
        </span>
        <span className="shrink-0 rounded-md bg-[#FFB403] text-[#000348] font-bold text-[12px] md:text-sm px-2.5 md:px-4 py-1.5">WhatsApp</span>
      </a>
    </div>
  );
}
