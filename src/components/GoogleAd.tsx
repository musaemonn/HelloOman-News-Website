"use client";

import { useEffect } from "react";
import { useSite } from "./SiteProvider";

interface GoogleAdProps {
  adSlot?: string;
  adFormat?: "auto" | "rectangle" | "horizontal" | "vertical";
  fullWidthResponsive?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export default function GoogleAd({
  adSlot,
  adFormat = "auto",
  fullWidthResponsive = true,
  className = "",
  style,
}: GoogleAdProps) {
  const { google } = useSite(); // switched on or off in the admin panel
  const clientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID || "";
  const slotId = adSlot || process.env.NEXT_PUBLIC_ADSENSE_SLOT_ID || "";

  useEffect(() => {
    try {
      if (google && typeof window !== "undefined" && clientId && clientId !== "ca-pub-0000000000000000") {
        // @ts-expect-error adsbygoogle is defined by Google AdSense script
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      }
    } catch (e) {
      console.error("AdSense push error:", e);
    }
  }, [google, clientId, slotId]);

  const hasValidClient = clientId && clientId !== "ca-pub-0000000000000000";

  // Until AdSense is approved, show nothing instead of an empty box.
  if (!google || !hasValidClient || !slotId) return null;

  return (
    <div className={`overflow-hidden text-center my-4 ${className}`}>
      <span className="text-[10px] tracking-wider text-slate-400 dark:text-slate-500 uppercase block mb-1">
        বিজ্ঞাপন / Advertisement
      </span>

      <ins
          className="adsbygoogle"
          style={style || { display: "block" }}
          data-ad-client={clientId}
          data-ad-slot={slotId}
          data-ad-format={adFormat}
          data-full-width-responsive={fullWidthResponsive ? "true" : "false"}
        />
    </div>
  );
}
