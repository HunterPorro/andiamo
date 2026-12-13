"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Eases a number from its last value to the new one, so a price that changes (a different
 * stay tier, a stop added) rolls to the new figure instead of jumping. Skips the motion for
 * people who ask for less of it.
 */
export function useTween(target: number, duration = 520) {
  const [value, setValue] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = from.current;
    if (start === target) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      from.current = target;
      setValue(target);
      return;
    }
    const began = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - began) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = start + (target - start) * eased;
      from.current = next;
      setValue(t === 1 ? target : Math.round(next / 10) * 10);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);
  return value;
}
