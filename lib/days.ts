import { cityById, legBetween } from "./catalog";
import { GUIDE } from "./guide";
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
    const plan = slotsFor(
      stop.cityId,
      city?.name || stop.name,
      city?.blurb || stop.detail,
      city?.activities || [],
      stop.nights,
      Boolean(transfer),
    );
    for (let night = 0; night < stop.nights; night += 1) {
      days.push({
        date,
        label: `Day ${n}, ${pretty(date)}`,
        cityId: stop.cityId,
        city: stop.name,
        stopIndex,
        slots: plan[night],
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
      slots: homeSlots(homeNote),
      transfer: null,
    });
  }
  return days;
}

type Pick = { kind: string; name: string; note: string; duration: string; when: "morning" | "day" | "lunch" | "evening" | "full" };

const EVENING = /evening|sunset|dinner|night out|after the heat|end of the day|before dinner|tavern/i;
const MORNING = /opening|morning|start early|go early/i;

function whenFor(kind: string, name: string, note: string, duration: string): Pick["when"] {
  if (duration === "Full day") return "full";
  if (duration === "Evening" || duration === "One night") return "evening";
  if (/lunch/i.test(name + note) && kind.toLowerCase() === "eat") return "lunch";
  if (EVENING.test(name) || (kind.toLowerCase() === "eat" && !/lunch/i.test(name))) return "evening";
  if (EVENING.test(note) && !MORNING.test(note)) return "evening";
  if (MORNING.test(note)) return "morning";
  return "day";
}

// The guide's spots carry durations and better notes; the catalog fills in cities without a guide.
function picksFor(cityId: string | null, activities: { kind: string; name: string; note: string }[]): Pick[] {
  const guide = cityId ? GUIDE[cityId] : undefined;
  const raw = guide
    ? [...guide.spots, ...guide.food].map((spot) => ({ kind: spot.kind, name: spot.name, note: spot.note, duration: spot.duration }))
    : activities.map((act) => ({ kind: act.kind, name: act.name, note: act.note, duration: "" }));
  return raw.map((item) => ({ ...item, when: whenFor(item.kind, item.name, item.note, item.duration) }));
}

function lineFor(pick: Pick, slot: SlotName) {
  // A morning sight that lands in the afternoon keeps its name and length, not advice about opening time.
  if (slot !== "morning" && pick.when === "morning") return pick.duration ? `${pick.name}. About ${pick.duration}.` : `${pick.name}.`;
  return `${pick.name}. ${pick.note}`;
}

const SPARE: Record<SlotName, ((name: string) => string)[]> = {
  morning: [
    (name) => `Slow morning in ${name}. Coffee near where you are staying, nothing booked.`,
    (name) => `A walk with no ticket. ${name} is easier to like before it gets hot.`,
  ],
  afternoon: [
    () => "Nothing booked. A good afternoon for the group to split up and meet for dinner.",
    () => "Rest through the heat. Everyone picks their own thing, or nothing.",
  ],
  evening: [
    () => "Dinner near where you are sleeping. Ask the host where they eat.",
    (name) => `A long dinner somewhere in ${name} that nobody researched.`,
  ],
};

// A morning ferry before the flight is the whole day, so it goes first.
function homeSlots(homeNote: string): Record<SlotName, string> {
  if (/^Morning ferry/.test(homeNote)) {
    return { morning: homeNote, afternoon: "Flight home. Check-in closes about an hour before.", evening: "In the air." };
  }
  // An island hop to Athens is the morning; the long flight home leaves from there.
  if (/^Short morning flight/.test(homeNote)) {
    return { morning: homeNote, afternoon: "Connect in Athens for the flight home.", evening: "In the air." };
  }
  return { morning: "Leave for the airport with time to spare.", afternoon: homeNote, evening: "In the air." };
}

function slotsFor(
  cityId: string | null,
  name: string,
  blurb: string,
  activities: { kind: string; name: string; note: string }[],
  nights: number,
  travelMorning: boolean,
) {
  const left = picksFor(cityId, activities);
  const take = (...whens: Pick["when"][]) => {
    for (const when of whens) {
      const index = left.findIndex((pick) => pick.when === when);
      if (index >= 0) return left.splice(index, 1)[0];
    }
    return null;
  };
  const out: Record<SlotName, string>[] = [];
  for (let night = 0; night < nights; night += 1) {
    const spare = (slot: SlotName) => SPARE[slot][night % SPARE[slot].length](name);
    let morning: string;
    let afternoon: string;
    if (night === 0) {
      morning = travelMorning ? `Travel in the morning, then settle in ${name}.` : `Arrive in ${name}. ${blurb}`;
      const pick = take("day", "morning", "lunch");
      afternoon = pick ? lineFor(pick, "afternoon") : blurb;
    } else {
      const full = take("full");
      if (full) {
        morning = lineFor(full, "morning");
        afternoon = "The rest of the day goes to it. Pack water and lunch.";
      } else {
        const first = take("morning", "day");
        morning = first ? lineFor(first, "morning") : spare("morning");
        const second = take("lunch", "day", "morning");
        afternoon = second ? lineFor(second, "afternoon") : spare("afternoon");
      }
    }
    const late = take("evening");
    let evening = late ? lineFor(late, "evening") : spare("evening");
    // A walk at sunset still needs dinner after it, if the guide has one left.
    if (late && !/eat/i.test(late.kind)) {
      const dinner = left.findIndex((pick) => /eat/i.test(pick.kind) && pick.when === "evening");
      if (dinner >= 0) evening += ` Dinner after: ${left.splice(dinner, 1)[0].name}.`;
    }
    out.push({ morning, afternoon, evening });
  }
  return out;
}

export function nextSlot(days: DayCard[], date: string, slot: SlotName): { date: string; slot: SlotName } | null {
  const index = days.findIndex((day) => day.date === date);
  if (index < 0) return null;
  const slotIndex = SLOTS.indexOf(slot);
  if (slotIndex < SLOTS.length - 1) return { date, slot: SLOTS[slotIndex + 1] };
  const next = days[index + 1];
  return next ? { date: next.date, slot: "morning" } : null;
}
