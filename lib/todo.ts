import { addDays, buildPlan, initialStops, money, pretty } from "./logic";
import { resultOpen, tally } from "./polls";
import { buildDayCards } from "./days";
import { stayClashes, unbookedNights } from "./reservations";
import type { Bundle, Member } from "./types";

export type TodoTarget = { tab: "group" | "book" | "money"; view?: "polls" | "arrivals" };

export type Todo = {
  id: string;
  /** What to do, written to the person reading it. */
  title: string;
  /** One supporting fact. */
  detail: string;
  /** ISO date it's due, when there is one. */
  due?: string;
  overdue?: boolean;
  /** True when it's yours alone rather than the group's. */
  mine: boolean;
  target: TodoTarget;
};

/**
 * Everything that's waiting, for one person, in the order it should be done: dated items by
 * date (overdue first), then the undated ones. Group-wide gaps such as nights with no bed show
 * for everyone, since anyone can fix them.
 */
function paidLine(paid: number, of: number) {
  if (!paid) return "Nobody has paid yet";
  return `${paid} of ${of} have paid`;
}

export function todosFor(bundle: Bundle, me: Member | null, today: string): Todo[] {
  const todos: Todo[] = [];

  if (me) {
    for (const pool of bundle.pools) {
      const share = pool.shares.find((row) => row.memberId === me.id);
      if (!share || share.status === "paid" || share.amount <= 0) continue;
      todos.push({
        id: `pay-${pool.id}`,
        title: `Pay your ${money(share.amount)} for ${pool.title}`,
        detail: paidLine(pool.shares.filter((row) => row.status === "paid").length, pool.shares.length),
        due: pool.due,
        overdue: pool.due < today,
        mine: true,
        target: { tab: "money" },
      });
    }

    for (const poll of bundle.polls) {
      const voted = bundle.votes.some((vote) => vote.pollId === poll.id && vote.memberId === me.id);
      const result = tally(poll, bundle.votes);
      if (voted || resultOpen(result.leader?.count || 0, bundle.members.length, poll.deadline, today)) continue;
      todos.push({
        id: `vote-${poll.id}`,
        title: `Vote: ${poll.question}`,
        detail: `${result.cast} of ${bundle.members.length} have voted`,
        due: poll.deadline,
        overdue: false,
        mine: true,
        target: { tab: "group", view: "polls" },
      });
    }

    if (!bundle.arrivals.some((row) => row.memberId === me.id)) {
      const landed = bundle.arrivals.length;
      todos.push({
        id: "arrival",
        title: "Add the flight you’re coming in on",
        detail: landed ? `${landed} of ${bundle.members.length} have added theirs` : "So the group can meet at the airport",
        mine: true,
        target: { tab: "group", view: "arrivals" },
      });
    }
  }

  if (bundle.members.length) {
    const plan = buildPlan(bundle.members, bundle.hearts, bundle.trip.route);
    const nights = initialStops(plan).reduce((sum, stop) => sum + stop.nights, 0);
    const clashes = stayClashes(bundle.reservations, buildDayCards(initialStops(plan), plan.start));
    const seen = new Set<string>();
    for (const clash of clashes) {
      if (seen.has(clash.reservation.id)) continue;
      seen.add(clash.reservation.id);
      const nightsOff = clashes.filter((row) => row.reservation.id === clash.reservation.id);
      todos.push({
        id: `clash-${clash.reservation.id}`,
        title: `${clash.reservation.title} doesn’t match the plan`,
        detail: `Booked in ${clash.reservation.city} on ${pretty(clash.date)}${nightsOff.length > 1 ? ` and ${nightsOff.length - 1} more` : ""}, when the plan has ${clash.planCity}`,
        mine: false,
        target: { tab: "book" },
      });
    }
    if (nights > 0) {
      const open = unbookedNights(bundle.reservations, plan.start, addDays(plan.start, nights));
      if (open.length) {
        todos.push({
          id: "beds",
          title: open.length === 1 ? "Book a bed for one night" : `Book beds for ${open.length} nights`,
          detail: `First open night is ${pretty(open[0])}`,
          mine: false,
          target: { tab: "book" },
        });
      }
    }
  }

  return todos.sort((a, b) => {
    if (a.overdue !== b.overdue) return a.overdue ? -1 : 1;
    if (a.due && b.due) return a.due.localeCompare(b.due);
    if (a.due) return -1;
    if (b.due) return 1;
    return 0;
  });
}
