"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Popover } from "./Popover";

const DOW = ["S", "M", "T", "W", "T", "F", "S"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parse = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};
const shift = (s: string, days: number) => {
  const d = parse(s);
  d.setDate(d.getDate() + days);
  return iso(d);
};

export function formatDay(value: string) {
  if (!value) return "";
  return parse(value).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

/** Date picker with a month grid. Values stay ISO strings like the native input. */
export function DateField({
  value,
  onChange,
  min,
  max,
  ariaLabel,
  placeholder = "Pick a date",
  fallbackMonth = "2027-06-01",
  from,
}: {
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  ariaLabel?: string;
  placeholder?: string;
  fallbackMonth?: string;
  /** The start of a range (the outbound date for a return), marked on the calendar. */
  from?: string;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const start = value || (min && min > fallbackMonth ? min : fallbackMonth);
  const [focus, setFocus] = useState(start);
  const [dir, setDir] = useState<"next" | "prev" | "">("");
  const month = parse(focus);
  const y = month.getFullYear();
  const m = month.getMonth();

  const close = useCallback((refocus: boolean) => {
    setOpen(false);
    if (refocus) trigger.current?.focus();
  }, []);

  useEffect(() => {
    if (open) {
      setFocus(start);
      setDir("");
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (open) requestAnimationFrame(() => grid.current?.querySelector<HTMLElement>('[data-focus="1"]')?.focus());
  }, [open, focus]);

  const allowed = (d: string) => (!min || d >= min) && (!max || d <= max);
  const move = (next: string) => {
    if (next.slice(0, 7) !== focus.slice(0, 7)) setDir(next > focus ? "next" : "prev");
    setFocus(next);
  };
  const monthShift = (n: number) => {
    const d = new Date(y, m + n, 1);
    const day = Math.min(parse(focus).getDate(), new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate());
    move(iso(new Date(d.getFullYear(), d.getMonth(), day)));
  };
  const choose = (d: string) => {
    if (!allowed(d)) return;
    onChange(d);
    close(true);
  };

  const onKey = (e: KeyboardEvent) => {
    const map: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (e.key in map) move(shift(focus, map[e.key]));
    else if (e.key === "PageUp") monthShift(-1);
    else if (e.key === "PageDown") monthShift(1);
    else if (e.key === "Enter" || e.key === " ") choose(focus);
    else if (e.key === "Tab") {
      setOpen(false);
      trigger.current?.focus();
      return;
    } else return;
    e.preventDefault();
  };

  const firstDow = new Date(y, m, 1).getDay();
  const daysIn = new Date(y, m + 1, 0).getDate();
  const cells: (string | null)[] = [...Array(firstDow).fill(null), ...Array.from({ length: daysIn }, (_, i) => iso(new Date(y, m, i + 1)))];
  while (cells.length % 7) cells.push(null);
  const prevOk = !min || iso(new Date(y, m, 0)) >= min;
  const nextOk = !max || iso(new Date(y, m + 1, 1)) <= max;

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={`pick date ${open ? "open" : ""} ${value ? "" : "empty"}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel ? `${ariaLabel}: ${value ? formatDay(value) : placeholder}` : undefined}
        onClick={() => setOpen((o) => !o)}
      >
        <svg className="pick-cal" viewBox="0 0 18 18" aria-hidden="true">
          <rect x="1.5" y="3" width="15" height="13.5" rx="3" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M1.5 7.5h15M5.5 1.5v3M12.5 1.5v3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        <span className="pick-value">{value ? formatDay(value) : placeholder}</span>
      </button>
      <Popover open={open} anchor={trigger} onClose={close} label={ariaLabel ?? "Choose a date"} width={312} className="cal-pop">
        <div className="cal-head">
          <button type="button" className="cal-nav" aria-label="Previous month" disabled={!prevOk} onClick={() => monthShift(-1)}>
            <svg viewBox="0 0 8 12" aria-hidden="true">
              <path d="M6.5 1 1.5 6l5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <strong aria-live="polite" key={`${y}-${m}`} className={`cal-title ${dir}`}>
            {MONTHS[m]} {y}
          </strong>
          <button type="button" className="cal-nav" aria-label="Next month" disabled={!nextOk} onClick={() => monthShift(1)}>
            <svg viewBox="0 0 8 12" aria-hidden="true">
              <path
                d="M1.5 1 6.5 6l-5 5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
        <div className="cal-dow" aria-hidden="true">
          {DOW.map((d, i) => (
            <span key={i}>{d}</span>
          ))}
        </div>
        <div ref={grid} role="grid" aria-label={`${MONTHS[m]} ${y}`} className={`cal-grid ${dir}`} key={`${y}-${m}`} onKeyDown={onKey}>
          {Array.from({ length: cells.length / 7 }, (_, w) => (
            <div role="row" key={w} className="cal-row">
              {cells.slice(w * 7, w * 7 + 7).map((d, j) => {
                const i = w * 7 + j;
                return d ? (
                  <button
                    key={d}
                    type="button"
                    role="gridcell"
                    tabIndex={d === focus ? 0 : -1}
                    data-focus={d === focus ? "1" : undefined}
                    aria-selected={d === value}
                    aria-label={parse(d).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
                    disabled={!allowed(d)}
                    className={`cal-day ${d === value ? "on" : ""} ${from && d === from ? "from" : ""} ${from && value && d > from && d < value ? "span" : ""}`}
                    onClick={() => choose(d)}
                  >
                    {Number(d.slice(8))}
                  </button>
                ) : (
                  <span key={`b${i}`} role="gridcell" />
                );
              })}
            </div>
          ))}
        </div>
      </Popover>
    </>
  );
}
