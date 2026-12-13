import type { Arrival, Member } from "./types";

/** Two people landing at the same airport this close together can wait for each other. */
export const MEETUP_WINDOW_MINUTES = 90;

/** Minutes since the epoch for a local "YYYY-MM-DDTHH:MM". Every arrival is in the airport's own time. */
export function localMinutes(stamp: string) {
  const [date, time = "00:00"] = stamp.split("T");
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  return Date.UTC(y, m - 1, d, hh, mm) / 60000;
}

export function clock(stamp: string) {
  const [hh, mm] = (stamp.split("T")[1] || "00:00").split(":").map(Number);
  const suffix = hh < 12 ? "AM" : "PM";
  const hour = hh % 12 || 12;
  return `${hour}:${String(mm).padStart(2, "0")} ${suffix}`;
}

export function waitLabel(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export type Meetup = {
  airport: string;
  /** Arrivals in landing order. */
  arrivals: Arrival[];
  /** How long the first person waits for the last one. */
  waitMinutes: number;
};

export type ArrivalBoard = {
  /** Everyone who has added a flight, in landing order. */
  landing: Arrival[];
  /** People landing close enough together to meet at the airport. */
  meetups: Meetup[];
  /** People who land on their own, with nobody else inside the window. */
  solo: Arrival[];
  /** Members who have not added a flight yet. */
  missing: Member[];
};

export function arrivalBoard(members: Member[], arrivals: Arrival[]): ArrivalBoard {
  const known = new Set(members.map((member) => member.id));
  const landing = arrivals
    .filter((arrival) => known.has(arrival.memberId))
    .sort((a, b) => a.arriveAt.localeCompare(b.arriveAt) || a.memberId.localeCompare(b.memberId));

  const byAirport = new Map<string, Arrival[]>();
  for (const arrival of landing) byAirport.set(arrival.airport, [...(byAirport.get(arrival.airport) || []), arrival]);

  const meetups: Meetup[] = [];
  const solo: Arrival[] = [];
  for (const [airport, rows] of byAirport) {
    let group: Arrival[] = [];
    const close = () => {
      if (group.length > 1) {
        const waitMinutes = localMinutes(group[group.length - 1].arriveAt) - localMinutes(group[0].arriveAt);
        meetups.push({ airport, arrivals: group, waitMinutes });
      } else if (group.length === 1) solo.push(group[0]);
      group = [];
    };
    for (const row of rows) {
      // Measure from the first person in the group: they are the one doing the waiting.
      if (group.length && localMinutes(row.arriveAt) - localMinutes(group[0].arriveAt) > MEETUP_WINDOW_MINUTES) close();
      group.push(row);
    }
    close();
  }

  meetups.sort((a, b) => a.arrivals[0].arriveAt.localeCompare(b.arrivals[0].arriveAt));
  solo.sort((a, b) => a.arriveAt.localeCompare(b.arriveAt));
  const landed = new Set(landing.map((arrival) => arrival.memberId));
  return { landing, meetups, solo, missing: members.filter((member) => !landed.has(member.id)) };
}
