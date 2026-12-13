/**
 * Typical mid-June weather, rounded: the average daily high and the local sunset time.
 * Normals, not a forecast. They help plan the day (beach before noon, dinner after sunset).
 */
const JUNE: Record<string, { highF: number; sunset: string }> = {
  rome: { highF: 83, sunset: "8:45 PM" },
  florence: { highF: 84, sunset: "8:50 PM" },
  cinque: { highF: 79, sunset: "9:00 PM" },
  amalfi: { highF: 80, sunset: "8:40 PM" },
  athens: { highF: 87, sunset: "8:50 PM" },
  santorini: { highF: 80, sunset: "8:25 PM" },
  naxos: { highF: 80, sunset: "8:35 PM" },
  paros: { highF: 80, sunset: "8:35 PM" },
  milos: { highF: 80, sunset: "8:40 PM" },
  mykonos: { highF: 79, sunset: "8:35 PM" },
};

export function juneWeather(cityId: string | null) {
  return cityId ? JUNE[cityId] || null : null;
}

export function weatherLine(cityId: string | null) {
  const w = juneWeather(cityId);
  return w ? `In June, highs around ${w.highF}°F and sunset about ${w.sunset}` : null;
}
