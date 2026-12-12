import { cityById, legBetween, type RouteStop } from "@/lib/catalog";

type Mode = "train" | "ferry" | "flight";

export function legMode(text: string): Mode {
  const lower = text.toLowerCase();
  if (lower.startsWith("ferry")) return "ferry";
  if (lower.includes("flight")) return "flight";
  return "train";
}

const MODE_WORD: Record<Mode, string> = { train: "Train", ferry: "Ferry", flight: "Flight" };

export function ModeGlyph({ mode }: { mode: Mode }) {
  if (mode === "flight") {
    return (
      <svg viewBox="0 0 16 16" aria-hidden>
        <path d="M14.5 8c0-.6-.5-1-1-1H10L6.6 1.8H5.2L7 7H3.8L2.6 5.4H1.5L2.3 8l-.8 2.6h1.1L3.8 9H7l-1.8 5.2h1.4L10 9h3.5c.5 0 1-.4 1-1Z" />
      </svg>
    );
  }
  if (mode === "ferry") {
    return (
      <svg viewBox="0 0 16 16" aria-hidden>
        <path d="M5 2.5h3v2h2.5l1.5 3.5H2.5L4 4.5h1v-2Z" />
        <path d="M1.5 9h13l-1.6 3.2a1.5 1.5 0 0 1-1.3.8H4.4a1.5 1.5 0 0 1-1.3-.8L1.5 9Z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" aria-hidden>
      <path d="M4.5 1.5h7A2.5 2.5 0 0 1 14 4v6a2.5 2.5 0 0 1-2.5 2.5h-7A2.5 2.5 0 0 1 2 10V4a2.5 2.5 0 0 1 2.5-2.5Zm-.5 3V7h8V4.5H4Z" />
      <path d="M4.2 13.5h1.6L5 15H3.4l.8-1.5Zm6 0h1.6l.8 1.5H11l-.8-1.5Z" />
    </svg>
  );
}

/** A thin version for small cards: color is the country, width is the nights. */
export function RouteStripMini({ stops }: { stops: RouteStop[] }) {
  return (
    <span className="route-mini" aria-hidden>
      {stops.map((stop) => (
        <i
          key={stop.cityId}
          className={cityById(stop.cityId)?.country === "Greece" ? "greece" : "italy"}
          style={{ flexGrow: stop.nights }}
        />
      ))}
    </span>
  );
}

/** One bar for the whole trip: each stop's width is its nights, with how you get between them on the seams. */
export function RouteStrip({ stops, focusId, onFocus }: { stops: RouteStop[]; focusId?: string; onFocus?: (cityId: string) => void }) {
  return (
    <ol className="route-strip" aria-label="Nights in each city, in order">
      {stops.map((stop, index) => {
        const city = cityById(stop.cityId);
        const prev = index > 0 ? stops[index - 1] : null;
        const leg = prev ? legBetween(prev.cityId, stop.cityId) : null;
        const mode = leg ? legMode(leg.mode) : null;
        const greece = city?.country === "Greece";
        const label = `${city?.name ?? stop.cityId}, ${stop.nights} ${stop.nights === 1 ? "night" : "nights"}`;
        const body = (
          <>
            <strong>{city?.name ?? stop.cityId}</strong>
            <span>{stop.nights === 1 ? "1 night" : `${stop.nights} nights`}</span>
          </>
        );
        return (
          <li
            key={stop.cityId}
            className={greece ? "greece" : "italy"}
            data-on={focusId === stop.cityId || undefined}
            style={{ flexGrow: stop.nights, ["--i" as string]: index }}
          >
            {mode && (
              <i className={`seam ${mode}`} title={leg ? `${leg.mode}, ${leg.time}` : undefined}>
                <ModeGlyph mode={mode} />
                <span className="visually-hidden">{MODE_WORD[mode]} from the last stop</span>
              </i>
            )}
            {onFocus ? (
              <button type="button" aria-label={label} aria-pressed={focusId === stop.cityId} onClick={() => onFocus(stop.cityId)}>
                {body}
              </button>
            ) : (
              <div aria-label={label}>{body}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
