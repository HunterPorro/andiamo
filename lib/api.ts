/**
 * Browser-side client for the trip API.
 *
 * Every mutation returns the whole trip bundle, so callers can drop the result straight into
 * state. Errors carry the server's message, which is written to be shown to people as is.
 */
import type { PlanStop } from "./logic";
import type { Bundle, DepositItem, HeartType, Member, MemberInput, PayMethod, PoolKind, Reservation, Trip } from "./types";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(url: string, init: RequestInit & { json?: unknown } = {}, fallback = "Something went wrong."): Promise<T> {
  const { json, ...rest } = init;
  const res = await fetch(url, {
    cache: "no-store",
    ...rest,
    ...(json === undefined
      ? {}
      : { method: rest.method || "POST", headers: { "Content-Type": "application/json", ...rest.headers }, body: JSON.stringify(json) }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(typeof body?.error === "string" ? body.error : fallback, res.status);
  return body as T;
}

export function createTrip(name: string, route?: string) {
  return request<Trip>("/api/trips", { json: { name, route } }, "Could not start that trip.");
}

export function tripApi(code: string) {
  const base = `/api/trips/${encodeURIComponent(code)}`;
  const post = (path: string, json: unknown, fallback: string) => request<Bundle>(`${base}${path}`, { json }, fallback);

  return {
    /** Ask for a reworked route. Uses Grok when the server has a key, otherwise the built-in suggestion. */
    suggestPlan: (stops: PlanStop[]) =>
      request<{ source: string; summary: string; stops: PlanStop[]; note?: string }>(
        `${base}/plan`,
        { json: { stops } },
        "Could not get a suggestion.",
      ),

    load: () => request<Bundle>(base, {}, "Could not load the trip."),

    saveMember: (input: MemberInput) => request<Member>(`${base}/members`, { json: input }, "Could not save your answers."),
    heart: (memberId: string, targetType: HeartType, targetId: string) =>
      post("/hearts", { memberId, targetType, targetId }, "Could not save that heart."),
    toggleDeposit: (memberId: string, item: DepositItem) => post("/checks", { memberId, item }, "Could not update that deposit."),

    addPool: (input: {
      title: string;
      kind: PoolKind;
      total: number;
      due: string;
      note?: string;
      link?: string;
      shares?: unknown;
      by?: string;
    }) => post("/wallet", { action: "pool", ...input }, "Could not add that to the wallet."),
    addExpense: (input: { payerId: string; title: string; amount: number; currency: string; memberIds?: string[] }) =>
      post("/wallet", { action: "expense", ...input }, "Could not add that expense."),
    markPaid: (poolId: string, memberId: string, method: PayMethod) =>
      post("/wallet", { action: "paid", poolId, memberId, method }, "Could not mark that share."),
    saveSettings: (input: { policy?: string; passStripeFee?: boolean; venmo?: string; zelle?: string }) =>
      post("/wallet", { action: "settings", ...input }, "Could not save that."),
    startCheckout: (poolId: string, memberId: string) =>
      request<{ url: string; demo?: boolean }>(`${base}/wallet/checkout`, { json: { poolId, memberId } }, "Checkout did not start."),

    addPlanItem: (input: { date: string; slot: string; title: string; kind?: string; memberId?: string }) =>
      post("/plan-items", { action: "add", ...input }, "Could not update the itinerary."),
    movePlanItem: (id: string, date: string, slot: string) =>
      post("/plan-items", { action: "move", id, date, slot }, "Could not move that."),
    removePlanItem: (id: string) => post("/plan-items", { action: "remove", id }, "Could not remove that."),

    saveArrival: (input: { memberId: string; airport: string; arriveAt: string; flight?: string; origin?: string }) =>
      post("/arrivals", input, "Could not save that flight."),
    removeArrival: (memberId: string) =>
      request<Bundle>(`${base}/arrivals`, { method: "DELETE", json: { memberId } }, "Could not remove that flight."),

    addReservation: (input: Partial<Omit<Reservation, "id" | "tripId" | "createdAt">>) =>
      post("/reservations", input, "Could not save that booking."),
    removeReservation: (id: string) =>
      request<Bundle>(`${base}/reservations`, { method: "DELETE", json: { id } }, "Could not remove that booking."),

    createPoll: (input: { question: string; options: string[]; deadline: string; memberId?: string }) =>
      post("/polls", { action: "create", ...input }, "A poll needs a question and two choices."),
    vote: (pollId: string, memberId: string, optionId: string) =>
      post("/polls", { action: "vote", pollId, memberId, optionId }, "Could not save that vote."),

    togglePacked: (itemId: string, memberId: string) => post("/pack", { itemId, memberId }, "Could not update that item."),
    addPackItem: (input: { title: string; detail?: string; scope: string }) =>
      post("/pack", { action: "add", ...input }, "Could not add that item."),
  };
}

export type TripApi = ReturnType<typeof tripApi>;

export function errorMessage(err: unknown, fallback = "Something went wrong.") {
  return err instanceof Error && err.message ? err.message : fallback;
}
