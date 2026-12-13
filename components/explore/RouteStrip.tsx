import { cityById, legBetween } from "@/lib/catalog";

/** A stop as the strip needs it. Custom stops have no catalog id, so they carry a name. */
export type StripStop = { cityId: string | null; nights: number; name?: string; key?: string };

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
export function RouteStripMini({ stops }: { stops: StripStop[] }) {
  // Written out, not drawn: a row of colored segments read as decoration to testers.
  return (
    <span className="route-mini-text">
      {stops.map((stop, index) => {
        const name = stop.name ?? (stop.cityId ? cityById(stop.cityId)?.name : undefined) ?? stop.cityId ?? "";
        return (
          <span key={stop.key ?? stop.cityId ?? stop.name}>
            {name} {index === 0 ? `${stop.nights} ${stop.nights === 1 ? "night" : "nights"}` : stop.nights}
            {index < stops.length - 1 ? ", " : ""}
          </span>
        );
      })}
    </span>
  );
}

/** One bar for the whole trip: each stop's width is its nights, with how you get between them on the seams. */
export function RouteStrip({
  stops,
  focusId,
  onFocus,
  label = "Nights in each city, in order",
}: {
  stops: StripStop[];
  focusId?: string;
  onFocus?: (cityId: string) => void;
  label?: string;
}) {
  return (
    <ol className="route-strip" aria-label={label}>
      {stops.map((stop, index) => {
        const city = stop.cityId ? cityById(stop.cityId) : undefined;
        const name = stop.name ?? city?.name ?? stop.cityId ?? "";
        const prev = index > 0 ? stops[index - 1] : null;
        const leg = prev?.cityId && stop.cityId ? legBetween(prev.cityId, stop.cityId) : null;
        const mode = leg ? legMode(leg.mode) : null;
        const greece = city?.country === "Greece";
        const label = `${name}, ${stop.nights} ${stop.nights === 1 ? "night" : "nights"}`;
        const id = stop.cityId ?? name;
        const body = (
          <>
            <strong>{name}</strong>
            <span>{stop.nights === 1 ? "1 night" : `${stop.nights} nights`}</span>
          </>
        );
        return (
          <li
            key={stop.key ?? id}
            className={greece ? "greece" : "italy"}
            data-on={focusId === id || undefined}
            style={{ flexGrow: stop.nights, ["--i" as string]: index }}
          >
            {mode && (
              <i className={`seam ${mode}`} title={leg ? `${leg.mode}, ${leg.time}` : undefined}>
                <ModeGlyph mode={mode} />
                <span className="visually-hidden">{MODE_WORD[mode]} from the last stop</span>
              </i>
            )}
            {onFocus ? (
              <button type="button" aria-label={label} aria-pressed={focusId === id} onClick={() => onFocus(id)}>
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
