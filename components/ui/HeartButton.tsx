"use client";

import { useState } from "react";

export function HeartButton({
  on,
  count,
  names,
  label,
  onClick,
}: {
  on: boolean;
  count: number;
  names: string[];
  label?: string;
  onClick: () => void;
}) {
  const [pop, setPop] = useState(false);
  return (
    <button
      className={`${on ? "heart on" : "heart"}${pop ? " pop" : ""}`}
      type="button"
      onClick={() => {
        setPop(true);
        window.setTimeout(() => setPop(false), 420);
        onClick();
      }}
    >
      {on ? "♥" : "♡"} {count}
      {label ? ` ${label}` : ""}
      {names.length > 0 && <span className="who">{names.join(", ")}</span>}
    </button>
  );
}
