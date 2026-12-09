import type { Heart, Member, Vibe } from "./types";

export type Rec = {
  id: string;
  name: string;
  kind: "city" | "island" | "day";
  country: string;
  blurb: string;
  priceFrom: number;
  bestFor: string;
  near: string;
  hours: string;
  vibes: Vibe[];
  image: string;
  alt: string;
};

export const RECS: Rec[] = [
  {
    id: "positano",
    name: "Positano",
    kind: "day",
    country: "Italy",
    blurb: "One cliff afternoon. Sleep in Amalfi or Praiano and ferry over, or the beds eat the budget.",
    priceFrom: 45,
    bestFor: "A day, not a base",
    near: "amalfi",
    hours: "20 minutes by ferry from Amalfi",
    vibes: ["beaches"],
    image: "https://images.unsplash.com/photo-1534113414509-0eec2bfb493f?auto=format&fit=crop&w=1200&q=70",
    alt: "Stacked houses above the beach in Positano",
  },
  {
    id: "siena",
    name: "Siena",
    kind: "day",
    country: "Italy",
    blurb: "A hill town you can do between Florence nights. The campo is the whole point.",
    priceFrom: 20,
    bestFor: "A quieter day than Florence",
    near: "florence",
    hours: "1.5 hours by bus from Florence",
    vibes: ["history", "food"],
    image: "https://images.unsplash.com/photo-1543429257-3eb0b65d9c58?auto=format&fit=crop&w=1200&q=70",
    alt: "Siena’s main square",
  },
  {
    id: "bologna",
    name: "Bologna",
    kind: "city",
    country: "Italy",
    blurb: "Porticoes and a food city that is not priced like Florence in June.",
    priceFrom: 70,
    bestFor: "Eating, without the museum lines",
    near: "florence",
    hours: "35 minutes by train from Florence",
    vibes: ["food", "history"],
    image: "https://images.unsplash.com/photo-1515542622106-78bda8ba0e5b?auto=format&fit=crop&w=1200&q=70",
    alt: "An Italian town street",
  },
  {
    id: "matera",
    name: "Matera",
    kind: "city",
    country: "Italy",
    blurb: "The cave city. A detour, not a stop on the sample route, and that is why it stays quiet.",
    priceFrom: 80,
    bestFor: "Somewhere that does not feel like the group chat’s mood board",
    near: "amalfi",
    hours: "About 4 hours by train and bus from Naples",
    vibes: ["history", "hiking"],
    image: "https://images.unsplash.com/photo-1613395877344-13d4a8e0d49e?auto=format&fit=crop&w=1200&q=70",
    alt: "Stone houses of the Sassi in Matera",
  },
  {
    id: "como",
    name: "Lake Como",
    kind: "day",
    country: "Italy",
    blurb: "A ferry day if the group is already north. Do not add it to a Rome-and-islands week.",
    priceFrom: 35,
    bestFor: "A lake day, if you are already in the north",
    near: "florence",
    hours: "About 4 hours by train from Florence, via Milan",
    vibes: ["hiking", "food"],
    image: "https://images.unsplash.com/photo-1529260830199-42c24126f198?auto=format&fit=crop&w=1200&q=70",
    alt: "A lakeside town",
  },
  {
    id: "milos",
    name: "Milos",
    kind: "island",
    country: "Greece",
    blurb: "The volcanic beaches. A boat day, not a bus day, and cheaper than Mykonos in June.",
    priceFrom: 90,
    bestFor: "Swimming, if the wind allows",
    near: "naxos",
    hours: "A ferry from Naxos or Athens, often 2–5 hours",
    vibes: ["beaches", "islands"],
    image: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cd/Sarakiniko_Beach_on_Milos_Island%2C_Greece_with_a_view_of_the_Aegean_Sea.jpg/1280px-Sarakiniko_Beach_on_Milos_Island%2C_Greece_with_a_view_of_the_Aegean_Sea.jpg",
    alt: "White rock cove at Sarakiniko, Milos",
  },
  {
    id: "hydra",
    name: "Hydra",
    kind: "island",
    country: "Greece",
    blurb: "No cars. A harbor town that stays quieter than Mykonos because the boats leave at night.",
    priceFrom: 60,
    bestFor: "A quiet island day from Athens",
    near: "athens",
    hours: "1.5–2 hours by hydrofoil from Piraeus",
    vibes: ["islands", "hiking"],
    image: "https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&w=1200&q=70",
    alt: "A Greek island harbor",
  },
  {
    id: "meteora",
    name: "Meteora",
    kind: "day",
    country: "Greece",
    blurb: "Monasteries on rock pillars. A long day from Athens, worth it if someone hearted history.",
    priceFrom: 55,
    bestFor: "The history people, on a spare day",
    near: "athens",
    hours: "About 4.5 hours by train and bus from Athens",
    vibes: ["history", "hiking"],
    image: "https://images.unsplash.com/photo-1603565816030-6b389eeb23cb?auto=format&fit=crop&w=1200&q=70",
    alt: "Rock pillars and a monastery",
  },
];

export function recById(id: string) {
  return RECS.find((rec) => rec.id === id);
}

const NEAR: Record<string, string[]> = {
  rome: ["siena", "matera"],
  florence: ["siena", "bologna", "como"],
  amalfi: ["positano", "matera"],
  athens: ["hydra", "meteora"],
  naxos: ["milos", "hydra"],
  paros: ["milos", "hydra"],
  milos: ["hydra", "meteora"],
  mykonos: ["milos", "hydra"],
  santorini: ["milos", "hydra"],
  cinque: ["positano", "siena"],
};

export function gemsNear(cityId: string) {
  const ids = NEAR[cityId] || ["positano", "siena", "hydra"];
  return ids.map((id) => recById(id)).filter((rec): rec is Rec => Boolean(rec)).slice(0, 3);
}

export function rankRecs(members: Member[], hearts: Heart[], ceiling: number) {
  const vibes = {} as Record<Vibe, number>;
  members.forEach((member) => member.vibes.forEach((vibe) => (vibes[vibe] = (vibes[vibe] || 0) + 1)));
  const saved = new Set(hearts.map((heart) => heart.targetId));
  return RECS.map((rec) => {
    const matched = rec.vibes.filter((vibe) => vibes[vibe]);
    let score = matched.reduce((sum, vibe) => sum + vibes[vibe], 0);
    if (saved.has(rec.id)) score += 4;
    const stretch = ceiling > 0 && rec.priceFrom > 100 && ceiling <= 1800;
    if (stretch) score -= 1;
    const reasons = [
      matched.length
        ? `Fits ${matched.join(" and ")} from the survey.`
        : "A change of pace from the places already on the route.",
      saved.has(rec.id) ? "Someone already saved it." : "",
      ceiling && rec.priceFrom <= 80 ? `About $${rec.priceFrom} extra, which still fits a tight week.` : "",
    ].filter(Boolean);
    return { ...rec, score, reasons };
  }).sort((a, b) => b.score - a.score || a.priceFrom - b.priceFrom);
}

export function cannedDiscover(prompt: string) {
  const text = prompt.toLowerCase();
  const quieter = /quiet|calmer|less party|not mykonos|smaller/.test(text);
  const food = /food|eat|dinner/.test(text);
  const beach = /beach|swim|island/.test(text);
  let ids = RECS.map((rec) => rec.id);
  if (quieter) ids = ["hydra", "matera", "siena", "meteora"];
  else if (food) ids = ["bologna", "siena", "positano"];
  else if (beach) ids = ["milos", "hydra", "positano"];
  return ids
    .map((id) => recById(id))
    .filter((rec): rec is Rec => Boolean(rec))
    .map((rec) => ({
      ...rec,
      reasons: [quieter ? "Quieter than Mykonos, and still a real place to spend a day." : rec.blurb, rec.hours, `From about $${rec.priceFrom}.`],
    }));
}
