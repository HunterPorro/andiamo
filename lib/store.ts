/**
 * Persistence for every trip.
 *
 * The whole database is one JSON document. Locally it lives in `.data/db.json` (gitignored).
 * When SUPABASE_URL and SUPABASE_ANON_KEY are set it lives in one row of `public.andiamo_store`
 * instead, which lets the app run on a host with no disk.
 *
 * Writes go through a single in-process queue so two requests on the same server cannot
 * interleave a read-modify-write. That is enough for a friend group on one instance. It is not
 * a substitute for row-level writes if this ever runs on many instances at once.
 */
import fs from "fs";
import path from "path";
import { DEMO_CODE, demoData } from "./demo";
import { RESERVATION_KINDS } from "./reservations";
import { cityById } from "./catalog";
import type {
  ActivityEvent,
  ActivityVerb,
  Arrival,
  Bundle,
  Check,
  Currency,
  DepositItem,
  Expense,
  Heart,
  HeartType,
  Member,
  MemberInput,
  PackCheck,
  PackItem,
  PayMethod,
  PlanItem,
  Poll,
  PoolItem,
  Reservation,
  ReservationKind,
  SlotName,
  Trip,
  TripSetting,
  Vote,
} from "./types";

type DB = {
  trips: Trip[];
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
  settings: TripSetting[];
  arrivals: Arrival[];
  reservations: Reservation[];
  activity: ActivityEvent[];
};

const TABLES: (keyof DB)[] = [
  "trips",
  "members",
  "hearts",
  "checks",
  "pools",
  "expenses",
  "planItems",
  "polls",
  "votes",
  "packItems",
  "packChecks",
  "settings",
  "arrivals",
  "reservations",
  "activity",
];

const DEPOSITS: DepositItem[] = ["flights", "first-night", "ferries"];
const VIBES = ["beaches", "nightlife", "history", "food", "islands", "hiking"] as const;
const LODGINGS = ["hostel", "budget", "mid", "boutique", "luxury"] as const;
const SLOTS: SlotName[] = ["morning", "afternoon", "evening"];
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const LOCAL_DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
/** Older activity rolls off so the document does not grow forever. */
const ACTIVITY_LIMIT = 200;

// ---------------------------------------------------------------------------
// Storage backends
// ---------------------------------------------------------------------------

function dbFile() {
  return process.env.ANDIAMO_DB_FILE || path.join(process.cwd(), ".data", "db.json");
}

function emptyDb(): DB {
  return Object.fromEntries(TABLES.map((table) => [table, []])) as unknown as DB;
}

/** Fill in tables that older documents were written without. */
function normalize(raw: Partial<DB>): DB {
  const db = emptyDb();
  for (const table of TABLES) {
    const rows = raw[table];
    if (Array.isArray(rows)) (db[table] as unknown[]) = rows;
  }
  return db;
}

function looksLikeDb(value: unknown): value is Partial<DB> {
  if (!value || typeof value !== "object") return false;
  const row = value as Partial<DB>;
  return Array.isArray(row.trips) && Array.isArray(row.members);
}

/** Put the sample trip back if it is missing. Returns true when it changed anything. */
function restoreDemo(db: DB): boolean {
  if (db.trips.some((trip) => trip.code === DEMO_CODE)) return false;
  for (const [table, rows] of Object.entries(demoData()) as [keyof DB, unknown[]][]) {
    (db[table] as unknown[]) = [...rows, ...(db[table] as unknown[])];
  }
  return true;
}

function readFileDb(): DB {
  const file = dbFile();
  let db = emptyDb();
  try {
    const parsed = JSON.parse(fs.readFileSync(file, "utf8")) as unknown;
    if (looksLikeDb(parsed)) db = normalize(parsed);
  } catch {
    // First run, or someone deleted the file to reset. Start from the demo.
  }
  if (restoreDemo(db)) writeFileDb(db);
  return db;
}

function writeFileDb(db: DB) {
  const file = dbFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  // Write a sibling and rename it into place, so a crash mid-write never leaves half a file.
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, file);
}

type Remote = { url: string; key: string };

function remote(): Remote | null {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/$/, "");
  const key = process.env.SUPABASE_ANON_KEY?.trim();
  return url && key ? { url, key } : null;
}

function supabaseHeaders(key: string, extra?: Record<string, string>) {
  return { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...extra };
}

async function readRemote(cfg: Remote): Promise<DB> {
  const res = await fetch(`${cfg.url}/rest/v1/andiamo_store?key=eq.db&select=data`, {
    headers: supabaseHeaders(cfg.key),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Supabase read failed (${res.status}). ${(await res.text()).slice(0, 180)}`);
  const rows = (await res.json()) as { data?: unknown }[];
  const data = Array.isArray(rows) ? rows[0]?.data : null;
  const db = looksLikeDb(data) ? normalize(data) : emptyDb();
  if (restoreDemo(db)) await writeRemote(cfg, db);
  return db;
}

async function writeRemote(cfg: Remote, db: DB) {
  const res = await fetch(`${cfg.url}/rest/v1/andiamo_store?on_conflict=key`, {
    method: "POST",
    headers: supabaseHeaders(cfg.key, { Prefer: "resolution=merge-duplicates,return=minimal" }),
    body: JSON.stringify({ key: "db", data: db, updated_at: new Date().toISOString() }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Supabase write failed (${res.status}). ${(await res.text()).slice(0, 180)}`);
}

async function readDb(): Promise<DB> {
  const cfg = remote();
  return cfg ? readRemote(cfg) : readFileDb();
}

async function writeDb(db: DB) {
  const cfg = remote();
  if (cfg) await writeRemote(cfg, db);
  else writeFileDb(db);
}

let queue: Promise<unknown> = Promise.resolve();

function locked<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

// ---------------------------------------------------------------------------
// Helpers shared by every mutation
// ---------------------------------------------------------------------------

function bundleOf(db: DB, code: string): Bundle | null {
  const trip = db.trips.find((t) => t.code === code);
  if (!trip) return null;
  const mine = <T extends { tripId: string }>(rows: T[]) => rows.filter((row) => row.tripId === trip.id);
  return {
    trip,
    members: mine(db.members),
    hearts: mine(db.hearts),
    checks: mine(db.checks),
    pools: mine(db.pools),
    expenses: mine(db.expenses),
    planItems: mine(db.planItems),
    polls: mine(db.polls),
    votes: mine(db.votes),
    packItems: mine(db.packItems),
    packChecks: mine(db.packChecks),
    settings: db.settings.find((row) => row.tripId === trip.id) || null,
    arrivals: mine(db.arrivals),
    reservations: mine(db.reservations),
    activity: mine(db.activity)
      .sort((a, b) => b.at.localeCompare(a.at))
      .slice(0, 60),
  };
}

type Ctx = {
  db: DB;
  trip: Trip;
  members: Member[];
  member: (id: unknown) => Member | undefined;
  log: (memberId: string | null, verb: ActivityVerb, subject: string) => void;
};

/**
 * Load the trip, run `change`, save, and return the fresh bundle.
 * `change` returns false to reject the request. Nothing is written in that case.
 */
function updateTrip(code: string, change: (ctx: Ctx) => boolean | void): Promise<Bundle | null> {
  return locked(async () => {
    const db = await readDb();
    const trip = db.trips.find((t) => t.code === code);
    if (!trip) return null;
    const members = db.members.filter((row) => row.tripId === trip.id);
    const ctx: Ctx = {
      db,
      trip,
      members,
      member: (id) => members.find((row) => row.id === id),
      log: (memberId, verb, subject) => logActivity(db, trip.id, memberId, verb, subject),
    };
    if (change(ctx) === false) return null;
    await writeDb(db);
    return bundleOf(db, code);
  });
}

function logActivity(db: DB, tripId: string, memberId: string | null, verb: ActivityVerb, subject: string) {
  db.activity.push({ id: crypto.randomUUID(), tripId, memberId, verb, subject: subject.slice(0, 80), at: new Date().toISOString() });
  const mine = db.activity.filter((row) => row.tripId === tripId);
  if (mine.length <= ACTIVITY_LIMIT) return;
  const drop = new Set(
    mine
      .sort((a, b) => a.at.localeCompare(b.at))
      .slice(0, mine.length - ACTIVITY_LIMIT)
      .map((row) => row.id),
  );
  db.activity = db.activity.filter((row) => !drop.has(row.id));
}

/** Keeps only `city:nights` pairs for stops the catalog knows, in the order given. */
function cleanRoute(value: unknown) {
  if (typeof value !== "string") return undefined;
  const parts = value.split(",").slice(0, 8);
  const clean: string[] = [];
  for (const part of parts) {
    const [id, nightsRaw] = part.split(":");
    const nights = Math.round(Number(nightsRaw));
    if (!cityById(id) || !Number.isFinite(nights)) return undefined;
    clean.push(`${id}:${Math.max(1, Math.min(6, nights))}`);
  }
  return clean.length ? clean.join(",") : undefined;
}

function text(value: unknown, max: number, fallback = "") {
  const out = String(value ?? "").trim();
  return (out || fallback).slice(0, max);
}

function optionalText(value: unknown, max: number) {
  return text(value, max) || undefined;
}

function wholeNumber(value: unknown, min: number, max: number) {
  const n = Math.round(Number(value) || 0);
  return Math.max(min, Math.min(max, n));
}

function isoDate(value: unknown, fallback: string) {
  const out = String(value ?? "").slice(0, 10);
  return ISO_DATE.test(out) ? out : fallback;
}

/** Only http(s) links are stored. Anything else would end up in an href. */
function safeLink(value: unknown) {
  const raw = text(value, 400);
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

export function equalShares(memberIds: string[], total: number): PoolItem["shares"] {
  const n = memberIds.length || 1;
  const base = Math.floor(total / n);
  let drift = total - base * n;
  return memberIds.map((memberId) => {
    const extra = drift > 0 ? 1 : 0;
    drift -= extra;
    return { memberId, amount: base + extra, status: "pending" as const };
  });
}

// ---------------------------------------------------------------------------
// Reads
// ---------------------------------------------------------------------------

export async function getBundle(code: string): Promise<Bundle | null> {
  return bundleOf(await readDb(), code);
}

// ---------------------------------------------------------------------------
// Trips and people
// ---------------------------------------------------------------------------

export function createTrip(name: string, route?: string): Promise<Trip> {
  return locked(async () => {
    const db = await readDb();
    let code = "";
    do {
      code = Math.random().toString(36).slice(2, 8);
    } while (db.trips.some((t) => t.code === code));
    const trip: Trip = { id: crypto.randomUUID(), code, name: text(name, 80, "Our trip"), createdAt: new Date().toISOString() };
    const stops = cleanRoute(route);
    if (stops) trip.route = stops;
    db.trips.push(trip);
    await writeDb(db);
    return trip;
  });
}

export async function saveMember(code: string, input: MemberInput): Promise<Member | null> {
  let saved: Member | null = null;
  const bundle = await updateTrip(code, ({ db, trip, member, log }) => {
    const name = text(input.name, 40);
    if (!name) return false;
    let budgetMin = wholeNumber(input.budgetMin, 0, 20000);
    let budgetMax = wholeNumber(input.budgetMax, 0, 20000);
    if (budgetMin > budgetMax) [budgetMin, budgetMax] = [budgetMax, budgetMin];
    const answers = {
      name,
      budgetMin,
      budgetMax,
      freeFrom: isoDate(input.freeFrom, "2027-06-05"),
      freeTo: isoDate(input.freeTo, "2027-06-19"),
      blackouts: Array.isArray(input.blackouts) ? input.blackouts.filter((d) => typeof d === "string" && ISO_DATE.test(d)) : [],
      length: input.length === "1" || input.length === "2" ? input.length : ("either" as const),
      vibes: (Array.isArray(input.vibes) ? input.vibes : []).filter((v): v is Member["vibes"][number] =>
        (VIBES as readonly string[]).includes(v),
      ),
      lodging: (LODGINGS as readonly string[]).includes(input.lodging) ? input.lodging : ("mid" as const),
    };
    const existing = member(input.id);
    if (existing) {
      Object.assign(existing, answers);
      saved = existing;
      log(existing.id, "updated-survey", "their answers");
      return;
    }
    const created: Member = { id: crypto.randomUUID(), tripId: trip.id, ...answers, createdAt: new Date().toISOString() };
    db.members.push(created);
    saved = created;
    log(created.id, "joined", "the trip");
  });
  return bundle ? saved : null;
}

export function toggleHeart(code: string, memberId: string, targetType: HeartType, targetId: string): Promise<Bundle | null> {
  return updateTrip(code, ({ db, trip, member, log }) => {
    if (!member(memberId)) return false;
    if (targetType !== "itinerary" && targetType !== "city" && targetType !== "activity") return false;
    const target = text(targetId, 80);
    const idx = db.hearts.findIndex(
      (heart) => heart.tripId === trip.id && heart.memberId === memberId && heart.targetType === targetType && heart.targetId === target,
    );
    if (idx >= 0) {
      db.hearts.splice(idx, 1);
      return;
    }
    db.hearts.push({ id: crypto.randomUUID(), tripId: trip.id, memberId, targetType, targetId: target });
    log(memberId, "hearted", `${targetType}:${target}`);
  });
}

export function toggleCheck(code: string, memberId: string, item: string): Promise<Bundle | null> {
  return updateTrip(code, ({ db, trip, member }) => {
    if (!member(memberId) || !DEPOSITS.includes(item as DepositItem)) return false;
    const deposit = item as DepositItem;
    const idx = db.checks.findIndex((check) => check.tripId === trip.id && check.memberId === memberId && check.item === deposit);
    if (idx >= 0) db.checks.splice(idx, 1);
    else db.checks.push({ id: crypto.randomUUID(), tripId: trip.id, memberId, item: deposit });
  });
}

// ---------------------------------------------------------------------------
// Money
// ---------------------------------------------------------------------------

export function addPool(
  code: string,
  input: Omit<PoolItem, "id" | "tripId" | "createdAt" | "shares"> & { shares?: PoolItem["shares"] },
  by?: string,
): Promise<Bundle | null> {
  return updateTrip(code, ({ db, trip, members, member, log }) => {
    if (!members.length) return false;
    const total = wholeNumber(input.total, 1, 1_000_000);
    const shares = input.shares?.length
      ? input.shares
          .filter((share) => member(share.memberId))
          .map((share) => ({ memberId: share.memberId, amount: wholeNumber(share.amount, 0, 1_000_000), status: "pending" as const }))
      : equalShares(
          members.map((row) => row.id),
          total,
        );
    const title = text(input.title, 80, "Pool item");
    db.pools.push({
      id: crypto.randomUUID(),
      tripId: trip.id,
      title,
      kind: input.kind || "other",
      total,
      due: isoDate(input.due, "2027-04-01"),
      note: optionalText(input.note, 180),
      link: safeLink(input.link),
      shares,
      createdAt: new Date().toISOString(),
    });
    log(member(by)?.id ?? null, "added-pool", title);
  });
}

export function addExpense(
  code: string,
  input: { payerId: string; title: string; amount: number; currency?: string; memberIds?: string[] },
): Promise<Bundle | null> {
  return updateTrip(code, ({ db, trip, members, member, log }) => {
    const payer = member(input.payerId);
    if (!payer) return false;
    const memberIds = (input.memberIds?.length ? input.memberIds : members.map((row) => row.id)).filter((id) => member(id));
    if (!memberIds.length) return false;
    const currency: Currency = input.currency === "EUR" ? "EUR" : "USD";
    const title = text(input.title, 80, "Expense");
    db.expenses.push({
      id: crypto.randomUUID(),
      tripId: trip.id,
      payerId: payer.id,
      title,
      amount: wholeNumber(input.amount, 1, 1_000_000),
      currency,
      memberIds,
      createdAt: new Date().toISOString(),
    });
    log(payer.id, "added-expense", title);
  });
}

export function markShare(code: string, poolId: string, memberId: string, method: PayMethod): Promise<Bundle | null> {
  return updateTrip(code, ({ db, trip, log }) => {
    const pool = db.pools.find((item) => item.id === poolId && item.tripId === trip.id);
    const share = pool?.shares.find((row) => row.memberId === memberId);
    if (!pool || !share) return false;
    // The Stripe webhook and the redirect back can both report the same payment.
    if (share.status === "paid") return;
    share.status = "paid";
    share.method = method;
    share.paidAt = new Date().toISOString();
    log(memberId, "paid-share", pool.title);
  });
}

export function saveSetting(
  code: string,
  input: { policy?: string; passStripeFee?: boolean; venmo?: string; zelle?: string },
): Promise<Bundle | null> {
  return updateTrip(code, ({ db, trip }) => {
    const current = db.settings.find((row) => row.tripId === trip.id);
    const next: TripSetting = {
      tripId: trip.id,
      policy: text(input.policy ?? current?.policy, 280),
      passStripeFee: Boolean(input.passStripeFee ?? current?.passStripeFee ?? false),
      venmo: text(input.venmo ?? current?.venmo, 40),
      zelle: text(input.zelle ?? current?.zelle, 80),
    };
    if (current) Object.assign(current, next);
    else db.settings.push(next);
  });
}

// ---------------------------------------------------------------------------
// Itinerary, arrivals, and bookings
// ---------------------------------------------------------------------------

export function addPlanItem(
  code: string,
  input: { date: string; slot: string; title: string; kind?: string; memberId?: string },
): Promise<Bundle | null> {
  return updateTrip(code, ({ db, trip, member, log }) => {
    const date = isoDate(input.date, "");
    if (!date) return false;
    const title = text(input.title, 80, "Plan item");
    db.planItems.push({
      id: crypto.randomUUID(),
      tripId: trip.id,
      date,
      slot: SLOTS.includes(input.slot as SlotName) ? (input.slot as SlotName) : "morning",
      title,
      kind: text(input.kind, 24, "note"),
      createdAt: new Date().toISOString(),
    });
    log(member(input.memberId)?.id ?? null, "added-plan-item", title);
  });
}

export function movePlanItem(code: string, id: string, date: string, slot: string): Promise<Bundle | null> {
  return updateTrip(code, ({ db, trip }) => {
    const item = db.planItems.find((row) => row.id === id && row.tripId === trip.id);
    if (!item) return false;
    item.date = isoDate(date, item.date);
    item.slot = SLOTS.includes(slot as SlotName) ? (slot as SlotName) : item.slot;
  });
}

export function removePlanItem(code: string, id: string): Promise<Bundle | null> {
  return updateTrip(code, ({ db, trip }) => {
    db.planItems = db.planItems.filter((row) => !(row.id === id && row.tripId === trip.id));
  });
}

export function saveArrival(
  code: string,
  input: { memberId: string; airport: string; arriveAt: string; flight?: string; origin?: string },
): Promise<Bundle | null> {
  return updateTrip(code, ({ db, trip, member, log }) => {
    const who = member(input.memberId);
    const airport = text(input.airport, 8).toUpperCase();
    const arriveAt = String(input.arriveAt || "").slice(0, 16);
    if (!who || !/^[A-Z]{3}$/.test(airport) || !LOCAL_DATETIME.test(arriveAt)) return false;
    const flight = text(input.flight, 12).toUpperCase();
    const row = { airport, arriveAt, flight, origin: text(input.origin, 3).toUpperCase() };
    const existing = db.arrivals.find((a) => a.tripId === trip.id && a.memberId === who.id);
    if (existing) Object.assign(existing, row);
    else db.arrivals.push({ id: crypto.randomUUID(), tripId: trip.id, memberId: who.id, ...row, createdAt: new Date().toISOString() });
    log(who.id, "added-arrival", flight ? `${flight} into ${airport}` : `landing at ${airport}`);
  });
}

export function removeArrival(code: string, memberId: string): Promise<Bundle | null> {
  return updateTrip(code, ({ db, trip }) => {
    db.arrivals = db.arrivals.filter((row) => !(row.tripId === trip.id && row.memberId === memberId));
  });
}

export function addReservation(code: string, input: Partial<Omit<Reservation, "id" | "tripId" | "createdAt">>): Promise<Bundle | null> {
  return updateTrip(code, ({ db, trip, member, log }) => {
    const booker = member(input.bookedBy);
    const date = isoDate(input.date, "");
    const title = text(input.title, 80);
    if (!booker || !date || !title) return false;
    const endDate = input.endDate ? isoDate(input.endDate, "") : "";
    db.reservations.push({
      id: crypto.randomUUID(),
      tripId: trip.id,
      kind: RESERVATION_KINDS.includes(input.kind as ReservationKind) ? (input.kind as ReservationKind) : "other",
      title,
      date,
      endDate: endDate && endDate > date ? endDate : undefined,
      city: optionalText(input.city, 40),
      reference: optionalText(input.reference, 40),
      bookedBy: booker.id,
      link: safeLink(input.link),
      note: optionalText(input.note, 180),
      createdAt: new Date().toISOString(),
    });
    log(booker.id, "added-reservation", title);
  });
}

export function removeReservation(code: string, id: string): Promise<Bundle | null> {
  return updateTrip(code, ({ db, trip }) => {
    const before = db.reservations.length;
    db.reservations = db.reservations.filter((row) => !(row.id === id && row.tripId === trip.id));
    if (db.reservations.length === before) return false;
  });
}

// ---------------------------------------------------------------------------
// Polls and packing
// ---------------------------------------------------------------------------

export function createPoll(
  code: string,
  input: { question: string; options: string[]; deadline: string; memberId?: string },
): Promise<Bundle | null> {
  return updateTrip(code, ({ db, trip, member, log }) => {
    const question = text(input.question, 120);
    const options = (input.options || [])
      .map((label) => text(label, 60))
      .filter(Boolean)
      .slice(0, 4);
    if (options.length < 2 || !question) return false;
    db.polls.push({
      id: crypto.randomUUID(),
      tripId: trip.id,
      question,
      options: options.map((label) => ({ id: crypto.randomUUID(), label })),
      deadline: isoDate(input.deadline, "2027-04-24"),
      createdAt: new Date().toISOString(),
    });
    log(member(input.memberId)?.id ?? null, "created-poll", question);
  });
}

export function castVote(code: string, pollId: string, memberId: string, optionId: string): Promise<Bundle | null> {
  return updateTrip(code, ({ db, trip, member, log }) => {
    if (!member(memberId)) return false;
    const poll = db.polls.find((row) => row.id === pollId && row.tripId === trip.id);
    if (!poll || !poll.options.some((option) => option.id === optionId)) return false;
    const mine = (vote: Vote) => vote.tripId === trip.id && vote.pollId === pollId && vote.memberId === memberId;
    const changing = db.votes.some(mine);
    db.votes = db.votes.filter((vote) => !mine(vote));
    db.votes.push({ id: crypto.randomUUID(), tripId: trip.id, pollId, memberId, optionId });
    if (!changing) log(memberId, "voted", poll.question);
  });
}

export function togglePack(code: string, itemId: string, memberId: string): Promise<Bundle | null> {
  return updateTrip(code, ({ db, trip, member }) => {
    if (memberId !== "group" && !member(memberId)) return false;
    const idx = db.packChecks.findIndex((check) => check.tripId === trip.id && check.itemId === itemId && check.memberId === memberId);
    if (idx >= 0) db.packChecks.splice(idx, 1);
    else db.packChecks.push({ id: crypto.randomUUID(), tripId: trip.id, itemId: text(itemId, 40), memberId });
  });
}

export function addPackItem(code: string, input: { title: string; detail?: string; scope?: string }): Promise<Bundle | null> {
  return updateTrip(code, ({ db, trip }) => {
    db.packItems.push({
      id: crypto.randomUUID(),
      tripId: trip.id,
      title: text(input.title, 80, "Item"),
      detail: text(input.detail, 180),
      scope: input.scope === "shared" ? "shared" : "personal",
    });
  });
}
