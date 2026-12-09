import fs from "fs";
import path from "path";
import type { Bundle, Check, DepositItem, Heart, HeartType, Member, MemberInput, Trip } from "./types";

type DB = { trips: Trip[]; members: Member[]; hearts: Heart[]; checks?: Check[] };

const DEPOSITS: DepositItem[] = ["flights", "first-night", "ferries"];

const file = path.join(process.cwd(), "data", "db.json");

const VIBES = ["beaches", "nightlife", "history", "food", "islands", "hiking"] as const;
const LODGINGS = ["hostel", "budget", "mid", "boutique", "luxury"] as const;

function seed(): DB {
  const tripId = "trip-demo";
  const trip: Trip = {
    id: tripId,
    code: "nova27",
    name: "Villanova ’27",
    createdAt: "2026-12-08T00:00:00.000Z",
    demo: true,
  };
  const members: Member[] = [
    m("maya", tripId, "Maya Chen", 1600, 2800, "2027-06-01", "2027-06-20", [], "either", ["food", "history", "beaches"], "mid"),
    m("jordan", tripId, "Jordan Hale", 1500, 3800, "2027-06-02", "2027-06-22", [], "2", ["beaches", "nightlife", "islands"], "boutique"),
    m("priya", tripId, "Priya Shah", 1100, 2000, "2027-06-05", "2027-06-14", [], "1", ["food", "hiking", "history"], "budget"),
    m("alex", tripId, "Alex Rivera", 1700, 3400, "2027-06-04", "2027-06-21", ["2027-06-16"], "either", ["islands", "beaches", "food"], "mid"),
    m("sam", tripId, "Sam Okonkwo", 900, 1800, "2027-06-05", "2027-06-13", [], "1", ["history", "food"], "hostel"),
  ];
  const hearts: Heart[] = [
    h("h1", tripId, "maya", "itinerary", "italy-greece"),
    h("h2", tripId, "maya", "city", "rome"),
    h("h3", tripId, "maya", "activity", "rome-trastevere"),
    h("h4", tripId, "jordan", "itinerary", "italy-greece"),
    h("h5", tripId, "jordan", "city", "santorini"),
    h("h6", tripId, "jordan", "city", "mykonos"),
    h("h7", tripId, "priya", "itinerary", "portugal-spain"),
    h("h8", tripId, "priya", "city", "florence"),
    h("h9", tripId, "priya", "activity", "florence-market"),
    h("h10", tripId, "alex", "itinerary", "italy-greece"),
    h("h11", tripId, "alex", "city", "naxos"),
    h("h12", tripId, "alex", "city", "paros"),
    h("h13", tripId, "sam", "itinerary", "puerto-rico"),
    h("h14", tripId, "sam", "itinerary", "colombia"),
    h("h15", tripId, "sam", "activity", "rome-colosseum"),
  ];
  return { trips: [trip], members, hearts, checks: [] };
}

function m(
  id: string,
  tripId: string,
  name: string,
  budgetMin: number,
  budgetMax: number,
  freeFrom: string,
  freeTo: string,
  blackouts: string[],
  length: Member["length"],
  vibes: Member["vibes"],
  lodging: Member["lodging"],
): Member {
  return {
    id,
    tripId,
    name,
    budgetMin,
    budgetMax,
    freeFrom,
    freeTo,
    blackouts,
    length,
    vibes,
    lodging,
    createdAt: "2026-12-08T00:00:00.000Z",
  };
}

function h(id: string, tripId: string, memberId: string, targetType: HeartType, targetId: string): Heart {
  return { id, tripId, memberId, targetType, targetId };
}

type Remote = { url: string; key: string };

function remote(): Remote | null {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/$/, "");
  const key = process.env.SUPABASE_ANON_KEY?.trim();
  if (!url || !key) return null;
  return { url, key };
}

function supabaseHeaders(key: string, extra?: Record<string, string>) {
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
    ...extra,
  };
}

function isDb(value: unknown): value is DB {
  if (!value || typeof value !== "object") return false;
  const row = value as DB;
  return Array.isArray(row.trips) && Array.isArray(row.members) && Array.isArray(row.hearts);
}

function bundledSeed(): DB {
  try {
    const parsed = JSON.parse(fs.readFileSync(file, "utf8")) as unknown;
    if (isDb(parsed)) return parsed;
  } catch {
    // The committed demo file is missing. The in-code seed is the same group.
  }
  return seed();
}

function withDemo(db: DB): DB {
  if (db.trips.some((t) => t.code === "nova27")) return db;
  const s = bundledSeed();
  return {
    trips: [...s.trips, ...db.trips],
    members: [...s.members, ...db.members],
    hearts: [...s.hearts, ...db.hearts],
    checks: [...(s.checks || []), ...(db.checks || [])],
  };
}

function writeFileDb(db: DB) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(db, null, 2));
}

function readFileDb(): DB {
  let db: DB;
  try {
    const parsed = JSON.parse(fs.readFileSync(file, "utf8")) as unknown;
    if (!isDb(parsed)) throw new Error("bad db");
    db = parsed;
  } catch {
    db = seed();
    writeFileDb(db);
  }
  const next = withDemo(db);
  if (next !== db) writeFileDb(next);
  return next;
}

async function readRemote(cfg: Remote): Promise<DB | null> {
  const res = await fetch(`${cfg.url}/rest/v1/andiamo_store?key=eq.db&select=data`, {
    headers: supabaseHeaders(cfg.key),
    cache: "no-store",
  });
  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`Supabase read failed (${res.status}). ${detail.slice(0, 180)}`);
  }
  const rows = (await res.json()) as { data?: unknown }[];
  if (!Array.isArray(rows) || rows.length === 0 || !isDb(rows[0]?.data)) return null;
  return rows[0].data;
}

async function writeRemote(cfg: Remote, db: DB) {
  const res = await fetch(`${cfg.url}/rest/v1/andiamo_store?on_conflict=key`, {
    method: "POST",
    headers: supabaseHeaders(cfg.key, { Prefer: "resolution=merge-duplicates,return=minimal" }),
    body: JSON.stringify({ key: "db", data: db, updated_at: new Date().toISOString() }),
    cache: "no-store",
  });
  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`Supabase write failed (${res.status}). ${detail.slice(0, 180)}`);
  }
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

async function readDb(): Promise<DB> {
  const cfg = remote();
  if (!cfg) return readFileDb();
  const row = await readRemote(cfg);
  if (!row) {
    const seeded = withDemo(bundledSeed());
    await writeRemote(cfg, seeded);
    return seeded;
  }
  const next = withDemo(row);
  if (next !== row) await writeRemote(cfg, next);
  return next;
}

async function writeDb(db: DB) {
  const cfg = remote();
  if (cfg) {
    await writeRemote(cfg, db);
    return;
  }
  writeFileDb(db);
}

function bundleOf(db: DB, code: string): Bundle | null {
  const trip = db.trips.find((t) => t.code === code);
  if (!trip) return null;
  return {
    trip,
    members: db.members.filter((mem) => mem.tripId === trip.id),
    hearts: db.hearts.filter((heart) => heart.tripId === trip.id),
    checks: (db.checks || []).filter((check) => check.tripId === trip.id),
  };
}

export function getBundle(code: string): Promise<Bundle | null> {
  return readDb().then((db) => bundleOf(db, code));
}

export function createTrip(name: string): Promise<Trip> {
  return locked(async () => {
    const db = await readDb();
    let code = "";
    do {
      code = Math.random().toString(36).slice(2, 8);
    } while (db.trips.some((t) => t.code === code));
    const trip: Trip = {
      id: crypto.randomUUID(),
      code,
      name: name.trim().slice(0, 80),
      createdAt: new Date().toISOString(),
    };
    db.trips.push(trip);
    await writeDb(db);
    return trip;
  });
}

export function saveMember(code: string, input: MemberInput): Promise<Member | null> {
  return locked(async () => {
    const db = await readDb();
    const trip = db.trips.find((t) => t.code === code);
    if (!trip) return null;
    const name = String(input.name || "").trim().slice(0, 40);
    if (!name) return null;
    let budgetMin = Math.round(Number(input.budgetMin) || 0);
    let budgetMax = Math.round(Number(input.budgetMax) || 0);
    if (budgetMin > budgetMax) [budgetMin, budgetMax] = [budgetMax, budgetMin];
    budgetMin = Math.max(0, Math.min(budgetMin, 20000));
    budgetMax = Math.max(budgetMin, Math.min(budgetMax, 20000));
    const freeFrom = String(input.freeFrom || "2027-06-05");
    const freeTo = String(input.freeTo || "2027-06-19");
    const blackouts = Array.isArray(input.blackouts)
      ? input.blackouts.filter((d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d))
      : [];
    const length = input.length === "1" || input.length === "2" || input.length === "either" ? input.length : "either";
    const vibes = (Array.isArray(input.vibes) ? input.vibes : []).filter((v): v is Member["vibes"][number] =>
      (VIBES as readonly string[]).includes(v),
    );
    const lodging = (LODGINGS as readonly string[]).includes(input.lodging) ? input.lodging : "mid";
    const existing = input.id ? db.members.find((mem) => mem.id === input.id && mem.tripId === trip.id) : undefined;
    if (existing) {
      Object.assign(existing, { name, budgetMin, budgetMax, freeFrom, freeTo, blackouts, length, vibes, lodging });
      await writeDb(db);
      return existing;
    }
    const member: Member = {
      id: crypto.randomUUID(),
      tripId: trip.id,
      name,
      budgetMin,
      budgetMax,
      freeFrom,
      freeTo,
      blackouts,
      length,
      vibes,
      lodging,
      createdAt: new Date().toISOString(),
    };
    db.members.push(member);
    await writeDb(db);
    return member;
  });
}

export function toggleHeart(
  code: string,
  memberId: string,
  targetType: HeartType,
  targetId: string,
): Promise<Bundle | null> {
  return locked(async () => {
    const db = await readDb();
    const trip = db.trips.find((t) => t.code === code);
    if (!trip) return null;
    const member = db.members.find((mem) => mem.id === memberId && mem.tripId === trip.id);
    if (!member) return null;
    if (targetType !== "itinerary" && targetType !== "city" && targetType !== "activity") return null;
    const idx = db.hearts.findIndex(
      (heart) =>
        heart.tripId === trip.id &&
        heart.memberId === memberId &&
        heart.targetType === targetType &&
        heart.targetId === targetId,
    );
    if (idx >= 0) db.hearts.splice(idx, 1);
    else {
      db.hearts.push({
        id: crypto.randomUUID(),
        tripId: trip.id,
        memberId,
        targetType,
        targetId: String(targetId).slice(0, 80),
      });
    }
  await writeDb(db);
  return bundleOf(db, code);
  });
}

export function toggleCheck(code: string, memberId: string, item: string): Promise<Bundle | null> {
  return locked(async () => {
    const db = await readDb();
    db.checks = db.checks || [];
    const trip = db.trips.find((t) => t.code === code);
    if (!trip) return null;
    const member = db.members.find((mem) => mem.id === memberId && mem.tripId === trip.id);
    if (!member) return null;
    if (!DEPOSITS.includes(item as DepositItem)) return null;
    const deposit = item as DepositItem;
    const idx = db.checks.findIndex((check) => check.tripId === trip.id && check.memberId === memberId && check.item === deposit);
    if (idx >= 0) db.checks.splice(idx, 1);
    else db.checks.push({ id: crypto.randomUUID(), tripId: trip.id, memberId, item: deposit });
    await writeDb(db);
    return bundleOf(db, code);
  });
}
