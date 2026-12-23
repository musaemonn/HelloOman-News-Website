"use client";

import { useEffect } from "react";

/** iPhone browsers ignore "user-scalable=no", so the pinch is stopped here too. */
export default function NoZoom() {
  useEffect(() => {
    const stop = (e: Event) => e.preventDefault();
    const pinch = (e: TouchEvent) => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); };
    document.addEventListener("gesturestart", stop, { passive: false });
    document.addEventListener("touchmove", pinch, { passive: false });
    return () => { document.removeEventListener("gesturestart", stop); document.removeEventListener("touchmove", pinch); };
  }, []);
  return null;
}
