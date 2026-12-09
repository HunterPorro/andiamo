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

export type Bundle = {
  trip: Trip;
  members: Member[];
  hearts: Heart[];
  checks: Check[];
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
