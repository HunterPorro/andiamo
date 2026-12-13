"use client";

import { avatarColor } from "@/lib/palette";

export function Avatar({ name }: { name: string }) {
  return (
    <span className="avatar" style={{ background: avatarColor(name) }} title={name}>
      {name.slice(0, 1)}
    </span>
  );
}
