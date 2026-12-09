# Andiamo

A small web app for planning a post-graduation trip with friends. It is aimed at Villanova ’27, flying from Philadelphia or New York in early June 2027, with Italy + Greece as the main idea and cheaper trips beside it.

The sample group loads at `/` (invite code `nova27`). Five fictional friends have already answered the survey and hearted a few places, so the overlap, the budget fight, and the plan are visible immediately.

## What you can do

- Create a trip and copy an invite link (`/t/<code>`).
- Each person saves a short survey: name, budget, dates in late May and June 2027, one week or two, vibes, and how nice the lodging should be.
- The group tab shows shared dates, the budget range that fits every answer, a preference tally, and what people hearted.
- Compare trips with a 1-week / 2-week toggle and a lodging slider. Costs recompute in the browser. Stopover add-ons (Icelandair, TAP, Turkish, Copa) are labeled when they do or do not apply.
- Italy + Greece has route options, an OpenStreetMap map, trains and ferries with rough times and costs, and things to see, do, and eat. Heart any of them.
- The plan tab turns the surveys and hearts into one recommended itinerary, a day-by-day, a per-person estimate, and the conflict the group still has to settle. **Ask Grok** calls the xAI API when a key is set, and otherwise keeps the built-in plan.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Data is stored in `data/db.json` on the server. Everyone using that server shares the same trips. Delete the file to restore the sample group.

## Environment

Copy `.env.example` to `.env.local`. Both keys are optional.

| Variable | Purpose |
| --- | --- |
| `XAI_API_KEY` or `GROK_API_KEY` | Enables **Ask Grok** on the plan tab. |
| `XAI_MODEL` | Model name. Defaults to `grok-3`. |

No database password is required. The app does not call a hosted database.

## Deploy

This is a Node server, not a serverless function. `data/db.json` has to live on a disk that survives restarts, or the group’s answers disappear.

```bash
npm run build
npm start
```

On Render, Railway, Fly.io, or a VPS: set the start command to `npm start`, keep the disk, and set `XAI_API_KEY` in the host’s environment if you want the AI note. Do not deploy it as a Vercel serverless app unless you replace `lib/store.ts` with a real database. The JSON file will not persist there.

The invite link is `/t/<code>`. Send that, not the home page, if the home page is only the sample.

## Costs

Figures are **estimates** for early June 2027, per person, from PHL or NYC, with about four friends sharing lodging. They are December 2026 fare snapshots and public cost guides, not quotes.

Mid-range on the slider is that researched total (flights, lodging, food, getting around). Hostel and budget scale lodging and food down. Boutique and luxury scale them up. Flights and local transport stay the same. Most sightseeing tickets, bags, insurance, and nightlife are not inside the total. Peru’s “getting around” line does include Machu Picchu entry, bus, and train.

A one-week Italy + Greece estimate at mid-range is about $1,800–$3,000. Portugal + Spain is about $1,350–$2,300. Puerto Rico is about $600–$1,200. Icelandair’s stopover does not make the airfare cheaper. It adds Iceland at about $110–$190 a day, and Icelandair does not fly from PHL (JFK, EWR, and Boston do). A sampled Lisbon nonstop was about $818 from JFK and $1,308 from PHL, so the app links both NYC and Philadelphia.

## Photos and booking links

Photos are from Unsplash under the Unsplash License. Booking buttons are real search links (Google Flights, Skyscanner, Booking.com, Hostelworld, Airbnb, Ferryhopper, Trenitalia, Italo, and official attraction sites). They open a search. They do not book anything.

## Screenshots

The sample group, the cost comparison, and the Italy + Greece map:

![Group summary](docs/screenshots/group.png)

![First-run survey](docs/screenshots/survey.png)

![Compare trips](docs/screenshots/compare.png)

![Italy and Greece route](docs/screenshots/route.png)

![Rome](docs/screenshots/city.png)

Later passes: `docs/screenshots/group-v3.png`, `survey-v3.png`, `route-v3.png`, `city-v3.png`, `city-lower-v3.png`, `plan-v3.png`.
