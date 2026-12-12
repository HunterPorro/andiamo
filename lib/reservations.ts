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
