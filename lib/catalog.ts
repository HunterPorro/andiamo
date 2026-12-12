import type { Lodging, Range, Vibe } from "./types";
import { recById } from "./recs";

export type Block = { title: string; detail: string };
export type Parts = { lodging: Range; food: Range; transport: Range };

export type Dest = {
  id: string;
  name: string;
  badge: string;
  blurb: string;
  june: string;
  vibes: Vibe[];
  image: string;
  stayCity: string;
  sky: string;
  place: string;
  flights: Range;
  w1: Parts;
  w2: Parts;
  total1: Range;
  total2: Range;
  blocks1: Block[];
  blocks2: Block[];
  fareNote?: string;
};

export type Activity = {
  id: string;
  kind: "see" | "eat" | "do";
  name: string;
  note: string;
  href: string;
  link: string;
};

export type City = {
  id: string;
  name: string;
  country: string;
  lat: number;
  lng: number;
  blurb: string;
  image: string;
  activities: Activity[];
};

export type RouteStop = { cityId: string; nights: number };

export type TripRoute = {
  id: string;
  name: string;
  weeks: 1 | 2;
  summary: string;
  openJaw: string;
  stops: RouteStop[];
};

export type Leg = {
  from: string;
  to: string;
  mode: string;
  time: string;
  cost: string;
  tip: string;
  href: string;
  link: string;
};

const R = (lo: number, hi: number): Range => ({ lo, hi });

export const DESTINATIONS: Dest[] = [
  {
    id: "puerto-rico",
    name: "Puerto Rico",
    badge: "Ultra-budget",
    blurb: "No passport for US citizens. San Juan, El Yunque, and Culebra by ferry.",
    june: "Hot and humid. Hurricane season starts June 1.",
    vibes: ["beaches"],
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4d/USA-2016-Puerto_Rico-San_Juan-Castillo_San_Felipe_del_Morro_10.jpg/1280px-USA-2016-Puerto_Rico-San_Juan-Castillo_San_Felipe_del_Morro_10.jpg",
    stayCity: "San Juan",
    sky: "sju",
    place: "San Juan",
    flights: R(200, 450),
    w1: { lodging: R(175, 315), food: R(175, 315), transport: R(50, 100) },
    w2: { lodging: R(350, 630), food: R(350, 630), transport: R(100, 200) },
    total1: R(600, 1200),
    total2: R(1000, 1900),
    fareNote: "Spirit stopped flying PHL to SJU in November 2026. Frontier, JetBlue, and American still do.",
    blocks1: [
      { title: "Days 1–2 · San Juan", detail: "Old San Juan and a swim. Fondas and kioskos run about $8–15 a meal." },
      {
        title: "Day 3 · El Yunque",
        detail:
          "Rainforest day trip, night back in San Juan. Share a car only for days you leave the city ($40–70 a day before splitting).",
      },
      {
        title: "Days 4–6 · Culebra",
        detail: "Ferry from Ceiba, about $2.25 each way. Rental cars cannot cross. Flamenco Beach is the point.",
      },
      { title: "Day 7 · Fly home", detail: "Back through San Juan. One week in the researched range is about $600–$1,200." },
    ],
    blocks2: [
      { title: "Week 1 · San Juan and Culebra", detail: "Same shape as the one-week trip: city, rainforest, ferry to Culebra." },
      {
        title: "Week 2 · Rincón",
        detail: "Add the west coast and a rental car split four ways, then fly home from San Juan. Two weeks lands around $1,000–$1,900.",
      },
    ],
  },
  {
    id: "yucatan",
    name: "Yucatán, Mexico",
    badge: "Ultra-budget",
    blurb: "Cancún flight, then Tulum, Valladolid, and Mérida by bus.",
    june: "About 88°F, humid, rainy-season showers. Hurricane season has started.",
    vibes: ["beaches", "history", "food"],
    image: "https://images.unsplash.com/photo-1518638150340-f706e86654de?auto=format&fit=crop&w=1400&q=70",
    stayCity: "Tulum",
    sky: "cun",
    place: "Cancun",
    flights: R(350, 600),
    w1: { lodging: R(140, 280), food: R(105, 210), transport: R(50, 100) },
    w2: { lodging: R(280, 560), food: R(210, 420), transport: R(100, 200) },
    total1: R(650, 1200),
    total2: R(950, 1800),
    fareNote: "Sampled PHL–Cancún fares sit roughly in a $350–$600 band. Nonstop exists.",
    blocks1: [
      { title: "Days 1–3 · Tulum town", detail: "Stay in town, not the hotel zone. Cenotes and the beach. Colectivos run about $1–4." },
      { title: "Days 4–5 · Valladolid", detail: "Base for Chichén Itzá and cenotes. ADO bus between towns." },
      {
        title: "Days 6–7 · Mérida",
        detail: "Evenings in the center, then bus back toward Cancún to fly home. A comida corrida lunch is about $7–9.",
      },
    ],
    blocks2: [
      { title: "Week 1 · Tulum, Valladolid, Mérida", detail: "The one-week loop by ADO bus. Cancún to Mérida is about $32–54." },
      { title: "Week 2 · Bacalar or Holbox", detail: "Add Bacalar and Isla Holbox or Isla Mujeres, then fly home from Cancún." },
    ],
  },
  {
    id: "dominican",
    name: "Dominican Republic",
    badge: "Ultra-budget",
    blurb: "Santo Domingo, then Samaná and Las Terrenas.",
    june: "Hot and humid. Hurricane season has started.",
    vibes: ["beaches"],
    image: "https://upload.wikimedia.org/wikipedia/commons/d/d5/Santo_Domingo%2C_Dominican_Republic._Streets_of_Colonial_zone.jpg",
    stayCity: "Santo Domingo",
    sky: "sdq",
    place: "Santo Domingo",
    flights: R(400, 650),
    w1: { lodging: R(105, 245), food: R(85, 175), transport: R(40, 90) },
    w2: { lodging: R(210, 490), food: R(170, 350), transport: R(80, 160) },
    total1: R(650, 1150),
    total2: R(850, 1650),
    fareNote: "PHL–Santo Domingo has averaged about $455 in June samples. NYC to Punta Cana is often $355–$470.",
    blocks1: [
      { title: "Days 1–3 · Santo Domingo", detail: "Colonial zone. Comedor meals are about $3–6." },
      {
        title: "Days 4–7 · Samaná and Las Terrenas",
        detail: "Caribe Tours is about $9 to Samaná. Guaguas run $1–5. Beach days, then back to SDQ.",
      },
    ],
    blocks2: [
      { title: "Week 1 · Santo Domingo and Samaná", detail: "City plus the peninsula." },
      { title: "Week 2 · Coast", detail: "Add Punta Cana or Puerto Plata for a straighter beach week." },
    ],
  },
  {
    id: "us-parks",
    name: "US parks road trip",
    badge: "Ultra-budget",
    blurb: "Drive from Villanova. One car, four people, Shenandoah and the Smokies.",
    june: "Green and warm. This is the roughest estimate in the set, because it assumes you camp and share one car.",
    vibes: ["hiking"],
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/91/Meadow_in_the_Smoky_Mountains_%2841665h%29.jpg/1280px-Meadow_in_the_Smoky_Mountains_%2841665h%29.jpg",
    stayCity: "Shenandoah National Park",
    sky: "",
    place: "",
    flights: R(0, 0),
    w1: { lodging: R(70, 175), food: R(140, 245), transport: R(150, 300) },
    w2: { lodging: R(140, 350), food: R(280, 490), transport: R(300, 600) },
    total1: R(350, 750),
    total2: R(700, 1450),
    fareNote: "No flights in this version. The America the Beautiful pass is $80 per vehicle. Tent sites are about $15–35 a night.",
    blocks1: [
      { title: "Days 1–3 · Shenandoah", detail: "Skyline Drive and short hikes. Split gas and one campsite four ways." },
      {
        title: "Days 4–7 · Great Smoky Mountains",
        detail: "Continue on the Blue Ridge Parkway. Rental cars run about $40–85 a day before the split, if you don't already have a car.",
      },
    ],
    blocks2: [
      { title: "Week 1 · Virginia and the Smokies", detail: "The one-week drive, slower." },
      { title: "Week 2 · Acadia, or fly west", detail: "Add Acadia by car, or fly toward Utah. Western flights are not in this estimate." },
    ],
  },
  {
    id: "colombia",
    name: "Colombia",
    badge: "Cheaper long haul",
    blurb: "Bogotá, Medellín, and Cartagena. The cheapest trip that still feels far away.",
    june: "Transition month: afternoon showers in Bogotá and Medellín, hotter and drier in Cartagena.",
    vibes: ["food", "history", "nightlife"],
    image: "https://images.unsplash.com/photo-1583531352515-8884af319dc1?auto=format&fit=crop&w=1400&q=70",
    stayCity: "Cartagena",
    sky: "bog",
    place: "Bogota",
    flights: R(450, 800),
    w1: { lodging: R(140, 280), food: R(85, 175), transport: R(80, 200) },
    w2: { lodging: R(280, 560), food: R(170, 350), transport: R(200, 400) },
    total1: R(750, 1450),
    total2: R(1100, 2100),
    fareNote:
      "NYC–Bogotá has averaged about $547 in June, with fares from about $371. Budget airlines often exclude bags, so compare the total.",
    blocks1: [
      { title: "Days 1–3 · Bogotá", detail: "Altitude, coffee, and the old center. Take the first day slowly." },
      { title: "Days 4–5 · Medellín", detail: "A cheap domestic hop or bus. Backpacker days here are often reported around $40." },
      { title: "Days 6–7 · Cartagena", detail: "The Caribbean piece. Bogotá–Cartagena one way is about $50–$180." },
    ],
    blocks2: [
      { title: "Week 1 · Bogotá, Medellín, Cartagena", detail: "The city triangle." },
      { title: "Week 2 · Coffee region", detail: "Add the coffee axis and another coast day before flying home." },
    ],
  },
  {
    id: "portugal-spain",
    name: "Portugal + Spain",
    badge: "Plan A for less",
    blurb: "Lisbon and Madrid in a week. Add Porto and Barcelona if you have two.",
    june: "Warm and sunny. Lisbon’s Saint Anthony festivals peak on June 12.",
    vibes: ["food", "history", "beaches"],
    image: "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/62/Tram_28_Lisbon_Portuguese.jpg/1280px-Tram_28_Lisbon_Portuguese.jpg",
    stayCity: "Lisbon",
    sky: "lis",
    place: "Lisbon",
    flights: R(800, 1300),
    w1: { lodging: R(250, 450), food: R(200, 350), transport: R(80, 180) },
    w2: { lodging: R(500, 900), food: R(400, 700), transport: R(200, 400) },
    total1: R(1350, 2300),
    total2: R(1900, 3300),
    fareNote:
      "Sampled Lisbon nonstop was about $818 from JFK and $1,308 from PHL. Madrid from PHL was about $1,190. Price JFK and EWR, not only PHL.",
    blocks1: [
      { title: "Days 1–3 · Lisbon", detail: "Alfama, a tram, a day at the river or a train to the coast. Dorms are often €18–30." },
      {
        title: "Days 4–7 · Madrid",
        detail: "A cheap flight or train over. Neighborhoods, a market lunch, one museum. Fly home from Madrid.",
      },
    ],
    blocks2: [
      {
        title: "Lisbon 4 nights, Porto 2",
        detail: "TAP’s free stopover (up to 10 days in Lisbon or Porto) fits this trip. No extra airfare.",
      },
      {
        title: "Madrid 4, Barcelona 4",
        detail: "Book the Madrid–Barcelona AVE early: about €15–20, or about €95 if you wait. Fly home from Barcelona.",
      },
    ],
  },
  {
    id: "peru",
    name: "Peru",
    badge: "Long haul",
    blurb: "Lima, then Cusco, the Sacred Valley, and Machu Picchu.",
    june: "Dry season in the Andes: sunny days, cold nights. Entry and train tickets sell out.",
    vibes: ["history", "hiking"],
    image: "https://images.unsplash.com/photo-1587595431973-160d0d94add1?auto=format&fit=crop&w=1400&q=70",
    stayCity: "Cusco",
    sky: "lim",
    place: "Lima",
    flights: R(700, 1000),
    w1: { lodging: R(100, 250), food: R(70, 175), transport: R(350, 550) },
    w2: { lodging: R(200, 500), food: R(150, 350), transport: R(450, 750) },
    total1: R(1200, 2000),
    total2: R(1500, 2600),
    fareNote:
      "NYC–Lima has averaged about $780–$850 in June samples. Machu Picchu (entry, bus, and train, about $230–$300) sits inside getting around, which is why that line is large.",
    blocks1: [
      { title: "Days 1–2 · Lima", detail: "Ceviche and a walk, then the flight to Cusco. Go easy the first afternoon at altitude." },
      {
        title: "Days 3–7 · Cusco and Machu Picchu",
        detail:
          "Sacred Valley, then the train. Book entry and the train as soon as the dates are real. Lima–Cusco flights are estimated at $100–$200.",
      },
    ],
    blocks2: [
      {
        title: "Week 1 · Lima and Machu Picchu",
        detail: "The classic loop. Copa’s Panama stopover can sit on this ticket if you ask at purchase (about $50 in Panama taxes).",
      },
      { title: "Week 2 · Arequipa", detail: "More Andes time. Don’t add hiking days you haven’t acclimated for." },
    ],
  },
  {
    id: "southeast-asia",
    name: "Southeast Asia",
    badge: "Long haul",
    blurb: "Bangkok and central Vietnam, or swap the second stop for Bali.",
    june: "Rainy season in Bangkok, Hanoi, Ho Chi Minh City, and Phuket. Better odds: Bali (dry season), Koh Samui, and central Vietnam.",
    vibes: ["beaches", "food", "islands"],
    image: "https://images.unsplash.com/photo-1508009603885-50cf7c579365?auto=format&fit=crop&w=1400&q=70",
    stayCity: "Bangkok",
    sky: "bkk",
    place: "Bangkok",
    flights: R(1150, 1700),
    w1: { lodging: R(100, 200), food: R(85, 175), transport: R(100, 200) },
    w2: { lodging: R(200, 400), food: R(170, 350), transport: R(200, 400) },
    total1: R(1450, 2300),
    total2: R(1700, 2900),
    fareNote:
      "NYC–Bangkok June medians were about $1,220–$1,240. PHL–Bangkok was about $1,460. Once you're there, days are cheap. The flight is the trip.",
    blocks1: [
      { title: "Days 1–3 · Bangkok", detail: "Temples and food. Street meals keep the daily cost down." },
      { title: "Days 4–7 · Hoi An", detail: "Fly via Da Nang. Bangkok–Hanoi is often $60–$100. Hoi An is a better June bet than Phuket." },
    ],
    blocks2: [
      { title: "Bangkok, then Koh Samui", detail: "Samui is on the drier side of Thailand in June. Skip Phuket if you want sun." },
      { title: "Hoi An or Bali", detail: "Bali is in dry season. Bangkok–Bali is about $135–$145. Pick one second country, not three." },
    ],
  },
  {
    id: "italy-greece",
    name: "Italy + Greece",
    badge: "Plan A",
    blurb: "Rome and Florence, a hop to Athens, then one Cycladic island. The trip this group keeps circling.",
    june: "Warm, long days, and peak prices on Santorini, Mykonos, and the Amalfi Coast. Naxos and Paros are the pressure valve.",
    vibes: ["food", "history", "beaches", "islands"],
    image: "https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=1400&q=70",
    stayCity: "Rome",
    sky: "fco",
    place: "Rome",
    flights: R(1000, 1600),
    w1: { lodging: R(300, 550), food: R(280, 450), transport: R(200, 350) },
    w2: { lodging: R(650, 1100), food: R(550, 900), transport: R(350, 550) },
    total1: R(1800, 3000),
    total2: R(2550, 4150),
    fareNote:
      "Sampled June fares: New York to Rome often about $730–$960, Philadelphia to Rome about $1,150–$1,650. Fly into Rome and home from Athens. That return city is the whole trick.",
    blocks1: [
      { title: "Rome, then Florence", detail: "Two nights each. The train is about 1h 35m and $30–$60 if you book it early." },
      {
        title: "Athens, then one island",
        detail:
          "Fly toward Athens and ferry to Naxos (kinder on the budget) or Santorini (the heart-eyes choice). Home from Athens is simpler than home from the island.",
      },
    ],
    blocks2: [
      {
        title: "Italy southbound",
        detail:
          "Rome, Florence, a night in Cinque Terre if you want the coast, then the Amalfi side. The Cinque Terre to Amalfi jump is a long train day.",
      },
      {
        title: "Athens and the Cyclades",
        detail:
          "Naples to Athens is often $50–$140 and under two hours. Then Santorini and Naxos, or Paros and Naxos if you skip the caldera prices.",
      },
    ],
  },
  {
    id: "japan",
    name: "Japan",
    badge: "Different trip, not a saving",
    blurb: "Tokyo and Kyoto. Add Osaka if you stay two weeks.",
    june: "Rainy season starts around June 7 in Tokyo and Kyoto. June is a wet month, not a cherry-blossom month.",
    vibes: ["food", "history"],
    image: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=1400&q=70",
    stayCity: "Tokyo",
    sky: "tyo",
    place: "Tokyo",
    flights: R(1100, 1700),
    w1: { lodging: R(250, 450), food: R(175, 280), transport: R(150, 250) },
    w2: { lodging: R(500, 900), food: R(350, 550), transport: R(300, 450) },
    total1: R(1650, 2700),
    total2: R(2250, 3600),
    fareNote:
      "Sampled fares ran from about $1,130 up to a June median near $1,570. A 7-day JR Pass is about $330 and only pays off if you ride a lot.",
    blocks1: [
      {
        title: "Days 1–4 · Tokyo",
        detail: "Neighborhoods, one big sight, convenience-store breakfasts without shame. Capsule or hostel beds are often ¥4,500–5,500.",
      },
      { title: "Days 5–7 · Kyoto", detail: "Shinkansen is about $83–$88 one way (¥13,320–14,170). Temples early, before the buses fill." },
    ],
    blocks2: [
      { title: "Tokyo, Kyoto, Osaka", detail: "The classic triangle. Food budget of ¥3,000–4,000 a day is the cheap-meal version." },
      { title: "Hiroshima or Hakone", detail: "Add one side trip. Don't buy a rail pass until the route is real." },
    ],
  },
  {
    id: "south-africa",
    name: "South Africa",
    badge: "Different trip, not a saving",
    blurb: "Cape Town in its winter low season. Winelands in a week, Garden Route if you have two.",
    june: "Winter and low season. Lodging is often 30–40% cheaper. Whales start arriving; Hermanus is better in July–October.",
    vibes: ["food", "hiking"],
    image: "https://images.unsplash.com/photo-1576485290814-1c72aa4bbb8e?auto=format&fit=crop&w=1600&q=70",
    stayCity: "Cape Town",
    sky: "cpt",
    place: "Cape Town",
    flights: R(1500, 2000),
    w1: { lodging: R(175, 315), food: R(140, 245), transport: R(100, 200) },
    w2: { lodging: R(350, 650), food: R(280, 500), transport: R(250, 450) },
    total1: R(1900, 2750),
    total2: R(2400, 3600),
    fareNote:
      "Typical sampled fares were about $1,550–$1,900. The flight is most of a one-week trip. Rate used in the research: about R17.4 to the dollar.",
    blocks1: [
      { title: "Days 1–3 · Cape Town", detail: "Table Mountain on a clear morning, the waterfront, a neighborhood dinner." },
      {
        title: "Days 4–7 · Peninsula and winelands",
        detail: "A shared car for the peninsula and one winelands day. MyCiTi plus the odd Uber is the no-car version in town.",
      },
    ],
    blocks2: [
      { title: "Week 1 · Cape Town", detail: "City, mountain, peninsula, wine." },
      { title: "Week 2 · Garden Route", detail: "A rental car split four ways. Distances are longer than they look." },
    ],
  },
  {
    id: "patagonia",
    name: "Patagonia",
    badge: "Winter there",
    blurb: "El Calafate and the Perito Moreno glacier. June is winter. The famous treks are closed.",
    june: "Highs about 5–6°C, nights below freezing, around 8 hours of daylight. Perito Moreno stays open, roughly 09:00–16:00.",
    vibes: ["hiking"],
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5c/Perito_Moreno_Glacier_Patagonia_Argentina_Luca_Galuzzi_2005.JPG/1280px-Perito_Moreno_Glacier_Patagonia_Argentina_Luca_Galuzzi_2005.JPG",
    stayCity: "El Calafate",
    sky: "fte",
    place: "El Calafate",
    flights: R(1400, 1900),
    w1: { lodging: R(140, 280), food: R(140, 245), transport: R(100, 200) },
    w2: { lodging: R(280, 560), food: R(280, 490), transport: R(200, 400) },
    total1: R(1800, 2650),
    total2: R(2150, 3350),
    fareNote: "NYC to El Calafate is roughly $1,400–$1,900 round trip via Buenos Aires. Hostel beds can be cheap. The flight is not.",
    blocks1: [
      {
        title: "Days 1–2 · Buenos Aires connection",
        detail: "Most itineraries overnight or connect in Buenos Aires. Don't plan a trek the hour you land in Calafate.",
      },
      {
        title: "Days 3–7 · El Calafate",
        detail:
          "Perito Moreno walkways are about $82 with the transfer. The Torres del Paine W and O circuits are closed in June. This is a glacier trip, not a hiking epic.",
      },
    ],
    blocks2: [
      { title: "El Calafate", detail: "Same glacier focus. Extra days do not open the W trek." },
      {
        title: "Buenos Aires",
        detail: "Spend the extra week in the city rather than forcing winter trails. Two weeks is hard to recommend here.",
      },
    ],
  },
];

export const CITIES: City[] = [
  {
    id: "rome",
    name: "Rome",
    country: "Italy",
    lat: 41.8902,
    lng: 12.4922,
    blurb: "Walkable center, late dinners, more ruins than you will finish.",
    image: "https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=1200&q=70",
    activities: [
      {
        id: "rome-colosseum",
        kind: "see",
        name: "Colosseum, Forum, and Palatine",
        note: "Timed entry. Official tickets go first.",
        href: "https://colosseo.it/en/",
        link: "Official site",
      },
      {
        id: "rome-vatican",
        kind: "see",
        name: "Vatican Museums",
        note: "Morning slot. The basilica is a separate line.",
        href: "https://www.museivaticani.va/content/museivaticani/en.html",
        link: "Vatican Museums",
      },
      {
        id: "rome-trastevere",
        kind: "eat",
        name: "Dinner in Trastevere",
        note: "Cacio e pepe and supplì. Leave the main square for the side streets.",
        href: "https://www.getyourguide.com/rome-l33/food-tours-tc107/",
        link: "Food tours",
      },
    ],
  },
  {
    id: "florence",
    name: "Florence",
    country: "Italy",
    lat: 43.7696,
    lng: 11.2558,
    blurb: "A small city that rewards one museum and a lot of wandering.",
    image: "https://images.unsplash.com/photo-1543429257-3eb0b65d9c58?auto=format&fit=crop&w=1200&q=70",
    activities: [
      {
        id: "florence-uffizi",
        kind: "see",
        name: "Uffizi or the Duomo climb",
        note: "Pick one reserved slot so the rest of the day stays loose.",
        href: "https://www.uffizi.it/en/tickets",
        link: "Uffizi tickets",
      },
      {
        id: "florence-market",
        kind: "eat",
        name: "Mercato Centrale",
        note: "Lunch upstairs, then gelato. Closer to how people actually eat.",
        href: "https://www.mercatocentrale.it/",
        link: "Mercato Centrale",
      },
      {
        id: "florence-oltrarno",
        kind: "do",
        name: "Oltrarno evening",
        note: "Cross the river and skip a second museum.",
        href: "https://www.getyourguide.com/florence-l32/",
        link: "Florence guide",
      },
    ],
  },
  {
    id: "cinque",
    name: "Cinque Terre",
    country: "Italy",
    lat: 44.106,
    lng: 9.728,
    blurb: "Five villages on a train line. Stay in one, ride to the others.",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e9/Manarola_NW_Cinque_Terre_Sep23_A7C_07233.jpg/1280px-Manarola_NW_Cinque_Terre_Sep23_A7C_07233.jpg",
    activities: [
      {
        id: "cinque-trail",
        kind: "do",
        name: "A village-to-village walk",
        note: "Check which trail sections are open. The train still counts.",
        href: "https://www.parconazionale5terre.it/Eindex.php",
        link: "Park site",
      },
      {
        id: "cinque-pesto",
        kind: "eat",
        name: "Pesto and a harbor lunch",
        note: "Monterosso has the beach. The others are for swimming off rocks.",
        href: "https://www.getyourguide.com/cinque-terre-l1504/",
        link: "Cinque Terre tours",
      },
    ],
  },
  {
    id: "amalfi",
    name: "Amalfi Coast",
    country: "Italy",
    lat: 40.634,
    lng: 14.602,
    blurb: "Sorrento as the base, a boat day, and one Path of the Gods if knees agree.",
    image: "https://images.unsplash.com/photo-1612698093158-e07ac200d44e?auto=format&fit=crop&w=1400&q=70",
    activities: [
      {
        id: "amalfi-path",
        kind: "do",
        name: "Path of the Gods",
        note: "A real hike. Start early and check the bus back.",
        href: "https://www.getyourguide.com/amalfi-coast-l831/path-of-the-gods-tc15/",
        link: "Hike tours",
      },
      {
        id: "amalfi-boat",
        kind: "do",
        name: "Boat to Positano or Capri",
        note: "Ferries from Sorrento beat driving the coast road.",
        href: "https://www.ferryhopper.com/en",
        link: "Ferryhopper",
      },
      {
        id: "amalfi-lemon",
        kind: "eat",
        name: "Seafood and lemons",
        note: "A long lunch beats a third viewpoint.",
        href: "https://www.getyourguide.com/amalfi-coast-l831/",
        link: "Coast guide",
      },
    ],
  },
  {
    id: "athens",
    name: "Athens",
    country: "Greece",
    lat: 37.9715,
    lng: 23.7267,
    blurb: "The Acropolis, then dinner outdoors. Use it as the hinge to the islands.",
    image: "https://images.unsplash.com/photo-1603565816030-6b389eeb23cb?auto=format&fit=crop&w=1400&q=70",
    activities: [
      {
        id: "athens-acropolis",
        kind: "see",
        name: "Acropolis and the museum",
        note: "Buy the official ticket. Go at opening.",
        href: "https://www.acropolis.gr/",
        link: "Acropolis",
      },
      {
        id: "athens-food",
        kind: "eat",
        name: "Souvlaki and a tavern",
        note: "Monastiraki for a quick meal, a booked tavern if you want to sit.",
        href: "https://www.getyourguide.com/athens-l48/food-tours-tc107/",
        link: "Food tours",
      },
      {
        id: "athens-plaka",
        kind: "do",
        name: "Plaka after the heat",
        note: "The neighborhood walk is the evening plan.",
        href: "https://www.getyourguide.com/athens-l48/",
        link: "Athens guide",
      },
    ],
  },
  {
    id: "santorini",
    name: "Santorini",
    country: "Greece",
    lat: 36.4166,
    lng: 25.4324,
    blurb: "The postcard. Also the expensive bed. June caldera hotels are the budget breaker.",
    image: "https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&w=1200&q=70",
    activities: [
      {
        id: "santorini-oia",
        kind: "see",
        name: "Caldera walk to Oia",
        note: "Go earlier than sunset. The bus back exists and the taxis disappear.",
        href: "https://www.getyourguide.com/santorini-l753/",
        link: "Santorini guide",
      },
      {
        id: "santorini-akrotiri",
        kind: "see",
        name: "Akrotiri",
        note: "The buried town, quieter than the sunset crowd.",
        href: "https://www.getyourguide.com/santorini-l753/akrotiri-tc15/",
        link: "Tours",
      },
      {
        id: "santorini-dinner",
        kind: "eat",
        name: "One sunset dinner, then cook",
        note: "Split one nice meal. A shared apartment kitchen saves the other nights.",
        href: "https://www.booking.com/searchresults.html?ss=Santorini&group_adults=4&no_rooms=1",
        link: "Lodging search",
      },
    ],
  },
  {
    id: "naxos",
    name: "Naxos",
    country: "Greece",
    lat: 37.1036,
    lng: 25.3761,
    blurb: "Beaches, a real town, and better prices than the caldera. The budget island in this set.",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/da/Naxos_%CE%9D%CE%AC%CE%BE%CE%BF%CF%82_Chora_2020-08-20_28_Portara_%CE%A0%CE%BF%CF%81%CF%84%CE%AC%CF%81%CE%B1.jpg/1280px-Naxos_%CE%9D%CE%AC%CE%BE%CE%BF%CF%82_Chora_2020-08-20_28_Portara_%CE%A0%CE%BF%CF%81%CF%84%CE%AC%CF%81%CE%B1.jpg",
    activities: [
      {
        id: "naxos-town",
        kind: "see",
        name: "Naxos town and the Portara",
        note: "The marble door at sunset, then dinner in the old market.",
        href: "https://www.getyourguide.com/naxos-l1416/",
        link: "Naxos guide",
      },
      {
        id: "naxos-beach",
        kind: "do",
        name: "Agios Prokopios or Plaka",
        note: "Bus from town. This is the beach day people mean.",
        href: "https://www.ferryhopper.com/en",
        link: "Ferries",
      },
      {
        id: "naxos-food",
        kind: "eat",
        name: "Kitron and grilled fish",
        note: "The local citrus liqueur is the one tourist thing worth doing.",
        href: "https://www.getyourguide.com/naxos-l1416/food-tours-tc107/",
        link: "Food tours",
      },
    ],
  },
  {
    id: "paros",
    name: "Paros",
    country: "Greece",
    lat: 37.0853,
    lng: 25.1482,
    blurb: "Naoussa, a windier beach scene, and a short hop to Naxos.",
    image: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fb/Naoussa%2C_Paros%2C_119139.jpg/1280px-Naoussa%2C_Paros%2C_119139.jpg",
    activities: [
      {
        id: "paros-naoussa",
        kind: "see",
        name: "Naoussa harbor",
        note: "Evening here, beach in the afternoon.",
        href: "https://www.getyourguide.com/paros-l1415/",
        link: "Paros guide",
      },
      {
        id: "paros-ferry",
        kind: "do",
        name: "Ferry to Naxos",
        note: "Often about 30–60 minutes and roughly $6–$15. Easy to pair the two islands.",
        href: "https://www.ferryhopper.com/en",
        link: "Ferryhopper",
      },
    ],
  },
  {
    id: "milos",
    name: "Milos",
    country: "Greece",
    lat: 36.746,
    lng: 24.426,
    blurb: "Boat day and strange beaches. Fewer crowds than Santorini, more logistics.",
    image:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cd/Sarakiniko_Beach_on_Milos_Island%2C_Greece_with_a_view_of_the_Aegean_Sea.jpg/1280px-Sarakiniko_Beach_on_Milos_Island%2C_Greece_with_a_view_of_the_Aegean_Sea.jpg",
    activities: [
      {
        id: "milos-boat",
        kind: "do",
        name: "Boat around the island",
        note: "Kleftiko and the caves are a boat trip, not a bus trip.",
        href: "https://www.getyourguide.com/milos-l1418/",
        link: "Milos tours",
      },
      {
        id: "milos-sarakiniko",
        kind: "see",
        name: "Sarakiniko",
        note: "White rock inlet. Go early and bring water.",
        href: "https://www.getyourguide.com/milos-l1418/",
        link: "Milos guide",
      },
    ],
  },
  {
    id: "mykonos",
    name: "Mykonos",
    country: "Greece",
    lat: 37.4467,
    lng: 25.3289,
    blurb: "Nightlife and a pretty town. June prices behave like Santorini. Heart it only if the group will pay for that.",
    image: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8a/Windmills_in_Mykonos_02.jpg/1280px-Windmills_in_Mykonos_02.jpg",
    activities: [
      {
        id: "mykonos-town",
        kind: "see",
        name: "Mykonos town",
        note: "Windmills and a walk before the evening crowd.",
        href: "https://www.getyourguide.com/mykonos-l752/",
        link: "Mykonos guide",
      },
      {
        id: "mykonos-night",
        kind: "do",
        name: "One night out",
        note: "Pick a night. The rest of the trip should not be priced like this.",
        href: "https://www.booking.com/searchresults.html?ss=Mykonos&group_adults=4&no_rooms=1",
        link: "Lodging search",
      },
    ],
  },
];

export const ROUTES: TripRoute[] = [
  {
    id: "week-value",
    name: "One week on a budget: Rome, Florence, Athens, Naxos",
    weeks: 1,
    summary: "The short trip with the expensive island swapped out.",
    openJaw: "Fly into Rome (FCO) and home from Athens (ATH).",
    stops: [
      { cityId: "rome", nights: 2 },
      { cityId: "florence", nights: 2 },
      { cityId: "athens", nights: 1 },
      { cityId: "naxos", nights: 2 },
    ],
  },
  {
    id: "week-classic",
    name: "One week highlights: Rome, Florence, Athens, Santorini",
    weeks: 1,
    summary: "The version people picture. Santorini is the splurge.",
    openJaw: "Fly into Rome (FCO). Home from Santorini (JTR) is possible and often awkward. Athens is the safer flight home.",
    stops: [
      { cityId: "rome", nights: 2 },
      { cityId: "florence", nights: 2 },
      { cityId: "athens", nights: 1 },
      { cityId: "santorini", nights: 2 },
    ],
  },
  {
    id: "two-openjaw",
    name: "Two weeks: Rome, Florence, Amalfi, Athens, Paros, Naxos",
    weeks: 2,
    summary: "Skips Santorini and Mykonos. Keeps the coast and two cheaper islands.",
    openJaw: "Fly into Rome (FCO) and home from Athens (ATH).",
    stops: [
      { cityId: "rome", nights: 3 },
      { cityId: "florence", nights: 2 },
      { cityId: "amalfi", nights: 3 },
      { cityId: "athens", nights: 2 },
      { cityId: "paros", nights: 2 },
      { cityId: "naxos", nights: 2 },
    ],
  },
  {
    id: "two-classic",
    name: "Two weeks classic: Rome, Florence, Cinque Terre, Amalfi, Athens, Santorini, Naxos",
    weeks: 2,
    summary: "The full loop. One long transfer day in Italy, then the islands.",
    openJaw: "Fly into Rome (FCO) and home from Athens (ATH).",
    stops: [
      { cityId: "rome", nights: 3 },
      { cityId: "florence", nights: 2 },
      { cityId: "cinque", nights: 1 },
      { cityId: "amalfi", nights: 2 },
      { cityId: "athens", nights: 2 },
      { cityId: "santorini", nights: 2 },
      { cityId: "naxos", nights: 2 },
    ],
  },
];

export const LEGS: Leg[] = [
  {
    from: "rome",
    to: "florence",
    mode: "Train",
    time: "About 1h 35m on Frecciarossa or Italo",
    cost: "$30–$60",
    tip: "Book early. Roma Termini to Firenze S.M. Novella.",
    href: "https://www.italotreno.com/en",
    link: "Italo",
  },
  {
    from: "florence",
    to: "cinque",
    mode: "Train",
    time: "About 2h 30m–3h to La Spezia, then the village train",
    cost: "$18–$35",
    tip: "Stay in one village. The regional train connects the five.",
    href: "https://www.trenitalia.com/en.html",
    link: "Trenitalia",
  },
  {
    from: "florence",
    to: "amalfi",
    mode: "Train, then local",
    time: "Florence to Naples about 3h, then about 1h to Sorrento",
    cost: "$45–$80",
    tip: "Circumvesuviana from Naples to Sorrento is a few dollars. Ferries cover the coast once you are there.",
    href: "https://www.trenitalia.com/en.html",
    link: "Trenitalia",
  },
  {
    from: "cinque",
    to: "amalfi",
    mode: "Train",
    time: "A long day, about 6–7 hours via Florence or Pisa and Naples",
    cost: "$40–$75",
    tip: "This is the awkward leg. Groups who hate transfer days should drop Cinque Terre and ride Florence–Naples instead.",
    href: "https://www.trenitalia.com/en.html",
    link: "Trenitalia",
  },
  {
    from: "florence",
    to: "athens",
    mode: "Flight with a connection",
    time: "About 5–7 hours door to door",
    cost: "$90–$200",
    tip: "There is no fast train to Greece. Florence or Pisa to Athens usually connects, often through Rome.",
    href: "https://www.google.com/travel/flights?q=Flights%20from%20Florence%20to%20Athens%20on%202027-06-09",
    link: "Google Flights",
  },
  {
    from: "amalfi",
    to: "athens",
    mode: "Flight from Naples",
    time: "About 1h to Naples airport, then about 1h 45m in the air",
    cost: "$50–$140",
    tip: "Ryanair and other budget airlines fly Naples (NAP) to Athens. A researched floor was about €44.",
    href: "https://www.google.com/travel/flights?q=Flights%20from%20Naples%20to%20Athens%20on%202027-06-12",
    link: "Google Flights",
  },
  {
    from: "athens",
    to: "santorini",
    mode: "Ferry or flight",
    time: "Ferry 5–8 hours, or a 45-minute flight",
    cost: "$40–$90",
    tip: "Piraeus to Santorini. The ferry is the easier group move if you are not chasing a same-day flight.",
    href: "https://www.ferryhopper.com/en",
    link: "Ferryhopper",
  },
  {
    from: "athens",
    to: "naxos",
    mode: "Ferry",
    time: "About 4–7 hours from Piraeus",
    cost: "$40–$75",
    tip: "Fast ferry is the short end. Slow ferry is cheaper and eats the day.",
    href: "https://www.ferryhopper.com/en",
    link: "Ferryhopper",
  },
  {
    from: "athens",
    to: "paros",
    mode: "Ferry",
    time: "About 3–5 hours from Piraeus",
    cost: "$30–$65",
    tip: "Paros is the easier island arrival. Naxos is a short hop onward.",
    href: "https://www.ferryhopper.com/en",
    link: "Ferryhopper",
  },
  {
    from: "santorini",
    to: "naxos",
    mode: "Ferry",
    time: "About 2–3 hours",
    cost: "$30–$55",
    tip: "Check the direction of the wind that week. Ferries cancel more often than trains.",
    href: "https://www.ferryhopper.com/en",
    link: "Ferryhopper",
  },
  {
    from: "paros",
    to: "naxos",
    mode: "Ferry",
    time: "About 30–60 minutes",
    cost: "$6–$15",
    tip: "A researched fare was about €5.50. This is the cheap island pairing.",
    href: "https://www.ferryhopper.com/en",
    link: "Ferryhopper",
  },
];

export const LODGING_TIERS: Lodging[] = ["hostel", "budget", "mid", "boutique", "luxury"];

export const VIBE_LABEL: Record<Vibe, string> = {
  beaches: "Beaches",
  nightlife: "Nightlife",
  history: "History",
  food: "Food",
  islands: "Islands",
  hiking: "Hiking",
};

export const TIER_LABEL = {
  hostel: "Hostel",
  budget: "Budget",
  mid: "Mid-range",
  boutique: "Boutique",
  luxury: "Luxury",
} as const;

export const TIER_SCALE = {
  hostel: { stay: 0.7, food: 0.85 },
  budget: { stay: 0.85, food: 0.92 },
  mid: { stay: 1, food: 1 },
  boutique: { stay: 1.7, food: 1.15 },
  luxury: { stay: 2.8, food: 1.4 },
} as const;

export const WINDOW_START = "2027-05-22";
export const WINDOW_END = "2027-06-30";

export function cityById(id: string) {
  return CITIES.find((c) => c.id === id);
}

export function destById(id: string) {
  return DESTINATIONS.find((d) => d.id === id);
}

export function routeById(id: string) {
  return ROUTES.find((r) => r.id === id);
}

export function legBetween(from: string, to: string) {
  return LEGS.find((l) => l.from === from && l.to === to);
}

export function activityById(id: string) {
  for (const city of CITIES) {
    const activity = city.activities.find((a) => a.id === id);
    if (activity) return { city, activity };
  }
  return null;
}

export function heartLabel(type: string, id: string) {
  if (type === "itinerary") return destById(id)?.name || id;
  if (type === "city") return cityById(id)?.name || recById(id)?.name || id;
  const found = activityById(id);
  return found ? `${found.activity.name} · ${found.city.name}` : id;
}

export const VIBE_IDS = Object.keys(VIBE_LABEL) as Vibe[];
