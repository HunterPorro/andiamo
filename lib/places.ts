export type Shot = { src: string; alt: string; credit: string };

const unsplash = (id: string, w = 1600) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=70`;

const U = "Unsplash License";

export type Place = {
  why: string;
  bestFor: string;
  june: string;
  gallery: Shot[];
  stays: { tier: string; tip: string }[];
  shots: Record<string, Shot>;
  more: { name: string; kind: string; note: string; href: string; link: string; shot: Shot }[];
};

export const DEST_SHOTS: Record<string, Shot> = {
  "puerto-rico": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4d/USA-2016-Puerto_Rico-San_Juan-Castillo_San_Felipe_del_Morro_10.jpg/1280px-USA-2016-Puerto_Rico-San_Juan-Castillo_San_Felipe_del_Morro_10.jpg",
    alt: "Castillo San Felipe del Morro in San Juan",
    credit: "Godot13, CC BY-SA 4.0, via Wikimedia Commons",
  },
  yucatan: {
    src: unsplash("1518638150340-f706e86654de"),
    alt: "Tulum ruins above the Caribbean",
    credit: U,
  },
  dominican: {
    src: "https://upload.wikimedia.org/wikipedia/commons/d/d5/Santo_Domingo%2C_Dominican_Republic._Streets_of_Colonial_zone.jpg",
    alt: "A street in Santo Domingo’s Ciudad Colonial",
    credit: "ElRicoBlanco, CC0, via Wikimedia Commons",
  },
  "us-parks": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/91/Meadow_in_the_Smoky_Mountains_%2841665h%29.jpg/1280px-Meadow_in_the_Smoky_Mountains_%2841665h%29.jpg",
    alt: "A meadow in Great Smoky Mountains National Park",
    credit: "Rhododendrites, CC BY-SA 4.0, via Wikimedia Commons",
  },
  colombia: {
    src: unsplash("1583531352515-8884af319dc1"),
    alt: "Color-washed street in Cartagena",
    credit: U,
  },
  "portugal-spain": {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/62/Tram_28_Lisbon_Portuguese.jpg/1280px-Tram_28_Lisbon_Portuguese.jpg",
    alt: "Tram 28 on a Lisbon hill",
    credit: "Ввласенко, CC BY-SA 4.0, via Wikimedia Commons",
  },
  peru: {
    src: unsplash("1526392060635-9d6019884377"),
    alt: "Machu Picchu in the Andes",
    credit: U,
  },
  "southeast-asia": {
    src: unsplash("1508009603885-50cf7c579365"),
    alt: "Wat Arun across the river in Bangkok",
    credit: U,
  },
  "italy-greece": {
    src: unsplash("1552832230-c0197dd311b5"),
    alt: "The Colosseum in Rome",
    credit: U,
  },
  japan: {
    src: unsplash("1540959733332-eab4deabeeaf"),
    alt: "Tokyo at night",
    credit: U,
  },
  "south-africa": {
    src: unsplash("1576485290814-1c72aa4bbb8e"),
    alt: "Table Mountain above Camps Bay, Cape Town",
    credit: U,
  },
  patagonia: {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5c/Perito_Moreno_Glacier_Patagonia_Argentina_Luca_Galuzzi_2005.JPG/1280px-Perito_Moreno_Glacier_Patagonia_Argentina_Luca_Galuzzi_2005.JPG",
    alt: "The face of Perito Moreno Glacier",
    credit: "Luca Galuzzi, CC BY-SA 2.5, via Wikimedia Commons",
  },
};

const portara: Shot = {
  src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/da/Naxos_%CE%9D%CE%AC%CE%BE%CE%BF%CF%82_Chora_2020-08-20_28_Portara_%CE%A0%CE%BF%CF%81%CF%84%CE%AC%CF%81%CE%B1.jpg/1280px-Naxos_%CE%9D%CE%AC%CE%BE%CE%BF%CF%82_Chora_2020-08-20_28_Portara_%CE%A0%CE%BF%CF%81%CF%84%CE%AC%CF%81%CE%B1.jpg",
  alt: "The Portara, the marble gate above Naxos town",
  credit: "Manfred Werner, CC BY-SA 4.0, via Wikimedia Commons",
};
const naoussa: Shot = {
  src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fb/Naoussa%2C_Paros%2C_119139.jpg/1280px-Naoussa%2C_Paros%2C_119139.jpg",
  alt: "The harbor at Naoussa, Paros",
  credit: "Zde, CC BY-SA 4.0, via Wikimedia Commons",
};
const sarakiniko: Shot = {
  src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cd/Sarakiniko_Beach_on_Milos_Island%2C_Greece_with_a_view_of_the_Aegean_Sea.jpg/1280px-Sarakiniko_Beach_on_Milos_Island%2C_Greece_with_a_view_of_the_Aegean_Sea.jpg",
  alt: "White rock cove at Sarakiniko, Milos",
  credit: "dronepicr, CC BY 2.0, via Wikimedia Commons",
};
const windmills: Shot = {
  src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8a/Windmills_in_Mykonos_02.jpg/1280px-Windmills_in_Mykonos_02.jpg",
  alt: "Windmills above Mykonos town",
  credit: "Bernard Gagnon, CC BY-SA 3.0, via Wikimedia Commons",
};
const manarola: Shot = {
  src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e9/Manarola_NW_Cinque_Terre_Sep23_A7C_07233.jpg/1280px-Manarola_NW_Cinque_Terre_Sep23_A7C_07233.jpg",
  alt: "Manarola stacked above the Ligurian Sea",
  credit: "Timothy A. Gonsalves, CC BY-SA 4.0, via Wikimedia Commons",
};
const vernazza: Shot = {
  src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/21/Vernazza_dal_Sentiero_Azzurro.jpg/1280px-Vernazza_dal_Sentiero_Azzurro.jpg",
  alt: "Vernazza from the coastal path",
  credit: "Wikimedia Commons, CC BY-SA 2.5 ca",
};
const colosseum: Shot = {
  src: unsplash("1552832230-c0197dd311b5"),
  alt: "The Colosseum from the east",
  credit: U,
};
const colosseumClose: Shot = {
  src: unsplash("1515542622106-78bda8ba0e5b"),
  alt: "Arches of the Colosseum",
  credit: U,
};
const vatican: Shot = {
  src: unsplash("1531572753322-ad063cecc140"),
  alt: "St. Peter’s Square from above",
  credit: U,
};
const tiber: Shot = {
  src: unsplash("1529260830199-42c24126f198"),
  alt: "The Tiber and St. Peter’s at the end of the day",
  credit: U,
};
const florence: Shot = {
  src: unsplash("1543429257-3eb0b65d9c58"),
  alt: "Florence from Piazzale Michelangelo at sunset",
  credit: U,
};
const duomo: Shot = {
  src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d7/Facciata_duomo_di_firenze.jpg/1280px-Facciata_duomo_di_firenze.jpg",
  alt: "The facade of Florence Cathedral",
  credit: "After Bernardino Poccetti, public domain, via Wikimedia Commons",
};
const ponte: Shot = {
  src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/22/Ponte_Vecchio_at_dusk_1.JPG/1280px-Ponte_Vecchio_at_dusk_1.JPG",
  alt: "Ponte Vecchio at dusk",
  credit: "Martin Falbisoner, CC BY-SA 3.0, via Wikimedia Commons",
};
const mercato: Shot = {
  src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d1/Mercato_centrale_di_san_lorenzo_02.jpg/1280px-Mercato_centrale_di_san_lorenzo_02.jpg",
  alt: "The iron-and-glass hall of Mercato Centrale, Florence",
  credit: "Sailko, CC BY 3.0, via Wikimedia Commons",
};
const amalfiTown: Shot = {
  src: unsplash("1612698093158-e07ac200d44e"),
  alt: "Amalfi town and the harbor",
  credit: U,
};
const fornillo: Shot = {
  src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bc/Positano_-_Fornillo_Beach.jpg/1280px-Positano_-_Fornillo_Beach.jpg",
  alt: "Fornillo beach at Positano",
  credit: "Mihael Grmek, CC BY-SA 4.0, via Wikimedia Commons",
};
const positano: Shot = {
  src: unsplash("1534113414509-0eec2bfb493f"),
  alt: "Positano climbing off the water",
  credit: U,
};
const acropolis: Shot = {
  src: unsplash("1603565816030-6b389eeb23cb"),
  alt: "The Acropolis in late light",
  credit: U,
};
const acropolisWide: Shot = {
  src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c6/Attica_06-13_Athens_50_View_from_Philopappos_-_Acropolis_Hill.jpg/1280px-Attica_06-13_Athens_50_View_from_Philopappos_-_Acropolis_Hill.jpg",
  alt: "The Acropolis from Philopappos Hill",
  credit: "A. Savin, CC BY-SA 3.0, via Wikimedia Commons",
};
const oia: Shot = {
  src: "https://upload.wikimedia.org/wikipedia/commons/7/7a/Oia_Santorini_sunset.jpg",
  alt: "Sunset over Oia, Santorini",
  credit: "Nemomagister, CC BY-SA 4.0, via Wikimedia Commons",
};
const oiaNight: Shot = {
  src: unsplash("1580502304784-8985b7eb7260"),
  alt: "Oia lit up after dark, windmill on the ridge",
  credit: U,
};
const blueDome: Shot = {
  src: unsplash("1613395877344-13d4a8e0d49e"),
  alt: "Blue dome and the Santorini caldera",
  credit: U,
};
const naxosBeach: Shot = {
  src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/31/Agios_Prokopios_Beach_at_sunset%2C_Naxos%2C_Greece_julesvernex2.jpg/1280px-Agios_Prokopios_Beach_at_sunset%2C_Naxos%2C_Greece_julesvernex2.jpg",
  alt: "Agios Prokopios beach at sunset, Naxos",
  credit: "Jules Verne Times Two, CC BY-SA 4.0, via Wikimedia Commons",
};
const naxosStairs: Shot = {
  src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/86/Stairs%2C_Chora_of_Naxos%2C_119952.jpg/1280px-Stairs%2C_Chora_of_Naxos%2C_119952.jpg",
  alt: "Stairs in the Chora of Naxos",
  credit: "Zde, CC BY-SA 4.0, via Wikimedia Commons",
};
const parosChurch: Shot = {
  src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/41/Parikia%2C_Paros%2C_Ekatontapyliani%2C_085267.jpg/1280px-Parikia%2C_Paros%2C_Ekatontapyliani%2C_085267.jpg",
  alt: "Ekatontapiliani church in Parikia, Paros",
  credit: "Zde, CC BY-SA 4.0, via Wikimedia Commons",
};
const parosBeach: Shot = {
  src: "https://upload.wikimedia.org/wikipedia/commons/9/90/Naousa_beach.jpg",
  alt: "The beach at Naoussa, Paros",
  credit: "Smtunli, CC BY-SA 3.0, via Wikimedia Commons",
};
const kleftiko: Shot = {
  src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/99/Sailing_yachts_near_the_caves_at_Kleftiko_on_Milos_Island%2C_Greece.jpg/1280px-Sailing_yachts_near_the_caves_at_Kleftiko_on_Milos_Island%2C_Greece.jpg",
  alt: "Caves at Kleftiko, Milos",
  credit: "dronepicr, CC BY 2.0, via Wikimedia Commons",
};
const milosVillage: Shot = {
  src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4c/Area_of_Tramythia%2C_Plaka%2C_Klima%2C_on_Milos%2C_152832.jpg/1280px-Area_of_Tramythia%2C_Plaka%2C_Klima%2C_on_Milos%2C_152832.jpg",
  alt: "Plaka and Klima on Milos",
  credit: "Zde, CC BY-SA 4.0, via Wikimedia Commons",
};
const riomaggiore: Shot = {
  src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/76/Riomaggiore_From_Ferry_Cinque_Terre_Italy_Sep23_A7C_07414.jpg/1280px-Riomaggiore_From_Ferry_Cinque_Terre_Italy_Sep23_A7C_07414.jpg",
  alt: "Riomaggiore from the water",
  credit: "Timothy A. Gonsalves, CC BY-SA 4.0, via Wikimedia Commons",
};
const godsPath: Shot = {
  src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/55/Sentiero_degli_Dei_28_Campania.jpg/1280px-Sentiero_degli_Dei_28_Campania.jpg",
  alt: "The Path of the Gods above the Amalfi coast",
  credit: "CC BY-SA 3.0, via Wikimedia Commons",
};
const amalfiDuomo: Shot = {
  src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/38/Amalfi_BW_2013-05-15_10-09-21.jpg/1280px-Amalfi_BW_2013-05-15_10-09-21.jpg",
  alt: "The cathedral steps in Amalfi town",
  credit: "Berthold Werner, CC BY-SA 3.0, via Wikimedia Commons",
};

export const PLACES: Record<string, Place> = {
  rome: {
    why: "You start here because the flight lands in Rome. Two nights is enough for the ancient center and one long dinner, not enough for a Vatican morning and the Appian Way.",
    bestFor: "History, walking, and a late table. Not a beach.",
    june: "Warm, high 70s to mid 80s°F, and the center is crowded by 10 a.m. Book the Colosseum for opening. Eat after 8.",
    gallery: [colosseum, vatican, tiber],
    stays: [
      {
        tier: "Hostel",
        tip: "A dorm near Termini is the cheap landing pad. It is a 20-minute walk from the ruins and a rough block at night. Fine for one night, not for the whole stay.",
      },
      {
        tier: "Mid-range",
        tip: "Split a flat in Monti or Trastevere. Monti puts you between the Colosseum and a real dinner street. Trastevere is the meal, and the walk home is the evening.",
      },
      {
        tier: "Boutique",
        tip: "A small hotel in Monti or along Via Giulia. Skip the rooms that face a bus route. June rates in the center are the reason this trip’s lodging line is wide.",
      },
    ],
    shots: {
      "rome-colosseum": colosseumClose,
      "rome-vatican": vatican,
      "rome-trastevere": tiber,
    },
    more: [
      {
        name: "Pantheon, then a coffee on the square",
        kind: "See",
        note: "Free to walk in, and more moving than a second museum. Go before the tour groups fill the rotunda.",
        href: "https://www.pantheonroma.com/en/",
        link: "Pantheon",
        shot: colosseum,
      },
    ],
  },
  florence: {
    why: "A small city that punishes a checklist. One reserved slot, the market, and the view from Piazzale Michelangelo at the end of the day.",
    bestFor: "Food and a single art morning. The Oltrarno side is where you actually want to stay.",
    june: "Hot in the stone streets by noon. The Duomo climb and the Uffizi both need a timed ticket. Book one, not both.",
    gallery: [florence, duomo, ponte],
    stays: [
      {
        tier: "Hostel",
        tip: "Plus Florence and the other big hostels sit near Santa Maria Novella, which is convenient for the train and loud. Use it if the budget is the point.",
      },
      {
        tier: "Mid-range",
        tip: "An apartment in Oltrarno, south of the river, split between you. You cross Ponte Vecchio when you want the museum, and you eat on your own side.",
      },
      {
        tier: "Boutique",
        tip: "A small place near Santo Spirito. Ask for a room off the street. The city is walkable enough that a taxi is a confession.",
      },
    ],
    shots: {
      "florence-uffizi": duomo,
      "florence-market": mercato,
      "florence-oltrarno": ponte,
    },
    more: [
      {
        name: "Piazzale Michelangelo at sunset",
        kind: "Do",
        note: "The walk up from the river is the plan. Bring a bottle, skip the souvenir stalls at the top.",
        href: "https://www.visittuscany.com/en/attractions/piazzale-michelangelo/",
        link: "Feel Florence",
        shot: florence,
      },
    ],
  },
  cinque: {
    why: "Five villages on one train line. Stay in one. The mistake is changing hotels to “see them all.”",
    bestFor: "A coast day and a swim. A poor base for the rest of Italy, because getting back out takes half a day.",
    june: "Trails close in sections after rockfall. Check the park site the morning you hike. The train still runs when the path does not. Swimming is the reliable activity.",
    gallery: [manarola, vernazza, riomaggiore],
    stays: [
      { tier: "Hostel", tip: "Beds in Riomaggiore and Levanto go first. Levanto is slightly outside the park and easier on the price." },
      {
        tier: "Mid-range",
        tip: "A room in Vernazza or Manarola with no view is the correct booking. The view rooms are the postcard tax.",
      },
      {
        tier: "Boutique",
        tip: "Monterosso has the only real beach and the larger hotels. Stay there if someone in the group will not climb stairs with a bag.",
      },
    ],
    shots: {
      "cinque-trail": vernazza,
      "cinque-pesto": manarola,
    },
    more: [
      {
        name: "Swim at Monterosso",
        kind: "Do",
        note: "The other villages are rock shelves. Monterosso is where you actually lie down.",
        href: "https://www.parconazionale5terre.it/Eindex.php",
        link: "Park site",
        shot: vernazza,
      },
    ],
  },
  amalfi: {
    why: "Base in Sorrento, not in a cliff hotel you cannot get a taxi out of. One boat day, one hike if the group wants it, and a long lunch.",
    bestFor: "The coast photograph, and a ferry instead of the road.",
    june: "The coast road is jammed and the boat to Capri sells out on clear mornings. Buy the ferry the day before. Heat sits in the harbors.",
    gallery: [amalfiTown, positano, amalfiDuomo],
    stays: [
      {
        tier: "Hostel",
        tip: "Sorrento has the hostels and the Circumvesuviana from Naples. The coast towns themselves do not do cheap beds in June.",
      },
      {
        tier: "Mid-range",
        tip: "A flat in Sorrento split between you, and day boats out. You will not have the Positano view from the pillow. You will be able to leave.",
      },
      {
        tier: "Boutique",
        tip: "If the group has agreed to spend, one or two nights in Positano. Book the ferry back before you book the room.",
      },
    ],
    shots: {
      "amalfi-path": godsPath,
      "amalfi-boat": fornillo,
      "amalfi-lemon": amalfiTown,
    },
    more: [
      {
        name: "Sorrento as the actual base",
        kind: "Stay",
        note: "Trains from Naples, ferries to Capri and Positano, and restaurants that are not only for people who arrived by boat.",
        href: "https://www.sorrentoinsider.com/en/",
        link: "Sorrento ferries",
        shot: amalfiTown,
      },
    ],
  },
  athens: {
    why: "The hinge. One full day for the Acropolis and a neighborhood dinner, then the boat. Do not try to add Delphi.",
    bestFor: "The ruins, late outdoor tables, and the port.",
    june: "Hot by late morning. The Acropolis ticket is timed in peak season. Go at opening, museum after, Plaka when the stone has cooled.",
    gallery: [acropolis, acropolisWide, acropolis],
    stays: [
      { tier: "Hostel", tip: "Psyrri and Monastiraki have the dorms and the metro to Piraeus. Fine for the night before a morning ferry." },
      { tier: "Mid-range", tip: "A flat in Koukaki, under the Acropolis. Quieter than Plaka, and you walk up to the ticket gate." },
      { tier: "Boutique", tip: "A small hotel in Koukaki or Thisseio. Skip the rooftop bars that price the room like Santorini." },
    ],
    shots: {
      "athens-acropolis": acropolis,
      "athens-food": acropolisWide,
      "athens-plaka": acropolisWide,
    },
    more: [
      {
        name: "Piraeus, not a surprise",
        kind: "Do",
        note: "The metro from Monastiraki to the port is about 20 minutes. Leave 40. Ferries do not wait for the group chat.",
        href: "https://www.ferryhopper.com/en",
        link: "Ferryhopper",
        shot: acropolisWide,
      },
    ],
  },
  santorini: {
    why: "The picture everyone already voted for. Also the bed that breaks a $1,800 ceiling in June. Go in with your eyes open, or swap it for Naxos.",
    bestFor: "One sunset and a caldera walk. A bad place to pinch pennies.",
    june: "Caldera hotels are the peak of the year. A shared apartment in Fira, not Oia, is the version that can still fit a student budget. Oia at sunset is a bus ride, not a place you have to sleep.",
    gallery: [oia, blueDome, oiaNight],
    stays: [
      { tier: "Hostel", tip: "They exist in Fira and they are not the infinity pool. Book them early. June is when they disappear." },
      {
        tier: "Mid-range",
        tip: "A cave house or apartment in Fira or Kamari, split between you, no caldera. You still see the caldera. You just don’t pay to sleep on it.",
      },
      {
        tier: "Boutique",
        tip: "Oia or Imerovigli, and only if the group has said out loud that this is the splurge. One nice dinner, then the kitchen.",
      },
    ],
    shots: {
      "santorini-oia": oia,
      "santorini-akrotiri": blueDome,
      "santorini-dinner": oiaNight,
    },
    more: [
      {
        name: "A bus back from Oia",
        kind: "Do",
        note: "Taxis vanish at sunset. The public bus is the grown-up plan. Check the last one before you walk out.",
        href: "https://www.ktel-santorini.gr/",
        link: "KTEL Santorini",
        shot: oiaNight,
      },
    ],
  },
  naxos: {
    why: "A town you can eat in, a bus to a long beach, and June prices that do not assume you are on a honeymoon.",
    bestFor: "The island week when the written budgets are tight. Beaches without the caldera tax.",
    june: "Meltemi wind picks up. Agios Prokopios and Plaka are the sandy days. The Portara at sunset is free and ten minutes from dinner.",
    gallery: [portara, naxosBeach, naxosStairs],
    stays: [
      {
        tier: "Hostel",
        tip: "Chora has a handful of dorms a short walk from the ferry. Book the night you arrive so you are not hunting with bags.",
      },
      {
        tier: "Mid-range",
        tip: "An apartment in Chora, split between you, for the restaurants. Or one in Agios Prokopios if the beach is the whole point.",
      },
      {
        tier: "Boutique",
        tip: "A small hotel above Agios Prokopios. Still cheaper than a basic caldera room on Santorini, and you can swim before breakfast.",
      },
    ],
    shots: {
      "naxos-town": naxosStairs,
      "naxos-beach": naxosBeach,
      "naxos-food": portara,
    },
    more: [
      {
        name: "The bus to Plaka",
        kind: "Do",
        note: "KTEL buses leave from the waterfront. Plaka is the long sandy one. You do not need a car for this.",
        href: "https://www.naxos.gr/en/",
        link: "Naxos",
        shot: portara,
      },
    ],
  },
  paros: {
    why: "Naoussa in the evening, a beach in the afternoon, and a cheap ferry onward to Naxos if you want both.",
    bestFor: "People who want an island town with a harbor, not a hike.",
    june: "Windy, bright, and busier than Naxos. Parikia is the ferry port. Naoussa is where you actually sit.",
    gallery: [naoussa, parosBeach, parosChurch],
    stays: [
      { tier: "Hostel", tip: "Parikia, near the port, so the morning boat is not a project." },
      { tier: "Mid-range", tip: "A room in Naoussa a few streets back from the harbor. The front rooms are the noise." },
      {
        tier: "Boutique",
        tip: "Naoussa, and keep it to two nights. The ferry to Naxos is often under an hour and about the price of a beer.",
      },
    ],
    shots: {
      "paros-naoussa": naoussa,
      "paros-ferry": parosBeach,
      "paros-church": parosChurch,
    },
    more: [
      {
        name: "Kolymbithres or Golden Beach",
        kind: "Do",
        note: "One beach day is enough. Rent a scooter only if two people are comfortable on it. The bus covers the main beaches.",
        href: "https://www.paros.gr/",
        link: "Paros",
        shot: naoussa,
      },
    ],
  },
  milos: {
    why: "The strange beaches are the reason. They are a boat trip, not a walk from the hotel. More logistics than Naxos, fewer crowds than Santorini.",
    bestFor: "A group that will commit to one full boat day.",
    june: "Boats to Kleftiko run in the morning and cancel in high wind. Sarakiniko has no shade. Bring water or you will buy it from a van at a markup.",
    gallery: [sarakiniko, kleftiko, milosVillage],
    stays: [
      { tier: "Hostel", tip: "Adamas, the port, is where the cheap beds and the bus to Plaka actually are." },
      {
        tier: "Mid-range",
        tip: "Stay in Adamas or Pollonia. Plaka is pretty and a walk from dinner if you are up the hill without a car.",
      },
      {
        tier: "Boutique",
        tip: "A room in Plaka or Pollonia. You still need the boat for the famous coast. The room does not include Kleftiko.",
      },
    ],
    shots: {
      "milos-boat": kleftiko,
      "milos-sarakiniko": sarakiniko,
      "milos-plaka": milosVillage,
    },
    more: [
      {
        name: "A morning boat, not three beaches by car",
        kind: "Do",
        note: "Kleftiko, the caves, and the syrmata in Klima are the circuit. Book it in Adamas the afternoon you arrive.",
        href: "https://www.getyourguide.com/milos-l1418/",
        link: "Milos boats",
        shot: sarakiniko,
      },
    ],
  },
  mykonos: {
    why: "Windmills, a white town, and prices that behave like Santorini with a nightclub attached. Heart it only if the group will pay for one night of that on purpose.",
    bestFor: "One evening out. A poor choice for the whole island stretch.",
    june: "Already peak. Little Venice at sunset is free. The clubs are not. Sleep in town if you are going out, or you will pay for a taxi that does not exist at 3 a.m.",
    gallery: [windmills],
    stays: [
      { tier: "Hostel", tip: "A dorm in town exists and it is still not cheap in June. Book it or don’t come for the nightlife version." },
      {
        tier: "Mid-range",
        tip: "Ornos or a back street in town, split between you. You are not on the windmill ridge. You can walk home.",
      },
      { tier: "Boutique", tip: "One night, town, and then leave. A second night is how this stop eats the Portugal alternative." },
    ],
    shots: {
      "mykonos-town": windmills,
      "mykonos-night": windmills,
    },
    more: [
      {
        name: "Delos, if you want the history back",
        kind: "See",
        note: "The morning boat to the ruined island next door. It is the serious half of Mykonos, and it has a closing time.",
        href: "https://ancient-greece.org/museums/delos/",
        link: "Delos",
        shot: windmills,
      },
    ],
  },
};
