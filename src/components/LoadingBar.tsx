"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/** A thin line at the top from the tap on a link until the next page is ready. The current page stays visible. */
export default function LoadingBar() {
  const here = `${usePathname()}?${useSearchParams()}`;
  const [from, setFrom] = useState<string | null>(null); // the page where the tap happened

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || !a.getAttribute("href") || a.hasAttribute("download") || (a.target && a.target !== "_self")) return;
      const to = new URL(a.href), now = window.location;
      if (to.origin !== now.origin || (to.pathname === now.pathname && to.search === now.search)) return;
      setFrom(here);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [here]);

  useEffect(() => {
    if (from === null) return;
    const t = setTimeout(() => setFrom(null), 15_000); // never stay forever, e.g. when the network drops
    return () => clearTimeout(t);
  }, [from]);

  if (from !== null && from !== here) setFrom(null); // arrived
  if (from !== here) return null;
  return <div role="progressbar" aria-label="লোড হচ্ছে" className="fixed top-0 left-0 z-[100] h-1 w-full overflow-hidden"><div className="loading-bar h-full bg-brand" /></div>;
}
