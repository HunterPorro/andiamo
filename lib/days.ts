import { cityById, legBetween } from "./catalog";
import { addDays, pretty, type PlanStop } from "./logic";

export type SlotName = "morning" | "afternoon" | "evening";

export type TransferLeg = {
  mode: string;
  time: string;
  cost: string;
  tip: string;
  fromName: string;
  toName: string;
};

export type DayCard = {
  date: string;
  label: string;
  cityId: string | null;
  city: string;
  stopIndex: number;
  slots: Record<SlotName, string>;
  transfer: TransferLeg | null;
};

const SLOTS: SlotName[] = ["morning", "afternoon", "evening"];
export const SLOT_LABEL: Record<SlotName, string> = { morning: "Morning", afternoon: "Afternoon", evening: "Evening" };

export function slotNames() {
  return SLOTS;
}

export function buildDayCards(stops: PlanStop[], start: string, homeNote = "Fly home."): DayCard[] {
  const days: DayCard[] = [];
  let date = start;
  let n = 1;
  stops.forEach((stop, stopIndex) => {
    const city = stop.cityId ? cityById(stop.cityId) : null;
    const prev = stopIndex > 0 ? stops[stopIndex - 1] : null;
    const raw = city && prev?.cityId ? legBetween(prev.cityId, city.id) : null;
    const transfer: TransferLeg | null = raw
      ? {
          mode: raw.mode,
          time: raw.time,
          cost: raw.cost,
          tip: raw.tip,
          fromName: prev?.name || "the last city",
          toName: stop.name,
        }
      : null;
    for (let night = 0; night < stop.nights; night += 1) {
      days.push({
        date,
        label: `Day ${n}, ${pretty(date)}`,
        cityId: stop.cityId,
        city: stop.name,
        stopIndex,
        slots: slotsFor(
          city?.name || stop.name,
          city?.blurb || stop.detail,
          city?.activities || [],
          night,
          night === 0 && Boolean(transfer),
        ),
        transfer: night === 0 ? transfer : null,
      });
      date = addDays(date, 1);
      n += 1;
    }
  });
  if (stops.length) {
    days.push({
      date,
      label: `Day ${n}, ${pretty(date)}`,
      cityId: null,
      city: "Fly home",
      stopIndex: -1,
      slots: {
        morning: "Leave for the airport with time to spare.",
        afternoon: homeNote,
        evening: "In the air.",
      },
      transfer: null,
    });
  }
  return days;
}

function slotsFor(
  name: string,
  blurb: string,
  activities: { kind: string; name: string; note: string }[],
  night: number,
  travelMorning: boolean,
) {
  const see = activities.filter((act) => act.kind !== "eat");
  const eat = activities.find((act) => act.kind === "eat");
  if (night > 0) {
    const later = see[night];
    const morning =
      later && later.name !== see[0]?.name
        ? `${later.name}. ${later.note}`
        : `A different morning in ${name}. Yesterday's ticket stays off today's plan.`;
    return {
      morning,
      afternoon: `Free afternoon in ${name}. Leave yesterday's site off today's plan.`,
      evening: `Dinner in another part of ${name}.`,
    };
  }
  const first = see[0];
  const morning = travelMorning ? `Travel in the morning, then settle in ${name}.` : `Arrive in ${name}. ${blurb}`;
  const afternoon = first ? `${first.name}. ${first.note}` : blurb;
  const evening = eat ? `${eat.name}. ${eat.note}` : "Dinner near where you are sleeping.";
  return { morning, afternoon, evening };
}

export function nextSlot(days: DayCard[], date: string, slot: SlotName): { date: string; slot: SlotName } | null {
  const index = days.findIndex((day) => day.date === date);
  if (index < 0) return null;
  const slotIndex = SLOTS.indexOf(slot);
  if (slotIndex < SLOTS.length - 1) return { date, slot: SLOTS[slotIndex + 1] };
  const next = days[index + 1];
  return next ? { date: next.date, slot: "morning" } : null;
}
