"use client";

import { useEffect } from "react";

/**
 * Marks any image that failed to load, so CSS can swap the browser's broken-image box and alt
 * text for a quiet tint. Hotlinked photos do go missing; the layout shouldn't show it.
 */
export function ImageFallback() {
  useEffect(() => {
    const mark = (img: HTMLImageElement) => img.setAttribute("data-broken", "");
    for (const img of Array.from(document.images)) {
      if (img.complete && img.naturalWidth === 0 && img.src) mark(img);
    }
    const onError = (event: Event) => {
      if (event.target instanceof HTMLImageElement) mark(event.target);
    };
    const onLoad = (event: Event) => {
      if (event.target instanceof HTMLImageElement) event.target.removeAttribute("data-broken");
    };
    document.addEventListener("error", onError, true);
    document.addEventListener("load", onLoad, true);
    return () => {
      document.removeEventListener("error", onError, true);
      document.removeEventListener("load", onLoad, true);
    };
  }, []);
  return null;
}
