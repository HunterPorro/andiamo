"use client";

import Image from "next/image";
import { cityById } from "@/lib/catalog";
import { weatherLine } from "@/lib/climate";
import { useRef, useState } from "react";
import { buildDayCards, nextSlot, SLOT_LABEL, slotNames, type SlotName } from "@/lib/days";
import type { PlanItem, Reservation } from "@/lib/types";
import { RESERVATION_LABEL, reservationsOn, stayClash } from "@/lib/reservations";
import type { PlanStop } from "@/lib/logic";
import { ModeGlyph, legMode } from "@/components/explore/RouteStrip";

export function DayBoard({
  stops,
  start,
  homeNote,
  items,
  reservations = [],
  onMoveStop,
  onMoveItem,
  onRemoveItem,
}: {
  stops: PlanStop[];
  start: string;
  homeNote: string;
  items: PlanItem[];
  /** Bookings show on every day they cover, so a gap in the stays is easy to spot. */
  reservations?: Reservation[];
  onMoveStop?: (from: number, to: number) => void;
  onMoveItem?: (id: string, date: string, slot: SlotName) => void;
  onRemoveItem?: (id: string) => void;
}) {
  const days = buildDayCards(stops, start, homeNote);
  const drag = useRef<{ type: "day"; stop: number } | { type: "item"; id: string } | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const editable = Boolean(onMoveStop || onMoveItem);

  return (
    <div className="day-board" id="day-board">
      {days.map((day) => (
        <div key={day.date}>
          {day.transfer && (
            <article className={`transfer ${legMode(day.transfer.mode)}`}>
              <i className="leg-mark" aria-hidden>
                <ModeGlyph mode={legMode(day.transfer.mode)} />
              </i>
              <div>
                <p className="transfer-head">
                  <strong>
                    {day.transfer.fromName} to {day.transfer.toName}
                  </strong>
                  <span>
                    {day.transfer.mode}, {day.transfer.cost} per person
                  </span>
                </p>
                <p className="transfer-time">{day.transfer.time}</p>
                <p className="fine">{day.transfer.tip}</p>
              </div>
            </article>
          )}
          <article
            className={over === day.date ? "daycard day-rich over" : "daycard day-rich"}
            draggable={editable && day.stopIndex >= 0}
            onDragStart={(event) => {
              if (day.stopIndex < 0) return;
              drag.current = { type: "day", stop: day.stopIndex };
              event.dataTransfer.setData("text/plain", day.city);
              event.dataTransfer.effectAllowed = "move";
            }}
            onDragOver={(event) => {
              if (!editable) return;
              event.preventDefault();
              setOver(day.date);
            }}
            onDragLeave={() => setOver(null)}
            onDrop={(event) => {
              event.preventDefault();
              setOver(null);
              const current = drag.current;
              drag.current = null;
              if (!current) return;
              if (current.type === "day" && onMoveStop && day.stopIndex >= 0 && current.stop !== day.stopIndex)
                onMoveStop(current.stop, day.stopIndex);
              if (current.type === "item" && onMoveItem) onMoveItem(current.id, day.date, "morning");
            }}
          >
            <div className="split">
              <div className="day-head">
                {day.cityId && cityById(day.cityId)?.image && (
                  <span className={cityById(day.cityId)?.country === "Greece" ? "day-thumb greece" : "day-thumb italy"}>
                    <Image src={cityById(day.cityId)!.image} alt="" width={112} height={112} />
                  </span>
                )}
                <div>
                  <p className="kicker">{day.label}</p>
                  <h3>{day.city}</h3>
                  {weatherLine(day.cityId) && <p className="day-weather">{weatherLine(day.cityId)}</p>}
                </div>
              </div>
              {editable && day.stopIndex >= 0 && (
                <div className="stop-move">
                  <button
                    type="button"
                    aria-label={`Move ${day.city} earlier`}
                    disabled={day.stopIndex === 0}
                    onClick={() => onMoveStop?.(day.stopIndex, day.stopIndex - 1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${day.city} later`}
                    disabled={day.stopIndex >= stops.length - 1}
                    onClick={() => onMoveStop?.(day.stopIndex, day.stopIndex + 1)}
                  >
                    ↓
                  </button>
                </div>
              )}
            </div>
            {reservationsOn(reservations, day.date).length > 0 && (
              <ul className="day-booked" aria-label="Booked">
                {reservationsOn(reservations, day.date).map((row) =>
                  stayClash(row, day.city) ? (
                    <li key={row.id} data-kind={row.kind} data-clash="">
                      <span>{RESERVATION_LABEL[row.kind]}</span> {row.title} is booked in {row.city}, but the plan has this night in{" "}
                      {day.city}
                    </li>
                  ) : (
                    <li key={row.id} data-kind={row.kind}>
                      <span>{RESERVATION_LABEL[row.kind]}</span> {row.title}
                    </li>
                  ),
                )}
              </ul>
            )}
            <div className="day-slots">
              {slotNames().map((slot) => {
                const mine = items.filter((item) => item.date === day.date && item.slot === slot);
                return (
                  <div
                    key={slot}
                    className="slot"
                    onDragOver={(event) => {
                      if (drag.current?.type === "item") event.preventDefault();
                    }}
                    onDrop={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      const current = drag.current;
                      drag.current = null;
                      if (current?.type === "item") onMoveItem?.(current.id, day.date, slot);
                    }}
                  >
                    <p className="kicker">{SLOT_LABEL[slot]}</p>
                    <p>{day.slots[slot]}</p>
                    {mine.map((item) => (
                      <div key={item.id} className="slot-item">
                        <button
                          type="button"
                          className="grip"
                          draggable
                          aria-label={`Drag ${item.title}`}
                          onDragStart={(event) => {
                            drag.current = { type: "item", id: item.id };
                            event.stopPropagation();
                            event.dataTransfer.setData("text/plain", item.title);
                            event.dataTransfer.effectAllowed = "move";
                          }}
                        >
                          ⋮⋮
                        </button>
                        <span>{item.title}</span>
                        {onMoveItem && (
                          <button
                            type="button"
                            className="textbtn"
                            aria-label={`Move ${item.title} to the next slot`}
                            onClick={() => {
                              const next = nextSlot(days, day.date, slot);
                              if (next) onMoveItem(item.id, next.date, next.slot);
                            }}
                          >
                            Next
                          </button>
                        )}
                        {onRemoveItem && (
                          <button
                            type="button"
                            className="textbtn"
                            aria-label={`Remove ${item.title}`}
                            onClick={() => onRemoveItem(item.id)}
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </article>
        </div>
      ))}
      {!days.length && (
        <div className="empty">
          <strong>No days yet.</strong>
          <p>The day-by-day shows up once the plan has cities.</p>
        </div>
      )}
    </div>
  );
}
