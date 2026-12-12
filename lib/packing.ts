import type { PackCheck, PackItem, PackScope } from "./types";

export const PACK_DEFAULTS: Omit<PackItem, "tripId">[] = [
  {
    id: "passport",
    title: "Passport valid 3+ months after you leave Schengen",
    detail: "Italy and Greece are in Schengen. The passport should still be valid for three months after the day you fly home.",
    scope: "personal",
  },
  {
    id: "etias",
    title: "ETIAS note for 2027",
    detail:
      "US travelers are expected to need an ETIAS travel authorization before this trip. It is not a visa. Check the official EU site closer to departure.",
    scope: "personal",
  },
  {
    id: "adapter",
    title: "EU plug adapter",
    detail: "Type C or F. One per person is enough. The villa will not have a pile of them.",
    scope: "personal",
  },
  {
    id: "ferry-tickets",
    title: "Ferry tickets saved offline",
    detail: "Download the PDF. Port wifi is worse than you think.",
    scope: "personal",
  },
  {
    id: "confirmations",
    title: "Booking confirmations in one shared folder",
    detail: "Flights, the villa, and the ferry. One link the whole group can open.",
    scope: "shared",
  },
  {
    id: "first-aid",
    title: "Small first-aid kit",
    detail: "Blister plasters and pain relief. One kit for the group.",
    scope: "shared",
  },
  {
    id: "battery",
    title: "Portable battery",
    detail: "For the ferry and the train. Share one if the group is traveling together.",
    scope: "shared",
  },
];

export function demoPackChecks(tripId: string): PackCheck[] {
  const row = (id: string, itemId: string, memberId: string): PackCheck => ({ id, tripId, itemId, memberId });
  return [
    row("pc1", "passport", "maya"),
    row("pc2", "passport", "jordan"),
    row("pc3", "etias", "maya"),
    row("pc4", "confirmations", "group"),
  ];
}

export function packList(tripId: string, extra: PackItem[]): PackItem[] {
  const defaults = PACK_DEFAULTS.map((item) => ({ ...item, tripId }));
  const ids = new Set(defaults.map((item) => item.id));
  return [...defaults, ...extra.filter((item) => !ids.has(item.id))];
}

export function displayPackChecks(demo: boolean | undefined, tripId: string, checks: PackCheck[]) {
  if (checks.length) return checks;
  return demo ? demoPackChecks(tripId) : [];
}

export function isPacked(checks: PackCheck[], itemId: string, scope: PackScope, memberId: string | null) {
  if (scope === "shared") return checks.some((check) => check.itemId === itemId);
  if (!memberId) return false;
  return checks.some((check) => check.itemId === itemId && check.memberId === memberId);
}

export function packedCount(checks: PackCheck[], itemId: string, memberIds: string[]) {
  return memberIds.filter((id) => checks.some((check) => check.itemId === itemId && check.memberId === id)).length;
}
