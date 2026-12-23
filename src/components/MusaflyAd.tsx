/** Banner for MusaFly travel agency. Same slim shape as the Roky World banner. */
export default function MusaflyAd() {
  return (
    <div className="container mx-auto px-4 my-4">
      <a href="https://musafly.com" target="_blank" rel="noopener sponsored" aria-label="MusaFly, এয়ার টিকিট, ভিসা ও উমরাহ, musafly.com"
        className="relative flex items-center gap-2 md:gap-4 w-full max-w-[640px] mx-auto h-[62px] md:h-[70px] rounded-lg bg-[#000348] pl-2.5 pr-2 md:px-4 overflow-hidden">
        <span className="absolute right-1 top-0 text-[8px] leading-3 text-slate-300 z-10">Ad</span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/ads/musafly-logo.webp" alt="MusaFly" width={422} height={140} loading="lazy" className="h-9 md:h-12 w-auto shrink-0" />
        <span className="relative flex-1 h-11 min-w-0 font-bold text-center text-white text-[12.5px] md:text-base leading-[19px] md:leading-6">
          <span className="sheba-line"><span>ওমান ও বাংলাদেশের<br /><b className="text-[#FFB403]">এয়ার টিকিট</b></span></span>
          <span className="sheba-line sheba-line-2"><span>ভিসা, উমরাহ<br />ও হোটেল বুকিং</span></span>
        </span>
        <span className="shrink-0 rounded-md bg-[#FFB403] text-[#000348] font-bold text-[12px] md:text-sm px-2.5 md:px-4 py-1.5">টিকিট নিন</span>
      </a>
    </div>
  );
}
