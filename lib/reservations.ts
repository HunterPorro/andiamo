import { addDays } from "./logic";
import type { Reservation, ReservationKind } from "./types";

export const RESERVATION_KINDS: ReservationKind[] = ["stay", "flight", "train", "ferry", "tour", "meal", "other"];

export const RESERVATION_LABEL: Record<ReservationKind, string> = {
  stay: "Stay",
  flight: "Flight",
  train: "Train",
  ferry: "Ferry",
  tour: "Tickets or tour",
  meal: "Table",
  other: "Other",
};

/** Nights for a stay, or zero for anything that happens on a single day. */
export function nightsOf(reservation: Reservation) {
  if (!reservation.endDate) return 0;
  let nights = 0;
  for (let day = reservation.date; day < reservation.endDate; day = addDays(day, 1)) nights++;
  return nights;
}

/**
 * Bookings that touch a given day. A stay covers every night from check-in up to,
 * but not including, check-out, the way a hotel counts it.
 */
export function reservationsOn(reservations: Reservation[], date: string) {
  return reservations.filter((row) => (row.endDate ? row.date <= date && date < row.endDate : row.date === date));
}

export function sortReservations(reservations: Reservation[]) {
  return [...reservations].sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
}

/** Days in a range with no stay booked, so the group can see where it still needs a bed. */
export function unbookedNights(reservations: Reservation[], start: string, end: string) {
  const stays = reservations.filter((row) => row.kind === "stay");
  const open: string[] = [];
  for (let day = start; day < end; day = addDays(day, 1)) {
    if (!reservationsOn(stays, day).length) open.push(day);
  }
  return open;
}

/** A stay booked in one city on a night the plan puts the group somewhere else. */
export function stayClash(reservation: Reservation, planCity: string) {
  if (reservation.kind !== "stay" || !reservation.city) return false;
  const norm = (text: string) => text.trim().toLowerCase();
  return norm(reservation.city) !== norm(planCity);
}

/** Every night where a booked stay and the plan disagree, earliest first. */
export function stayClashes(reservations: Reservation[], days: { date: string; city: string }[]) {
  const out: { date: string; reservation: Reservation; planCity: string }[] = [];
  for (const day of days) {
    for (const row of reservationsOn(reservations, day.date)) {
      if (stayClash(row, day.city)) out.push({ date: day.date, reservation: row, planCity: day.city });
    }
  }
  return out;
}
