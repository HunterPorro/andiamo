import { midpoint, money, type Cost } from "@/lib/logic";

type Row = { id: string; name: string; cost: Cost };

/**
 * Every destination as a range on one axis, against the band the whole group can spend.
 * Rows are the same buttons as the cards, so picking here picks there.
 */
export function PriceLadder({
  rows,
  floor,
  ceiling,
  selected,
  onSelect,
}: {
  rows: Row[];
  floor: number | null;
  ceiling: number | null;
  selected: string;
  onSelect: (id: string) => void;
}) {
  const scale = ladderScale(rows);
  const span = scale.high - scale.low || 1;
  const f = (n: number) => Math.min(1, Math.max(0, (n - scale.low) / span));
  const x = (n: number) => `${f(n) * 100}%`;
  const fits = ceiling == null ? null : rows.filter((r) => midpoint(r.cost.total) <= ceiling).length;
  return (
    <figure className="ladder">
      <figcaption>
        {fits == null
          ? "Each line runs from a careful version of the trip to a looser one. The dot is the middle."
          : `${fits} of ${rows.length} fit the group’s limit of ${money(ceiling!)} a person at the middle of their range.`}
      </figcaption>
      <div className="ladder-plot">
        {floor != null && ceiling != null && (
          <div className="ladder-band" style={{ ["--a" as string]: f(floor), ["--b" as string]: f(ceiling) }} aria-hidden>
            <span>Everyone can do this</span>
          </div>
        )}
        <ol>
          {rows.map((row, index) => {
            const mid = midpoint(row.cost.total);
            const over = ceiling != null && mid > ceiling;
            return (
              <li key={row.id} style={{ ["--i" as string]: index }}>
                <button
                  type="button"
                  aria-pressed={row.id === selected}
                  className={over ? "over" : "fits"}
                  onClick={() => onSelect(row.id)}
                  aria-label={`${row.name}, ${money(row.cost.total.lo)} to ${money(row.cost.total.hi)}, about ${money(mid)}${over ? ", over the limit" : ""}`}
                >
                  <span className="ladder-name">{row.name}</span>
                  <span className="ladder-track" aria-hidden>
                    <i
                      className="ladder-range"
                      style={{ left: x(row.cost.total.lo), width: `calc(${x(row.cost.total.hi)} - ${x(row.cost.total.lo)})` }}
                    />
                    <i className="ladder-dot" style={{ left: x(mid) }} />
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <div className="ladder-axis" aria-hidden>
          {scale.ticks.map((t) => (
            <span key={t} className={t % 1000 ? "half" : undefined} style={{ ["--a" as string]: f(t) }}>
              {money(t)}
            </span>
          ))}
        </div>
      </div>
    </figure>
  );
}

/** Tight ends at the nearest $250, labels on round thousands or halves. */
export function ladderScale(rows: Row[]) {
  const low = Math.floor(Math.min(...rows.map((r) => r.cost.total.lo)) / 250) * 250;
  const high = Math.max(low + 500, Math.ceil(Math.max(...rows.map((r) => r.cost.total.hi)) / 250) * 250);
  const step = high - low > 3000 ? 1000 : 500;
  const ticks: number[] = [];
  for (let n = Math.ceil(low / step) * step; n <= high; n += step) if (n > low + step * 0.2) ticks.push(n);
  return { low, high, ticks };
}
