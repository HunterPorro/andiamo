"use client";

import { useEffect, useState } from "react";
import { money } from "@/lib/logic";

export function CountUp({ value }: { value: number }) {
  const [n, setN] = useState(value);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setN(value);
      return;
    }
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 650);
      const eased = 1 - (1 - p) ** 3;
      setN(Math.round(value * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    setN(0);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return <>{money(n)}</>;
}

export function CountRange({ lo, hi }: { lo: number; hi: number }) {
  return (
    <>
      <CountUp value={lo} />–<CountUp value={hi} />
    </>
  );
}
