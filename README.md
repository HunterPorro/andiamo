# Andiamo

Andiamo plans a group trip in the open. Everyone answers a short survey once: the days they are free, what they can spend, one week or two, and what they want the days to feel like. Andiamo works out the dates and budget that suit the whole group, proposes a route, and gives everyone one shared plan to argue over, edit and pay into.

It was built for the Villanova class of 2027 trip (Philadelphia or New York, early June 2027, Italy and Greece), so the research and the defaults lean that way. Cheaper alternatives such as Portugal, Puerto Rico and the Yucatán sit beside it in Compare.

The sample group lives at `/t/nova27`. Five made-up friends have already answered, hearted places, voted, added flights and logged an expense, so every screen has something on it.

## What's in a trip

| Tab         | What it does                                                                                                                                                                                               |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Group**   | Shared dates, the budget everyone can live with, who wants what, and a feed of recent changes. Polls with deadlines, an arrivals board that pairs up people landing together, and a packing list.          |
| **Explore** | Compare destinations at one or two weeks and five comfort levels. Route options for Italy and Greece on a map, with the trains and ferries between cities. City guides and a ranked list of nearby places. |
| **Plan**    | One itinerary built from the surveys and hearts. Reorder cities, change nights, drag plans between days. Export to a calendar or print. Optional suggestions from Grok.                                    |
| **Book**    | What the group has already booked, with references and the nights still missing a bed. Flight search (sample or live fares), stay searches and ticket links.                                               |
| **Money**   | Pool money for flights, stays and ferries through Stripe Checkout, or mark shares paid outside the app. Log expenses in euros or dollars and settle up in as few payments as possible.                     |

There are no accounts. Anyone with the trip link can see and change it, which is the point, so send the link only to the people going.

## Running it locally

Andiamo needs Node 20 or newer (`.nvmrc` pins 22).

```bash
npm install
npm run dev
```

Open http://localhost:3000. With no Supabase settings, trips are stored in `.data/db.json`, which is created on first run and ignored by git. Delete it to get a fresh copy of the sample trip.

### Scripts

| Command             | What it runs                                             |
| ------------------- | -------------------------------------------------------- |
| `npm run dev`       | Next.js dev server                                       |
| `npm run build`     | Production build                                         |
| `npm start`         | Serve the production build                               |
| `npm test`          | Unit tests with Node's test runner (`test/*.test.ts`)    |
| `npm run typecheck` | `tsc --noEmit`                                           |
| `npm run lint`      | ESLint with the Next.js rules                            |
| `npm run format`    | Prettier, writing changes                                |
| `npm run check`     | Typecheck, lint, format check and tests, as CI runs them |

CI runs `check` and a production build on every push and pull request.

## How the code is laid out

```
app/                 Routes, API handlers and styles
  api/trips/[code]/  One handler per kind of change (members, hearts, polls, wallet, arrivals, reservations…)
  styles/            Ticket header, feature screens and the home page, on top of globals.css
  t/[code]/          The trip, its printable itinerary and its link preview image
components/
  home/              Home page, hero postcard and the budget chart
  trip/              The trip shell, ticket header, onboarding survey and invite sheet
  group/ explore/ plan/ book/ money/   One folder per tab
  map/               Leaflet maps, loaded on the client only
  ui/                Small shared pieces: avatar, heart button, who-am-I picker
lib/
  store.ts           Reads and writes; every change goes through updateTrip()
  api.ts             Typed client the components use to call the API
  logic.ts           Overlap, budgets, the recommended plan and cost estimates
  catalog.ts         Destinations, cities, routes and legs
  arrivals.ts, reservations.ts, activity.ts, wallet.ts, polls.ts, packing.ts
  demo.ts            The sample trip
test/                Tests for the logic above and the store
```

### Data

Everything is one JSON document with a table per kind of row: trips, members, hearts, pools, expenses, polls, votes, plan items, packing, arrivals, reservations and activity. `lib/store.ts` loads it, applies one change inside `updateTrip(code, change)`, records an activity row where it makes sense, and writes it back. Writes are queued in-process so two requests can't overwrite each other, and the file is replaced atomically.

On Supabase the same document is one row in `public.andiamo_store` (`key text primary key`, `data jsonb not null`, `updated_at timestamptz`) with `key = 'db'`. If the sample trip is missing it is added again on the next read.

## Configuration

Copy `.env.example` to `.env.local`. Every value is optional; with none set the app runs on sample fares, demo checkout and the local JSON file.

| Variable                        | Purpose                                                                                                                                                                                         |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `XAI_API_KEY` or `GROK_API_KEY` | Lets **Second opinion** on the plan tab ask Grok. Without it, a built-in rule suggests the change.                                                                                              |
| `XAI_MODEL`                     | Model name. Defaults to `grok-3`.                                                                                                                                                               |
| `SUPABASE_URL`                  | Project URL. Together with the anon key, stores trips in Supabase.                                                                                                                              |
| `SUPABASE_ANON_KEY`             | Publishable anon key. Leave both empty to use the local JSON file.                                                                                                                              |
| `STRIPE_SECRET_KEY`             | The organizer’s Stripe secret key. Test keys start with `sk_test_`. Checkout charges this account. Leave empty and “Pay my share” records a demo payment with no card.                          |
| `STRIPE_WEBHOOK_SECRET`         | Signing secret for `POST /api/stripe/webhook`. In test mode, `stripe listen --forward-to localhost:3000/api/stripe/webhook` prints it. The webhook marks a share paid after Checkout completes. |
| `PLATFORM_FEE_PERCENT`          | Optional percent added as its own line on a pooled payment, so the app can earn on money that still settles in the organizer’s account. Default `0`. Capped at 30.                              |
| `TRAVELPAYOUTS_TOKEN`           | [Aviasales Data API](https://www.travelpayouts.com/developers/api) token. Without it, flight search shows labeled sample fares.                                                                 |
| `TRAVELPAYOUTS_MARKER`          | Travelpayouts affiliate marker on Skyscanner deep links.                                                                                                                                        |
| `BOOKING_AID`                   | Booking.com affiliate `aid` from the [Booking.com affiliate programme](https://www.booking.com/affiliate-program/v2/index.html).                                                                |
| `EXPEDIA_AFFILIATE`             | Expedia Group / Vrbo `camref` from their affiliate programme. Used on Expedia and Vrbo searches.                                                                                                |
| `GYG_PARTNER_ID`                | [GetYourGuide partner](https://partner.getyourguide.com/) id on ticket links.                                                                                                                   |
| `VIATOR_PID`                    | [Viator affiliate](https://www.viator.com/affiliates) partner id on ticket links.                                                                                                               |
| `ANDIAMO_DB_FILE`               | Where the local JSON store lives. Defaults to `.data/db.json`.                                                                                                                                  |

Pooled payments go to the organizer's Stripe account. Andiamo does not hold a balance, pay hosts or issue tickets. Airbnb has no public affiliate programme, so those searches are marked as not commissioned.

## Deploying

**Vercel or any host without a disk:** set `SUPABASE_URL` and `SUPABASE_ANON_KEY` (the publishable key, never the service key) and create the table above. API routes are dynamic, so trip data is never cached as a static page.

**A Node host with a disk** (Render, Railway, Fly.io, a VPS): `npm run build`, then `npm start`, and keep `.data/` (or `ANDIAMO_DB_FILE`) on a persistent volume.

Send people the trip link, `/t/<code>`, not the home page.

## Costs

Figures are **estimates** for early June 2027, per person, from PHL or NYC, with about four friends sharing lodging. They are December 2026 fare snapshots and public cost guides, not quotes.

Mid-range on the slider is that researched total (flights, lodging, food, getting around). Hostel and budget scale lodging and food down. Boutique and luxury scale them up. Flights and local transport stay the same. Most sightseeing tickets, bags, insurance, and nightlife are not inside the total. Peru’s “getting around” line does include Machu Picchu entry, bus, and train.

A one-week Italy + Greece estimate at mid-range is about $1,800–$3,000. Portugal + Spain is about $1,350–$2,300. Puerto Rico is about $600–$1,200. Icelandair’s stopover does not make the airfare cheaper. It adds Iceland at about $110–$190 a day, and Icelandair does not fly from PHL (JFK, EWR, and Boston do). A sampled Lisbon nonstop was about $818 from JFK and $1,308 from PHL, so the app links both NYC and Philadelphia.

## Photos and booking links

Photos are from Unsplash under the Unsplash License, plus a few Wikimedia Commons images. Booking buttons open a prefilled search (Google Flights, Skyscanner, Booking.com, Hostelworld, Airbnb, Expedia, Vrbo, GetYourGuide, Viator, Ferryhopper, Trainline, Italo). They do not book anything. Outbound links go through `/api/out`, which adds an affiliate id only when that env var is set.

## Contributing

Branch from `main`, keep commits small and focused, and run `npm run check` before opening a pull request. New logic goes in `lib/` with a test beside the others in `test/`; components call the API through `lib/api.ts` rather than `fetch`. Colors come from the tokens at the top of `app/globals.css` (and `lib/palette.ts` for charts and maps), so a new screen should not need a hex value.
