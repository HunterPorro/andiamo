import type { PlanStop } from "./logic";

/**
 * Three-letter codes for the trip header and the invite card.
 * Airport codes where a stop has an airport people would recognize, otherwise a short city code.
 */
const STOP_CODES: Record<string, string> = {
  rome: "ROM",
  florence: "FLR",
  cinque: "CQT",
  amalfi: "AMF",
  athens: "ATH",
  santorini: "JTR",
  naxos: "JNX",
  paros: "PAS",
  milos: "MLO",
  mykonos: "JMK",
};

export function stopCode(stop: Pick<PlanStop, "cityId" | "name">) {
  if (stop.cityId && STOP_CODES[stop.cityId]) return STOP_CODES[stop.cityId];
  const letters = stop.name.replace(/[^A-Za-z]/g, "");
  return (letters.slice(0, 3) || "???").toUpperCase();
}

/** Home airport, then each stop, then home. Long routes keep the first and last stops and fold the middle. */
export function routeCodes(stops: Pick<PlanStop, "cityId" | "name">[], home = "PHL", max = 5): string[] {
  const codes = stops.map(stopCode);
  const middle = codes.length > max ? [...codes.slice(0, max - 2), "…", codes[codes.length - 1]] : codes;
  return [home, ...middle, home];
}
