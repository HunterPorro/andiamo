export type Lodging = "hostel" | "budget" | "mid" | "boutique" | "luxury";
export type Vibe = "beaches" | "nightlife" | "history" | "food" | "islands" | "hiking";
export type LengthChoice = "1" | "2" | "either";
export type HeartType = "itinerary" | "city" | "activity";
export type Stopover = "none" | "iceland" | "tap" | "turkish" | "copa";

export type Range = { lo: number; hi: number };

export type Trip = {
  id: string;
  code: string;
  name: string;
  createdAt: string;
  demo?: boolean;
  /** Stops chosen up front, as `rome:3,florence:2`. The plan starts from these. */
  route?: string;
};

export type Member = {
  id: string;
  tripId: string;
  name: string;
  budgetMin: number;
  budgetMax: number;
  freeFrom: string;
  freeTo: string;
  blackouts: string[];
  length: LengthChoice;
  vibes: Vibe[];
  lodging: Lodging;
  createdAt: string;
};

export type Heart = {
  id: string;
  tripId: string;
  memberId: string;
  targetType: HeartType;
  targetId: string;
};

export type DepositItem = "flights" | "first-night" | "ferries";

export type Check = {
  id: string;
  tripId: string;
  memberId: string;
  item: DepositItem;
};

export type PayMethod = "stripe" | "outside";
export type ShareStatus = "pending" | "paid";
export type PoolKind = "flight" | "stay" | "ferry" | "ticket" | "other";

export type PoolShare = {
  memberId: string;
  amount: number;
  status: ShareStatus;
  method?: PayMethod;
  paidAt?: string;
};

export type PoolItem = {
  id: string;
  tripId: string;
  title: string;
  kind: PoolKind;
  total: number;
  due: string;
  note?: string;
  link?: string;
  shares: PoolShare[];
  createdAt: string;
};

export type Currency = "USD" | "EUR";

export type Expense = {
  id: string;
  tripId: string;
  payerId: string;
  title: string;
  /** Whole units of `currency`. Older rows have no currency and are USD. */
  amount: number;
  currency?: Currency;
  memberIds: string[];
  createdAt: string;
};

export type SlotName = "morning" | "afternoon" | "evening";

export type PlanItem = {
  id: string;
  tripId: string;
  date: string;
  slot: SlotName;
  title: string;
  kind: string;
  createdAt: string;
};

export type PollOption = { id: string; label: string };

export type Poll = {
  id: string;
  tripId: string;
  question: string;
  options: PollOption[];
  deadline: string;
  createdAt: string;
};

export type Vote = {
  id: string;
  tripId: string;
  pollId: string;
  memberId: string;
  optionId: string;
};

export type PackScope = "shared" | "personal";

export type PackItem = {
  id: string;
  tripId: string;
  title: string;
  detail: string;
  scope: PackScope;
};

export type PackCheck = {
  id: string;
  tripId: string;
  itemId: string;
  memberId: string;
};

export type TripSetting = {
  tripId: string;
  policy: string;
  passStripeFee: boolean;
  venmo: string;
  zelle: string;
};

/** One traveler's inbound flight. `arriveAt` is local time at the arrival airport, no offset. */
export type Arrival = {
  id: string;
  tripId: string;
  memberId: string;
  airport: string;
  arriveAt: string;
  flight: string;
  origin: string;
  createdAt: string;
};

export type ReservationKind = "stay" | "flight" | "train" | "ferry" | "tour" | "meal" | "other";

export type Reservation = {
  id: string;
  tripId: string;
  kind: ReservationKind;
  title: string;
  /** First day it applies to (check-in, departure). */
  date: string;
  /** Last day for multi-night stays. */
  endDate?: string;
  city?: string;
  reference?: string;
  bookedBy: string;
  link?: string;
  note?: string;
  createdAt: string;
};

export type ActivityVerb =
  | "joined"
  | "updated-survey"
  | "hearted"
  | "voted"
  | "created-poll"
  | "paid-share"
  | "added-expense"
  | "added-pool"
  | "added-reservation"
  | "added-arrival"
  | "added-plan-item";

export type ActivityEvent = {
  id: string;
  tripId: string;
  /** Null when nobody in particular did it, such as a webhook confirming a payment. */
  memberId: string | null;
  verb: ActivityVerb;
  subject: string;
  at: string;
};

export type Bundle = {
  trip: Trip;
  members: Member[];
  hearts: Heart[];
  checks: Check[];
  pools: PoolItem[];
  expenses: Expense[];
  planItems: PlanItem[];
  polls: Poll[];
  votes: Vote[];
  packItems: PackItem[];
  packChecks: PackCheck[];
  settings: TripSetting | null;
  arrivals: Arrival[];
  reservations: Reservation[];
  activity: ActivityEvent[];
};

export type MemberInput = {
  id?: string;
  name: string;
  budgetMin: number;
  budgetMax: number;
  freeFrom: string;
  freeTo: string;
  blackouts: string[];
  length: LengthChoice;
  vibes: Vibe[];
  lodging: Lodging;
};
