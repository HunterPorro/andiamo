/**
 * The sample trip at /t/nova27.
 *
 * Five fictional friends who have already answered the survey, hearted a few places,
 * started paying into the pool, and booked the first couple of things. It is written
 * into a fresh database the first time the store is read, and restored if someone
 * deletes it, so the demo link always works.
 */
import type {
  ActivityEvent,
  Arrival,
  Expense,
  Heart,
  HeartType,
  Member,
  PackCheck,
  Poll,
  PoolItem,
  Reservation,
  Trip,
  Vote,
} from "./types";

export const DEMO_CODE = "nova27";
export const DEMO_TRIP_ID = "trip-demo";

const CREW = ["maya", "jordan", "priya", "alex", "sam"];
const SEEDED_AT = "2026-12-08T00:00:00.000Z";

export type DemoData = {
  trips: Trip[];
  members: Member[];
  hearts: Heart[];
  pools: PoolItem[];
  expenses: Expense[];
  polls: Poll[];
  votes: Vote[];
  packChecks: PackCheck[];
  arrivals: Arrival[];
  reservations: Reservation[];
  activity: ActivityEvent[];
};

export function demoData(): DemoData {
  const tripId = DEMO_TRIP_ID;
  return {
    trips: [{ id: tripId, code: DEMO_CODE, name: "Villanova ’27", createdAt: SEEDED_AT, demo: true }],
    members: demoMembers(tripId),
    hearts: demoHearts(tripId),
    pools: demoPools(tripId),
    expenses: demoExpenses(tripId),
    polls: demoPolls(tripId),
    votes: demoVotes(tripId),
    packChecks: demoPackChecks(tripId),
    arrivals: demoArrivals(tripId),
    reservations: demoReservations(tripId),
    activity: demoActivity(tripId),
  };
}

function demoMembers(tripId: string): Member[] {
  const member = (
    id: string,
    name: string,
    budget: [number, number],
    free: [string, string],
    blackouts: string[],
    length: Member["length"],
    vibes: Member["vibes"],
    lodging: Member["lodging"],
  ): Member => ({
    id,
    tripId,
    name,
    budgetMin: budget[0],
    budgetMax: budget[1],
    freeFrom: free[0],
    freeTo: free[1],
    blackouts,
    length,
    vibes,
    lodging,
    createdAt: SEEDED_AT,
  });
  return [
    member("maya", "Maya Chen", [1600, 2800], ["2027-06-01", "2027-06-20"], [], "either", ["food", "history", "beaches"], "mid"),
    member("jordan", "Jordan Hale", [1500, 3800], ["2027-06-02", "2027-06-22"], [], "2", ["beaches", "nightlife", "islands"], "boutique"),
    member("priya", "Priya Shah", [1100, 2000], ["2027-06-05", "2027-06-14"], [], "1", ["food", "hiking", "history"], "budget"),
    member(
      "alex",
      "Alex Rivera",
      [1700, 3400],
      ["2027-06-04", "2027-06-21"],
      ["2027-06-16"],
      "either",
      ["islands", "beaches", "food"],
      "mid",
    ),
    member("sam", "Sam Okonkwo", [900, 1800], ["2027-06-05", "2027-06-13"], [], "1", ["history", "food"], "hostel"),
  ];
}

function demoHearts(tripId: string): Heart[] {
  const rows: [string, HeartType, string][] = [
    ["maya", "itinerary", "italy-greece"],
    ["maya", "city", "rome"],
    ["maya", "activity", "rome-trastevere"],
    ["jordan", "itinerary", "italy-greece"],
    ["jordan", "city", "santorini"],
    ["jordan", "city", "mykonos"],
    ["priya", "itinerary", "portugal-spain"],
    ["priya", "city", "florence"],
    ["priya", "activity", "florence-market"],
    ["alex", "itinerary", "italy-greece"],
    ["alex", "city", "naxos"],
    ["alex", "city", "paros"],
    ["sam", "itinerary", "puerto-rico"],
    ["sam", "itinerary", "colombia"],
    ["sam", "activity", "rome-colosseum"],
  ];
  return rows.map(([memberId, targetType, targetId], i) => ({ id: `h${i + 1}`, tripId, memberId, targetType, targetId }));
}

function demoPools(tripId: string): PoolItem[] {
  const share = (memberId: string, amount: number, paid?: "stripe" | "outside"): PoolItem["shares"][number] => ({
    memberId,
    amount,
    status: paid ? "paid" : "pending",
    method: paid,
    paidAt: paid ? "2026-12-08T00:00:00.000Z" : undefined,
  });
  return [
    {
      id: "pool-flights",
      tripId,
      title: "Flights deposit",
      kind: "flight",
      total: 650 * CREW.length,
      due: "2027-03-15",
      note: "$650 per person is a deposit on the flight home from Athens, not the full fare. The organizer books the ticket and collects the rest then.",
      shares: CREW.map((id) => share(id, 650, id === "maya" || id === "jordan" ? "stripe" : undefined)),
      createdAt: "2026-12-08T00:00:00.000Z",
    },
    {
      id: "pool-villa",
      tripId,
      title: "Naxos villa, 4 nights",
      kind: "stay",
      total: 1240,
      due: "2027-02-20",
      note: "One apartment in Chora, split five ways. The organizer pays the host after the pool clears.",
      shares: equal(CREW, 1240),
      createdAt: "2026-12-08T00:00:00.000Z",
    },
    {
      id: "pool-ferry",
      tripId,
      title: "Ferry Athens to Naxos",
      kind: "ferry",
      total: 45 * CREW.length,
      due: "2027-05-01",
      note: "Blue Star or Seajets, one way. Book together so the group is on the same boat.",
      shares: CREW.map((id) => share(id, 45, id === "priya" ? "outside" : undefined)),
      createdAt: "2026-12-08T00:00:00.000Z",
    },
  ];
}

function demoExpenses(tripId: string): Expense[] {
  return [
    {
      id: "expense-airbnb",
      tripId,
      payerId: "alex",
      title: "Rome Airbnb deposit",
      amount: 1240,
      memberIds: CREW,
      createdAt: "2026-12-08T00:00:00.000Z",
    },
  ];
}

function equal(memberIds: string[], total: number): PoolItem["shares"] {
  const n = memberIds.length || 1;
  const base = Math.floor(total / n);
  let drift = total - base * n;
  return memberIds.map((memberId) => {
    const extra = drift > 0 ? 1 : 0;
    drift -= extra;
    return { memberId, amount: base + extra, status: "pending" as const };
  });
}

function demoPolls(tripId: string): Poll[] {
  return [
    {
      id: "poll-island",
      tripId,
      question: "Milos or Paros?",
      options: [
        { id: "milos", label: "Milos" },
        { id: "paros", label: "Paros" },
      ],
      deadline: "2027-04-24",
      createdAt: "2026-12-08T00:00:00.000Z",
    },
    {
      id: "poll-villa",
      tripId,
      question: "Villa A or villa B in Naxos?",
      options: [
        { id: "villa-a", label: "Villa A, Chora" },
        { id: "villa-b", label: "Villa B, Agios Prokopios" },
      ],
      deadline: "2027-02-20",
      createdAt: "2026-12-08T00:00:00.000Z",
    },
  ];
}

function demoVotes(tripId: string): Vote[] {
  const vote = (id: string, pollId: string, memberId: string, optionId: string): Vote => ({
    id,
    tripId,
    pollId,
    memberId,
    optionId,
  });
  return [
    vote("v1", "poll-island", "maya", "paros"),
    vote("v2", "poll-island", "jordan", "milos"),
    vote("v3", "poll-island", "priya", "paros"),
    vote("v4", "poll-island", "alex", "milos"),
    vote("v5", "poll-villa", "maya", "villa-a"),
    vote("v6", "poll-villa", "sam", "villa-a"),
  ];
}

function demoPackChecks(tripId: string): PackCheck[] {
  const row = (id: string, itemId: string, memberId: string): PackCheck => ({ id, tripId, itemId, memberId });
  return [
    row("pc1", "passport", "maya"),
    row("pc2", "passport", "jordan"),
    row("pc3", "etias", "maya"),
    row("pc4", "confirmations", "group"),
  ];
}

function demoArrivals(tripId: string): Arrival[] {
  const arrival = (memberId: string, airport: string, arriveAt: string, flight: string, origin: string): Arrival => ({
    id: `arr-${memberId}`,
    tripId,
    memberId,
    airport,
    arriveAt,
    flight,
    origin,
    createdAt: SEEDED_AT,
  });
  // Priya and Sam have not booked yet, which is the realistic state six months out.
  return [
    arrival("maya", "FCO", "2027-06-05T08:10", "DL 254", "JFK"),
    arrival("jordan", "FCO", "2027-06-05T09:05", "AA 718", "PHL"),
    arrival("alex", "FCO", "2027-06-05T13:40", "TP 842", "EWR"),
  ];
}

function demoReservations(tripId: string): Reservation[] {
  return [
    {
      id: "res-rome",
      tripId,
      kind: "stay",
      title: "Apartment in Trastevere",
      date: "2027-06-05",
      endDate: "2027-06-08",
      city: "Rome",
      reference: "HM4K2PXQ",
      bookedBy: "alex",
      note: "Check-in from 3pm. Alex has the door code.",
      createdAt: SEEDED_AT,
    },
    {
      id: "res-colosseum",
      tripId,
      kind: "tour",
      title: "Colosseum, arena floor",
      date: "2027-06-06",
      city: "Rome",
      reference: "CO-118204",
      bookedBy: "maya",
      note: "9:15 entry. Bring ID, the names are printed on the ticket.",
      createdAt: SEEDED_AT,
    },
  ];
}

function demoActivity(tripId: string): ActivityEvent[] {
  const event = (n: number, memberId: string | null, verb: ActivityEvent["verb"], subject: string, at: string): ActivityEvent => ({
    id: `act-${n}`,
    tripId,
    memberId,
    verb,
    subject,
    at,
  });
  return [
    event(1, "maya", "joined", "the trip", "2026-12-08T14:02:00.000Z"),
    event(2, "jordan", "joined", "the trip", "2026-12-08T14:20:00.000Z"),
    event(3, "priya", "joined", "the trip", "2026-12-08T16:45:00.000Z"),
    event(4, "alex", "joined", "the trip", "2026-12-08T18:03:00.000Z"),
    event(5, "sam", "joined", "the trip", "2026-12-08T22:31:00.000Z"),
    event(6, "maya", "paid-share", "Flights deposit", "2026-12-09T01:12:00.000Z"),
    event(7, "jordan", "paid-share", "Flights deposit", "2026-12-09T02:40:00.000Z"),
    event(8, "alex", "added-expense", "Rome Airbnb deposit", "2026-12-09T15:05:00.000Z"),
    event(9, "alex", "added-reservation", "Apartment in Trastevere", "2026-12-09T15:07:00.000Z"),
    event(10, "priya", "voted", "Milos or Paros?", "2026-12-10T12:30:00.000Z"),
    event(11, "maya", "added-reservation", "Colosseum, arena floor", "2026-12-10T19:48:00.000Z"),
    event(12, "alex", "added-arrival", "TP 842 into FCO", "2026-12-11T09:22:00.000Z"),
  ];
}
