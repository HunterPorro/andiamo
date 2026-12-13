"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";

type Place = { top: number; left: number; width: number; up: boolean };

/**
 * Anchored popover rendered in a portal so it never gets clipped by a card
 * and never sits inside a <label> (which would forward clicks back to the trigger).
 * On narrow screens the CSS turns it into a bottom sheet.
 */
export function Popover({
  open,
  anchor,
  onClose,
  label,
  minWidth = 0,
  width: fixed,
  className = "",
  children,
}: {
  open: boolean;
  anchor: RefObject<HTMLElement | null>;
  onClose: (refocus: boolean) => void;
  label: string;
  minWidth?: number;
  /** A set width instead of matching the trigger, for content like a calendar. */
  width?: number;
  className?: string;
  children: ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const measure = useCallback(() => {
    const el = anchor.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const h = panel.current?.offsetHeight ?? 320;
    const below = window.innerHeight - r.bottom;
    const up = below < h + 16 && r.top > below;
    const width = fixed ?? Math.max(r.width, minWidth);
    const left = Math.min(Math.max(8, r.left), window.innerWidth - width - 8);
    setPlace({ top: up ? Math.max(8, r.top - 6 - h) : r.bottom + 6, left, width, up });
  }, [anchor, minWidth, fixed]);

  useLayoutEffect(() => {
    if (!open) return;
    measure();
    const again = () => measure();
    window.addEventListener("resize", again);
    window.addEventListener("scroll", again, true);
    return () => {
      window.removeEventListener("resize", again);
      window.removeEventListener("scroll", again, true);
    };
  }, [open, measure]);

  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      const t = e.target as Node;
      if (panel.current?.contains(t) || anchor.current?.contains(t)) return;
      onClose(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose(true);
      }
    };
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open, onClose, anchor]);

  if (!open || !mounted) return null;
  return createPortal(
    <>
      <div className="pop-scrim" aria-hidden="true" onPointerDown={() => onClose(false)} />
      <div
        ref={panel}
        role="dialog"
        aria-label={label}
        className={`pop ${place?.up ? "up" : ""} ${className}`}
        style={
          place
            ? ({
                "--top": `${place.top}px`,
                "--left": `${place.left}px`,
                "--minw": `${place.width}px`,
                "--maxw": `${place.width}px`,
              } as React.CSSProperties)
            : { visibility: "hidden" }
        }
      >
        <div className="pop-sheet-head">
          <strong>{label}</strong>
          <button type="button" className="textbtn" onClick={() => onClose(true)}>
            Done
          </button>
        </div>
        {children}
      </div>
    </>,
    document.body,
  );
}
