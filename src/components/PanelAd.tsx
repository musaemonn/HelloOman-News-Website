import type { Ad } from "@/lib/site";

/** A banner made or changed in the admin panel. Same slim shape as the built-in ones. */
export default function PanelAd({ name, ad }: { name: string; ad: Ad }) {
  return (
    <div className="container mx-auto px-4 my-4">
      <a href={ad.link} target="_blank" rel="noopener sponsored" aria-label={`${name}: ${ad.line1}`} style={{ background: ad.bg, color: ad.ink }}
        className="relative flex items-center gap-2 md:gap-3 w-full max-w-[640px] mx-auto h-[62px] md:h-[70px] rounded-lg border border-slate-200 px-2.5 md:px-4 overflow-hidden">
        <span className="absolute right-1 top-0 text-[8px] leading-3 opacity-60 z-10">Ad</span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {ad.logo && <img src={ad.logo} alt="" loading="lazy" className="h-9 md:h-12 w-auto max-w-[32%] object-contain shrink-0" />}
        <span className="relative flex-1 h-11 min-w-0 font-bold text-center text-[12.5px] md:text-base leading-[19px] md:leading-6">
          {ad.line2 ? <><span className="sheba-line"><span>{ad.line1}</span></span><span className="sheba-line sheba-line-2"><span>{ad.line2}</span></span></>
            : <span className="absolute inset-0 flex items-center justify-center"><span>{ad.line1}</span></span>}
        </span>
        {ad.button && <span style={{ background: ad.btn, color: ad.btnInk }} className="shrink-0 rounded-md font-bold text-[12px] md:text-sm px-2.5 md:px-4 py-1.5 whitespace-nowrap">{ad.button}</span>}
      </a>
    </div>
  );
}
