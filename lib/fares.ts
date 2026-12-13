export type Fare = {
  id: string;
  airline: string;
  from: string;
  to: string;
  returnFrom: string;
  depart: string;
  ret: string;
  stops: number;
  minutes: number;
  price: number;
  sample: boolean;
};

const AIRLINES = [
  { airline: "Norse", from: "JFK", stops: 1, minutes: 680, price: 780 },
  { airline: "American", from: "PHL", stops: 1, minutes: 760, price: 1190 },
  { airline: "Delta", from: "JFK", stops: 0, minutes: 520, price: 1460 },
  { airline: "United", from: "EWR", stops: 1, minutes: 710, price: 1040 },
  { airline: "ITA Airways", from: "JFK", stops: 0, minutes: 500, price: 1320 },
  { airline: "Lufthansa", from: "PHL", stops: 1, minutes: 800, price: 1110 },
  { airline: "Air France", from: "EWR", stops: 1, minutes: 690, price: 980 },
  { airline: "British Airways", from: "JFK", stops: 1, minutes: 640, price: 1250 },
];

export function sampleFares(origin: string, depart: string, ret: string, returnFrom: string): Fare[] {
  const from = origin.toUpperCase();
  return AIRLINES.map((row, index) => ({
    id: `sample-${row.airline}-${index}`,
    airline: row.airline,
    from: row.from,
    to: "FCO",
    returnFrom: returnFrom || "FCO",
    depart,
    ret,
    stops: row.stops,
    minutes: row.minutes + (returnFrom && returnFrom !== "FCO" ? 40 : 0),
    price: row.price + (from === "PHL" && row.from !== "PHL" ? 80 : 0),
    sample: true,
  })).sort((a, b) => Number(a.from !== from) - Number(b.from !== from) || a.price - b.price);
}

export function calendarStrip(anchor: string, base: number) {
  const [y, m, d] = anchor.split("-").map(Number);
  const start = new Date(Date.UTC(y, m - 1, d));
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(start);
    day.setUTCDate(start.getUTCDate() + index - 3);
    const iso = day.toISOString().slice(0, 10);
    const wobble = [90, 40, 20, 0, 70, 110, 50][index];
    return { date: iso, price: base + wobble };
  });
}

export function durationLabel(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${m.toString().padStart(2, "0")}m`;
}

type LiveRow = {
  price?: number;
  airline?: string;
  origin?: string;
  destination?: string;
  duration?: number;
  transfers?: number;
  departure_at?: string;
  return_at?: string;
};

export function faresFromTravelpayouts(rows: LiveRow[], depart: string, ret: string, returnFrom: string): Fare[] {
  return rows
    .filter((row) => typeof row.price === "number")
    .slice(0, 12)
    .map((row, index) => ({
      id: `live-${index}`,
      airline: row.airline || "Airline",
      from: row.origin || "NYC",
      to: row.destination || "ROM",
      returnFrom: returnFrom || row.destination || "ROM",
      depart: row.departure_at?.slice(0, 10) || depart,
      ret: row.return_at?.slice(0, 10) || ret,
      stops: row.transfers || 0,
      minutes: row.duration || 700,
      price: Math.round(row.price || 0),
      sample: false,
    }));
}

const AIRLINE_CODES: Record<string, string> = {
  Norse: "N0",
  American: "AA",
  Delta: "DL",
  United: "UA",
  "ITA Airways": "AZ",
  Lufthansa: "LH",
  "Air France": "AF",
  "British Airways": "BA",
};

/** Two-letter mark for the fare row. Live results may already be a code. */
export function airlineMark(airline: string) {
  if (AIRLINE_CODES[airline]) return AIRLINE_CODES[airline];
  if (/^[A-Z0-9]{2}$/.test(airline)) return airline;
  const words = airline.split(/\s+/).filter(Boolean);
  return (words.length > 1 ? words[0][0] + words[1][0] : airline.slice(0, 2)).toUpperCase();
}

export function stopsLabel(stops: number) {
  return stops === 0 ? "Nonstop" : stops === 1 ? "1 stop" : `${stops} stops`;
}
