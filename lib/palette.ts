/**
 * Colors that have to live in JavaScript: map lines, chart segments, avatars, the QR code.
 * Keep these in step with the custom properties at the top of app/styles/tokens.css.
 */
export const palette = {
  ink: "#15233a",
  inkSoft: "#586274",
  sea: "#1d5bb8",
  seaDeep: "#12346b",
  coral: "#c8402f",
  lemon: "#f3d23c",
  ochre: "#b7791f",
  olive: "#4f6b2a",
  plum: "#7a3e6b",
  stone: "#9aa3a0",
  plaster: "#f5f6f2",
  white: "#ffffff",
} as const;

/** One color per route so the map, the cards, and the legend agree. */
export const ROUTE_COLORS: Record<string, string> = {
  "week-value": palette.sea,
  "week-classic": palette.coral,
  "two-openjaw": palette.olive,
  "two-classic": palette.plum,
};

export function routeColor(id: string) {
  return ROUTE_COLORS[id] || palette.sea;
}

/** Cost breakdown segments, used by every chart that splits a per-person total. */
export const COST_COLORS = {
  flights: palette.ink,
  lodging: palette.sea,
  food: palette.ochre,
  transport: palette.olive,
  tickets: palette.coral,
  extra: palette.plum,
} as const;

const AVATARS = [palette.sea, palette.coral, palette.olive, palette.plum, palette.seaDeep, palette.ochre];

/** Stable color for a person, so Maya is the same color on every screen. */
export function avatarColor(seed: string) {
  let hash = 0;
  for (const ch of seed) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATARS[hash % AVATARS.length];
}
