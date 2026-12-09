export type Spot = {
  id?: string;
  name: string;
  kind: "See" | "Do" | "Eat";
  note: string;
  duration: string;
  price: string;
  rating: string;
  href: string;
  link: string;
  img: string;
  alt: string;
  lat: number;
  lng: number;
};

export type Guide = {
  days: string;
  daily: { hostel: string; mid: string; boutique: string };
  arrive: string;
  leave: string;
  neighborhoods: { name: string; tier: string; price: string; tip: string }[];
  spots: Spot[];
  food: Spot[];
  plan: { title: string; detail: string }[];
  tips: string[];
};

const img = {
  colosseum: "https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=1200&q=70",
  arches: "https://images.unsplash.com/photo-1515542622106-78bda8ba0e5b?auto=format&fit=crop&w=1200&q=70",
  vatican: "https://images.unsplash.com/photo-1531572753322-ad063cecc140?auto=format&fit=crop&w=1200&q=70",
  tiber: "https://images.unsplash.com/photo-1529260830199-42c24126f198?auto=format&fit=crop&w=1200&q=70",
  florence: "https://images.unsplash.com/photo-1543429257-3eb0b65d9c58?auto=format&fit=crop&w=1200&q=70",
  duomo: "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d7/Facciata_duomo_di_firenze.jpg/1280px-Facciata_duomo_di_firenze.jpg",
  ponte: "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/22/Ponte_Vecchio_at_dusk_1.JPG/1280px-Ponte_Vecchio_at_dusk_1.JPG",
  mercato: "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d1/Mercato_centrale_di_san_lorenzo_02.jpg/1280px-Mercato_centrale_di_san_lorenzo_02.jpg",
  manarola: "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e9/Manarola_NW_Cinque_Terre_Sep23_A7C_07233.jpg/1280px-Manarola_NW_Cinque_Terre_Sep23_A7C_07233.jpg",
  vernazza: "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/21/Vernazza_dal_Sentiero_Azzurro.jpg/1280px-Vernazza_dal_Sentiero_Azzurro.jpg",
  riomaggiore: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/76/Riomaggiore_From_Ferry_Cinque_Terre_Italy_Sep23_A7C_07414.jpg/1280px-Riomaggiore_From_Ferry_Cinque_Terre_Italy_Sep23_A7C_07414.jpg",
  gods: "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/55/Sentiero_degli_Dei_28_Campania.jpg/1280px-Sentiero_degli_Dei_28_Campania.jpg",
  duomoAmalfi: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/38/Amalfi_BW_2013-05-15_10-09-21.jpg/1280px-Amalfi_BW_2013-05-15_10-09-21.jpg",
  naxosBeach: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/31/Agios_Prokopios_Beach_at_sunset%2C_Naxos%2C_Greece_julesvernex2.jpg/1280px-Agios_Prokopios_Beach_at_sunset%2C_Naxos%2C_Greece_julesvernex2.jpg",
  naxosStairs: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/86/Stairs%2C_Chora_of_Naxos%2C_119952.jpg/1280px-Stairs%2C_Chora_of_Naxos%2C_119952.jpg",
  parosChurch: "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/41/Parikia%2C_Paros%2C_Ekatontapyliani%2C_085267.jpg/1280px-Parikia%2C_Paros%2C_Ekatontapyliani%2C_085267.jpg",
  kleftiko: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/99/Sailing_yachts_near_the_caves_at_Kleftiko_on_Milos_Island%2C_Greece.jpg/1280px-Sailing_yachts_near_the_caves_at_Kleftiko_on_Milos_Island%2C_Greece.jpg",
  milosVillage: "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4c/Area_of_Tramythia%2C_Plaka%2C_Klima%2C_on_Milos%2C_152832.jpg/1280px-Area_of_Tramythia%2C_Plaka%2C_Klima%2C_on_Milos%2C_152832.jpg",
  amalfi: "https://images.unsplash.com/photo-1612698093158-e07ac200d44e?auto=format&fit=crop&w=1200&q=70",
  positano: "https://images.unsplash.com/photo-1534113414509-0eec2bfb493f?auto=format&fit=crop&w=1200&q=70",
  fornillo: "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bc/Positano_-_Fornillo_Beach.jpg/1280px-Positano_-_Fornillo_Beach.jpg",
  acropolis: "https://images.unsplash.com/photo-1603565816030-6b389eeb23cb?auto=format&fit=crop&w=1200&q=70",
  acropolisWide: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c6/Attica_06-13_Athens_50_View_from_Philopappos_-_Acropolis_Hill.jpg/1280px-Attica_06-13_Athens_50_View_from_Philopappos_-_Acropolis_Hill.jpg",
  oia: "https://upload.wikimedia.org/wikipedia/commons/7/7a/Oia_Santorini_sunset.jpg",
  dome: "https://images.unsplash.com/photo-1613395877344-13d4a8e0d49e?auto=format&fit=crop&w=1200&q=70",
  oiaNight: "https://images.unsplash.com/photo-1580502304784-8985b7eb7260?auto=format&fit=crop&w=1200&q=70",
  portara: "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/da/Naxos_%CE%9D%CE%AC%CE%BE%CE%BF%CF%82_Chora_2020-08-20_28_Portara_%CE%A0%CE%BF%CF%81%CF%84%CE%AC%CF%81%CE%B1.jpg/1280px-Naxos_%CE%9D%CE%AC%CE%BE%CE%BF%CF%82_Chora_2020-08-20_28_Portara_%CE%A0%CE%BF%CF%81%CF%84%CE%AC%CF%81%CE%B1.jpg",
  naoussa: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fb/Naoussa%2C_Paros%2C_119139.jpg/1280px-Naoussa%2C_Paros%2C_119139.jpg",
  sarakiniko: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cd/Sarakiniko_Beach_on_Milos_Island%2C_Greece_with_a_view_of_the_Aegean_Sea.jpg/1280px-Sarakiniko_Beach_on_Milos_Island%2C_Greece_with_a_view_of_the_Aegean_Sea.jpg",
  windmills: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8a/Windmills_in_Mykonos_02.jpg/1280px-Windmills_in_Mykonos_02.jpg",
};

export const GUIDE: Record<string, Guide> = {
  rome: {
    days: "2 nights",
    daily: { hostel: "$35–$55", mid: "$55–$90", boutique: "$140–$220" },
    arrive: "FCO, then the Leonardo Express to Termini, about 32 minutes and €14.",
    leave: "Frecciarossa or Italo, Termini to Firenze S.M. Novella, about 1h 35m, $30–$60 if you book early.",
    neighborhoods: [
      { name: "Monti", tier: "Mid-range", price: "$70–$110", tip: "Between the Colosseum and a real dinner street. Split a flat four ways." },
      { name: "Trastevere", tier: "Mid-range", price: "$65–$100", tip: "The meal of the trip. The walk home is the evening plan." },
      { name: "Termini", tier: "Hostel", price: "$28–$45", tip: "The cheap landing pad. Fine for one night. Rough after midnight." },
    ],
    spots: [
      { id: "rome-colosseum", name: "Colosseum, Forum, and Palatine", kind: "See", note: "One timed ticket covers the three. Go at opening or the center is a queue.", duration: "2.5–3 hours", price: "€18–€24", rating: "4.7", href: "https://colosseo.it/en/", link: "Official tickets", img: img.arches, alt: "Arches of the Colosseum", lat: 41.8902, lng: 12.4922 },
      { id: "rome-vatican", name: "Vatican Museums", kind: "See", note: "A morning slot. The basilica is a separate line and does not need the museum ticket.", duration: "3 hours", price: "about €20", rating: "4.6", href: "https://www.museivaticani.va/content/museivaticani/en.html", link: "Vatican Museums", img: img.vatican, alt: "St. Peter’s Square", lat: 41.9065, lng: 12.4534 },
      { name: "Pantheon", kind: "See", note: "Walk in, then a coffee on the square. More moving than a second museum.", duration: "40 minutes", price: "Free to enter", rating: "4.8", href: "https://www.pantheonroma.com/en/", link: "Pantheon", img: img.colosseum, alt: "The Colosseum in Rome", lat: 41.8986, lng: 12.4769 },
    ],
    food: [
      { id: "rome-trastevere", name: "Dinner in Trastevere", kind: "Eat", note: "Cacio e pepe and supplì on a side street, not Piazza di Santa Maria.", duration: "2 hours", price: "$25–$40", rating: "4.8", href: "https://www.getyourguide.com/rome-l33/food-tours-tc107/", link: "Food tours", img: img.tiber, alt: "The Tiber toward St. Peter’s", lat: 41.8893, lng: 12.4686 },
    ],
    plan: [
      { title: "Afternoon you land", detail: "Drop bags in Monti. Walk the Forum fence if the timed ticket is tomorrow. Dinner in Trastevere after 8." },
      { title: "Full day", detail: "Colosseum at opening, Pantheon before noon, a long lunch, then the train north if the next bed is Florence." },
    ],
    tips: ["Book the Colosseum before you book the restaurant.", "Fountains are for photos. Carry a bottle.", "Termini pickpockets are not a myth. Keep the bag in front."],
  },
  florence: {
    days: "2 nights",
    daily: { hostel: "$32–$50", mid: "$50–$85", boutique: "$130–$200" },
    arrive: "Train into Santa Maria Novella. The station is the west edge of the center.",
    leave: "Toward the coast: about 2h 30m to La Spezia, then the village train. Toward Amalfi: Florence–Naples about 3 hours.",
    neighborhoods: [
      { name: "Oltrarno", tier: "Mid-range", price: "$60–$95", tip: "South of the river. Cross Ponte Vecchio when you want a museum." },
      { name: "Santa Maria Novella", tier: "Hostel", price: "$30–$48", tip: "Next to the trains. Convenient and loud. Plus Florence is the usual bed." },
      { name: "Santo Spirito", tier: "Boutique", price: "$140–$210", tip: "Ask for a room off the street. You will not need a taxi." },
    ],
    spots: [
      { id: "florence-uffizi", name: "Uffizi or the Duomo climb", kind: "See", note: "Pick one reserved slot. Doing both eats the day you wanted loose.", duration: "2 hours", price: "Uffizi about €25", rating: "4.7", href: "https://www.uffizi.it/en/tickets", link: "Uffizi tickets", img: img.duomo, alt: "Florence Cathedral facade", lat: 43.7731, lng: 11.256 },
      { id: "florence-oltrarno", name: "Oltrarno evening", kind: "Do", note: "Cross the river and skip a second museum. Santo Spirito is the square.", duration: "Evening", price: "Free", rating: "4.6", href: "https://www.getyourguide.com/florence-l32/", link: "Florence guide", img: img.ponte, alt: "Ponte Vecchio at dusk", lat: 43.7665, lng: 11.2465 },
      { name: "Piazzale Michelangelo", kind: "Do", note: "Walk up from the river at the end of the day. Skip the stalls at the top.", duration: "1 hour", price: "Free", rating: "4.8", href: "https://www.visittuscany.com/en/attractions/piazzale-michelangelo/", link: "Visit Tuscany", img: img.florence, alt: "Florence from Piazzale Michelangelo", lat: 43.7629, lng: 11.265 },
    ],
    food: [
      { id: "florence-market", name: "Mercato Centrale", kind: "Eat", note: "Lunch upstairs at San Lorenzo, then gelato. Closer to how people actually eat.", duration: "1 hour", price: "$12–$20", rating: "4.5", href: "https://www.mercatocentrale.it/", link: "Mercato Centrale", img: img.mercato, alt: "Mercato Centrale hall", lat: 43.7763, lng: 11.253 },
    ],
    plan: [
      { title: "Day you arrive", detail: "One ticket, either Uffizi or the dome. Market lunch. Oltrarno after the heat." },
      { title: "Second day", detail: "Morning wander, Piazzale late, train out. Do not add a second museum." },
    ],
    tips: ["The stone streets are hot by noon in June.", "A reservation is the difference between seeing the Duomo interior and looking at the door."],
  },
  cinque: {
    days: "1 night",
    daily: { hostel: "$40–$60", mid: "$80–$120", boutique: "$150–$220" },
    arrive: "Regional train to La Spezia, then the village train. About 2h 30m–3h from Florence.",
    leave: "A long day back to Naples, about 6–7 hours. This is why the one-week routes skip it.",
    neighborhoods: [
      { name: "Vernazza", tier: "Mid-range", price: "$90–$140", tip: "Stay in one village. A room with no view is the correct booking." },
      { name: "Levanto", tier: "Hostel", price: "$40–$65", tip: "Just outside the park. Easier beds, one more train stop." },
      { name: "Monterosso", tier: "Boutique", price: "$160–$240", tip: "The only real beach, and the bags do not have to climb as far." },
    ],
    spots: [
      { id: "cinque-trail", name: "A village-to-village walk", kind: "Do", note: "Check which sections are open. The train still counts if the path is closed.", duration: "2–4 hours", price: "Park train card about €7.50–€18", rating: "4.6", href: "https://www.parconazionale5terre.it/Eindex.php", link: "Park site", img: img.vernazza, alt: "Vernazza from the path", lat: 44.1354, lng: 9.684 },
      { name: "Manarola harbor", kind: "See", note: "The postcard. Swim off the rocks if the sea is calm.", duration: "1 hour", price: "Free", rating: "4.8", href: "https://www.getyourguide.com/cinque-terre-l1504/", link: "Cinque Terre tours", img: img.manarola, alt: "Manarola above the sea", lat: 44.1068, lng: 9.728 },
      { name: "Riomaggiore from the water", kind: "See", note: "The ferry view is the one the train window crops. Stay on the boat if the path is closed.", duration: "45 minutes", price: "Ferry a few euros", rating: "4.7", href: "https://www.parconazionale5terre.it/Eindex.php", link: "Park site", img: img.riomaggiore, alt: "Riomaggiore from the ferry", lat: 44.0996, lng: 9.7377 },
    ],
    food: [
      { id: "cinque-pesto", name: "Pesto and a harbor lunch", kind: "Eat", note: "Trofie al pesto and a glass of white. Monterosso if someone wants sand.", duration: "1.5 hours", price: "$18–$30", rating: "4.5", href: "https://www.getyourguide.com/cinque-terre-l1504/", link: "Tours", img: img.manarola, alt: "Manarola", lat: 44.1458, lng: 9.6464 },
    ],
    plan: [
      { title: "The one day", detail: "Train in, drop the bag, walk one open section or ride the villages, swim, one dinner, sleep. Leave in the morning." },
      { title: "If you stay a second night", detail: "Monterosso for the sand, or Riomaggiore from the boat. Do not add a hotel change. The train out toward Naples is the long part." },
    ],
    tips: ["Do not change hotels to see all five.", "June trails close after rockfall. Check the park site that morning.", "A Cinque Terre Card covers the village train. Buy it before you are standing at the machine with a ferry to catch."],
  },
  amalfi: {
    days: "2–3 nights",
    daily: { hostel: "$40–$65", mid: "$90–$140", boutique: "$180–$280" },
    arrive: "Florence or Rome to Naples, then Circumvesuviana to Sorrento, about an hour and a few dollars. Ferries cover the coast from there.",
    leave: "About an hour to Naples airport, then a budget flight to Athens, often from about €44.",
    neighborhoods: [
      { name: "Sorrento", tier: "Mid-range", price: "$80–$130", tip: "The base. Trains and ferries both work. The coast road is the thing you are avoiding." },
      { name: "Positano", tier: "Boutique", price: "$200–$350", tip: "Stairs and a view tax. Stay one night if someone insists, not three." },
      { name: "Amalfi town", tier: "Hostel", price: "$45–$70", tip: "Smaller beds, easier ferry. Fine if the group is happy to walk." },
    ],
    spots: [
      { id: "amalfi-path", name: "Path of the Gods", kind: "Do", note: "Bomerano to Nocelle. Start early and know which bus gets you down.", duration: "3–4 hours", price: "Bus fare, or a tour $40–$70", rating: "4.8", href: "https://www.getyourguide.com/amalfi-coast-l831/path-of-the-gods-tc15/", link: "Hike tours", img: img.gods, alt: "The Path of the Gods", lat: 40.628, lng: 14.52 },
      { name: "Amalfi cathedral", kind: "See", note: "The steps on the main square. Go inside, then leave the town to the boats. The square itself is the crowd.", duration: "40 minutes", price: "About €3 for the cloister", rating: "4.6", href: "https://www.amalfitouristoffice.it/en/", link: "Amalfi tourism", img: img.duomoAmalfi, alt: "Amalfi cathedral steps", lat: 40.634, lng: 14.6028 },
      { id: "amalfi-boat", name: "Boat to Positano or Capri", kind: "Do", note: "Ferries from Sorrento beat driving the coast. Capri is a whole day.", duration: "Half day", price: "Ferry $20–$40", rating: "4.6", href: "https://www.ferryhopper.com/en", link: "Ferryhopper", img: img.amalfi, alt: "Amalfi harbor", lat: 40.634, lng: 14.6027 },
    ],
    food: [
      { id: "amalfi-lemon", name: "Seafood and lemons", kind: "Eat", note: "A long lunch in Amalfi town beats a third viewpoint. The delizia al limone is the one sweet.", duration: "2 hours", price: "$25–$45", rating: "4.5", href: "https://www.getyourguide.com/amalfi-coast-l831/", link: "Coast guide", img: img.fornillo, alt: "Fornillo beach, Positano", lat: 40.6281, lng: 14.4849 },
    ],
    plan: [
      { title: "Day 1", detail: "Land in Sorrento. Ferry or bus to one town, swim, early dinner. Do not drive." },
      { title: "Day 2", detail: "Path of the Gods if knees agree, or a boat. Save the flight to Athens for the morning after." },
    ],
    tips: ["The coast road in a rental is how the group stops speaking.", "June is warm and the beaches are pebbles, not sand, except Fornillo and Marina Grande."],
  },
  athens: {
    days: "1–2 nights",
    daily: { hostel: "$25–$40", mid: "$45–$75", boutique: "$110–$170" },
    arrive: "Athens airport to the center is the metro, about 40 minutes, or a fixed-fare taxi. This is the hinge to the islands.",
    leave: "Piraeus ferries. Naxos is about 4–7 hours, Paros 3–5, Santorini 5–8, or a 45-minute flight.",
    neighborhoods: [
      { name: "Koukaki", tier: "Mid-range", price: "$50–$80", tip: "South of the Acropolis. Quieter nights, a short walk up the hill." },
      { name: "Monastiraki", tier: "Hostel", price: "$22–$38", tip: "On top of the metro and the souvlaki. Sleep with earplugs." },
      { name: "Plaka", tier: "Boutique", price: "$120–$180", tip: "The pretty streets. Pick a room off the restaurant lane." },
    ],
    spots: [
      { id: "athens-acropolis", name: "Acropolis and the museum", kind: "See", note: "Official ticket, opening hour. The museum is the air-conditioned half.", duration: "3 hours", price: "about €20, combined higher", rating: "4.8", href: "https://www.acropolis.gr/", link: "Acropolis", img: img.acropolis, alt: "The Acropolis", lat: 37.9715, lng: 23.7267 },
      { id: "athens-plaka", name: "Plaka after the heat", kind: "Do", note: "The neighborhood walk is the evening. Anafiotika is the quiet lane above.", duration: "Evening", price: "Free", rating: "4.6", href: "https://www.getyourguide.com/athens-l48/", link: "Athens guide", img: img.acropolisWide, alt: "Acropolis from Philopappos", lat: 37.9726, lng: 23.7304 },
    ],
    food: [
      { id: "athens-food", name: "Souvlaki and a tavern", kind: "Eat", note: "Monastiraki for a quick souvlaki. A booked tavern in Petralona if you want to sit.", duration: "1–2 hours", price: "$8–$25", rating: "4.7", href: "https://www.getyourguide.com/athens-l48/food-tours-tc107/", link: "Food tours", img: img.acropolis, alt: "Athens and the Acropolis", lat: 37.9756, lng: 23.7229 },
    ],
    plan: [
      { title: "The hinge day", detail: "Acropolis at opening, museum, lunch, Plaka when the stone cools. Ferry the next morning, not the same night, if you can help it." },
    ],
    tips: ["June afternoons are hot. Do the hill early.", "Piraeus is not next to the Acropolis. Leave time for the metro to the port."],
  },
  santorini: {
    days: "2 nights, if you pay for it",
    daily: { hostel: "$45–$70", mid: "$120–$200", boutique: "$250–$450" },
    arrive: "Ferry from Athens, 5–8 hours, or a 45-minute flight into JTR. The bus to Fira exists. Taxis disappear at sunset.",
    leave: "Ferry to Naxos is about 2–3 hours and $30–$55. Flying home from JTR is possible and often awkward.",
    neighborhoods: [
      { name: "Fira", tier: "Mid-range", price: "$110–$180", tip: "The bus hub. You can leave. Oia cannot." },
      { name: "Oia", tier: "Boutique", price: "$280–$500", tip: "The sunset tax. One night if the group has already agreed to blow the ceiling." },
      { name: "Perissa", tier: "Hostel", price: "$40–$65", tip: "The black-sand beach. Not the caldera. That is the point." },
    ],
    spots: [
      { id: "santorini-oia", name: "Caldera walk to Oia", kind: "See", note: "Fira to Oia on the rim, earlier than sunset. The bus back is the plan.", duration: "3 hours", price: "Free, bus a few euros", rating: "4.8", href: "https://www.getyourguide.com/santorini-l753/", link: "Santorini guide", img: img.oia, alt: "Sunset over Oia", lat: 36.4618, lng: 25.3753 },
      { id: "santorini-akrotiri", name: "Akrotiri", kind: "See", note: "The buried town. Quieter than the sunset crowd.", duration: "1.5 hours", price: "about €12", rating: "4.6", href: "https://www.getyourguide.com/santorini-l753/akrotiri-tc15/", link: "Tours", img: img.dome, alt: "A blue dome on the caldera", lat: 36.3518, lng: 25.4034 },
    ],
    food: [
      { id: "santorini-dinner", name: "One sunset dinner, then cook", kind: "Eat", note: "Split one nice meal in Fira or Oia. The apartment kitchen saves the other night.", duration: "2 hours", price: "$40–$80", rating: "4.4", href: "https://www.booking.com/searchresults.html?ss=Santorini&group_adults=4&no_rooms=1", link: "Lodging search", img: img.oiaNight, alt: "Oia after dark", lat: 36.4166, lng: 25.4324 },
    ],
    plan: [
      { title: "Day 1", detail: "Settle in Fira, not a cave in Oia. Swim at Perissa or Ammoudi. Walk the rim only if you started early." },
      { title: "Day 2", detail: "Akrotiri in the morning. One dinner. Ferry toward Naxos if the budget week is the plan." },
    ],
    tips: ["June caldera hotels are the budget breaker.", "A shared apartment with a kitchen is how this island stays inside the researched total."],
  },
  naxos: {
    days: "2 nights",
    daily: { hostel: "$28–$45", mid: "$55–$90", boutique: "$110–$170" },
    arrive: "Fast ferry from Piraeus, about 4 hours on a good day, or the short hop from Paros, 30–60 minutes.",
    leave: "Ferry back toward Athens, or onward. The port is in Chora, under the Portara.",
    neighborhoods: [
      { name: "Chora", tier: "Mid-range", price: "$55–$90", tip: "The old market and the marble gate. Walk to dinner." },
      { name: "Agios Prokopios", tier: "Boutique", price: "$100–$160", tip: "The beach day people mean. A bus from town." },
      { name: "Chora dorms", tier: "Hostel", price: "$25–$40", tip: "Fine if the group is here for the sand, not the thread count." },
    ],
    spots: [
      { id: "naxos-town", name: "Naxos town and the Portara", kind: "See", note: "The marble door at sunset, then the lanes of Kastro.", duration: "1.5 hours", price: "Free", rating: "4.7", href: "https://www.getyourguide.com/naxos-l1416/", link: "Naxos guide", img: img.portara, alt: "The Portara on Naxos", lat: 37.1084, lng: 25.3723 },
      { id: "naxos-beach", name: "Agios Prokopios or Plaka", kind: "Do", note: "The long sandy beach. KTEL buses leave from the Chora waterfront. You do not need a car.", duration: "Half day", price: "Bus about €2", rating: "4.8", href: "https://www.naxos.gr/en/", link: "Naxos", img: img.naxosBeach, alt: "Agios Prokopios at sunset", lat: 37.075, lng: 25.35 },
      { name: "Kastro", kind: "Do", note: "The Venetian lanes above Chora. Walk them before dinner, when the stone is still warm and the shops are quiet.", duration: "45 minutes", price: "Free", rating: "4.6", href: "https://www.naxos.gr/en/", link: "Naxos", img: img.naxosStairs, alt: "Stairs in Chora", lat: 37.1058, lng: 25.3765 },
    ],
    food: [
      { id: "naxos-food", name: "Kitron and grilled fish", kind: "Eat", note: "The citrus liqueur is the one tourist thing worth ordering. Fish in the old market, not the first harbor menu.", duration: "2 hours", price: "$18–$32", rating: "4.6", href: "https://www.getyourguide.com/naxos-l1416/food-tours-tc107/", link: "Food tours", img: img.naxosStairs, alt: "Chora lanes", lat: 37.1036, lng: 25.3761 },
      { name: "A grill off the Portara", kind: "Eat", note: "Souvlaki and a horiatiki a few streets inland. About €10–€14. The view tables charge for the marble door.", duration: "1 hour", price: "$12–$18", rating: "4.5", href: "https://www.naxos.gr/en/", link: "Naxos", img: img.portara, alt: "The Portara", lat: 37.1068, lng: 25.3728 },
    ],
    plan: [
      { title: "Day 1", detail: "Portara at sunset, dinner in the old market, sleep in Chora." },
      { title: "Day 2", detail: "Beach bus. Kitron if someone is curious. This island is why the one-week budget route works." },
    ],
    tips: ["Naxos is the pressure valve against Santorini prices.", "Rent a car only if you want the mountain villages. The beach bus is enough."],
  },
  paros: {
    days: "2 nights",
    daily: { hostel: "$30–$48", mid: "$65–$100", boutique: "$130–$200" },
    arrive: "Ferry from Piraeus, often 3–5 hours, or the tiny hop from Naxos.",
    leave: "To Naxos in 30–60 minutes, often about €5.50.",
    neighborhoods: [
      { name: "Naoussa", tier: "Mid-range", price: "$70–$110", tip: "Harbor in the evening, beach in the afternoon. The two-week route, flying home from Athens, likes it here." },
      { name: "Parikia", tier: "Hostel", price: "$28–$45", tip: "Where the ferry actually docks. Practical, less pretty." },
      { name: "Naoussa lanes", tier: "Boutique", price: "$140–$220", tip: "A small room off the water. June wind is real. Ask about air conditioning." },
    ],
    spots: [
      { id: "paros-naoussa", name: "Naoussa harbor", kind: "See", note: "Evening here. The fishing boats and the lanes behind them.", duration: "Evening", price: "Free", rating: "4.6", href: "https://www.getyourguide.com/paros-l1415/", link: "Paros guide", img: img.naoussa, alt: "Naoussa harbor", lat: 37.1236, lng: 25.238 },
      { id: "paros-ferry", name: "Ferry to Naxos", kind: "Do", note: "The cheap island pairing. Often under an hour and about €5.50–€15.", duration: "30–60 minutes", price: "$6–$15", rating: "4.5", href: "https://www.ferryhopper.com/en", link: "Ferryhopper", img: img.naoussa, alt: "Naoussa harbor", lat: 37.0853, lng: 25.1482 },
      { id: "paros-church", name: "Ekatontapiliani", kind: "See", note: "The old church in Parikia, a short walk from the ferry. Cooler than the harbor at noon.", duration: "40 minutes", price: "Free to enter", rating: "4.6", href: "https://www.paros.gr/", link: "Paros", img: img.parosChurch, alt: "Ekatontapiliani in Parikia", lat: 37.085, lng: 25.1504 },
    ],
    food: [
      { name: "Harbor dinner", kind: "Eat", note: "Grilled octopus and a tomato salad. Sit one street back from the yacht quay.", duration: "2 hours", price: "$20–$35", rating: "4.5", href: "https://www.getyourguide.com/paros-l1415/", link: "Paros guide", img: img.naoussa, alt: "Naoussa", lat: 37.122, lng: 25.236 },
    ],
    plan: [
      { title: "Day 1", detail: "Off the ferry in Parikia, a look at Ekatontapiliani, then the bus or a short ride to Naoussa for the evening." },
      { title: "Day 2", detail: "One beach. Kolymbithres if the wind allows, otherwise Golden Beach. Ferry to Naxos when you are done." },
    ],
    tips: ["The meltemi wind in June can cancel a beach afternoon. Have a town plan.", "Naoussa’s front tables are the noise. Eat one street back and the bill drops."],
  },
  milos: {
    days: "2 nights, off the sample routes",
    daily: { hostel: "$35–$55", mid: "$70–$110", boutique: "$140–$220" },
    arrive: "Ferry from Piraeus, a longer ride than Paros. Fewer boats than to Naxos.",
    leave: "Same way back, or a short flight if the schedule is kind. This is the logistics tax.",
    neighborhoods: [
      { name: "Adamas", tier: "Mid-range", price: "$65–$100", tip: "The port town. Practical base for a boat day." },
      { name: "Plaka", tier: "Boutique", price: "$130–$200", tip: "The hill village. Sunset, then a walk down." },
      { name: "Adamas dorms", tier: "Hostel", price: "$30–$50", tip: "Enough if the boat is the reason you came." },
    ],
    spots: [
      { id: "milos-sarakiniko", name: "Sarakiniko", kind: "See", note: "White rock inlet. Go early and bring water. There is no shade.", duration: "1.5 hours", price: "Free, bus or car to get there", rating: "4.8", href: "https://www.getyourguide.com/milos-l1418/", link: "Milos guide", img: img.sarakiniko, alt: "Sarakiniko", lat: 36.7436, lng: 24.456 },
      { id: "milos-boat", name: "Boat around the island", kind: "Do", note: "Kleftiko and the caves are a boat, not a bus. Book it in Adamas the afternoon you arrive.", duration: "Full day", price: "$40–$90", rating: "4.7", href: "https://www.getyourguide.com/milos-l1418/", link: "Boat tours", img: img.kleftiko, alt: "Kleftiko caves", lat: 36.660, lng: 24.350 },
      { id: "milos-plaka", name: "Plaka and Klima", kind: "See", note: "The hill village at the end of the day, then the boat garages at Klima if you still have light.", duration: "2 hours", price: "Bus a few euros", rating: "4.6", href: "https://www.getyourguide.com/milos-l1418/", link: "Milos guide", img: img.milosVillage, alt: "Plaka and Klima", lat: 36.744, lng: 24.423 },
    ],
    food: [
      { name: "Lunch in Plaka", kind: "Eat", note: "Eat after Sarakiniko, not at the inlet. There is nothing there.", duration: "1 hour", price: "$15–$25", rating: "4.4", href: "https://www.getyourguide.com/milos-l1418/", link: "Milos guide", img: img.sarakiniko, alt: "Milos coast", lat: 36.744, lng: 24.423 },
    ],
    plan: [
      { title: "Day 1", detail: "Adamas, drop the bags, book the morning boat, sunset in Plaka." },
      { title: "Day 2", detail: "Kleftiko if the wind allows. Sarakiniko early, with water. Do not stack this on Santorini unless the ceiling already moved." },
    ],
    tips: ["Fewer crowds than Santorini, more logistics.", "Heart it if the group wants the rocks. Do not heart it and Santorini and Mykonos.", "Sarakiniko has no shade and no café. The van at the parking lot is priced like an airport."],
  },
  mykonos: {
    days: "1 night, on purpose",
    daily: { hostel: "$40–$70", mid: "$130–$220", boutique: "$250–$450" },
    arrive: "Ferry from Athens or a short flight. June prices behave like Santorini.",
    leave: "A ferry back to Athens is the clean exit. Fly home from Athens, not from the party island.",
    neighborhoods: [
      { name: "Mykonos town", tier: "Mid-range", price: "$140–$220", tip: "Windmills and the lanes. You are paying for the address." },
      { name: "Ornos", tier: "Hostel", price: "$40–$70", tip: "A beach bus away. Sleep here if the night out is the only reason." },
      { name: "Town hotel", tier: "Boutique", price: "$280–$500", tip: "This is how the shared ceiling breaks. One night, agreed in advance." },
    ],
    spots: [
      { id: "mykonos-town", name: "Mykonos town", kind: "See", note: "Windmills and Little Venice before the evening crowd.", duration: "2 hours", price: "Free", rating: "4.5", href: "https://www.getyourguide.com/mykonos-l752/", link: "Mykonos guide", img: img.windmills, alt: "Windmills in Mykonos", lat: 37.4446, lng: 25.3256 },
      { id: "mykonos-night", name: "One night out", kind: "Do", note: "Pick a night. The rest of the trip should not be priced like this.", duration: "One night", price: "Cover and drinks, easily $40+", rating: "4.2", href: "https://www.booking.com/searchresults.html?ss=Mykonos&group_adults=4&no_rooms=1", link: "Lodging search", img: img.windmills, alt: "Mykonos windmills", lat: 37.4462, lng: 25.326 },
    ],
    food: [
      { name: "A normal dinner first", kind: "Eat", note: "Eat in town before the clubs. Seafood on the harbor is the meal. The club is not dinner.", duration: "1.5 hours", price: "$25–$45", rating: "4.3", href: "https://www.getyourguide.com/mykonos-l752/", link: "Mykonos guide", img: img.windmills, alt: "Mykonos town", lat: 37.4467, lng: 25.3289 },
    ],
    plan: [
      { title: "The one night", detail: "Windmills late afternoon, dinner, one place, ferry out. Heart it only if the group will pay for that on purpose." },
    ],
    tips: ["June does not make Mykonos cheap.", "If the shared ceiling is $1,800, this island is the argument, not the plan."],
  },
};
