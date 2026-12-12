# Andiamo

A small web app for planning a post-graduation trip with friends. It is aimed at Villanova ’27, flying from Philadelphia or New York in early June 2027, with Italy + Greece as the main idea and cheaper trips beside it.

`/` is the landing page. The sample group is at `/t/nova27`. Five fictional friends have already answered the survey and hearted a few places, so the overlap, the budget fight, and the plan are visible immediately.

## What you can do

- Create a trip and copy an invite link (`/t/<code>`).
- Each person saves a short survey: name, budget, dates in late May and June 2027, one week or two, vibes, and how nice the lodging should be.
- The group tab shows shared dates, the budget range that fits every answer, a preference tally, and what people hearted.
- Compare trips with a 1-week / 2-week toggle and a lodging slider. Costs recompute in the browser. Stopover add-ons (Icelandair, TAP, Turkish, Copa) are labeled when they do or do not apply.
- Italy + Greece has route options, an OpenStreetMap map, trains and ferries with rough times and costs, and things to see, do, and eat. Heart any of them.
- The plan tab turns the surveys and hearts into one recommended itinerary. Reorder cities, change nights, and the estimate updates. **Ask Grok** proposes a diff you can accept. With no API key, that suggestion is built in. Export an `.ics` file or print the itinerary.
- The group tab estimates the trip at each comfort tier and keeps a deposit checklist for flights, the first night, and ferries.
- The wallet tab pools money for flights, stays, ferries, and tickets. Each person pays their share with Stripe Checkout, or the organizer marks a share paid outside the app. A settle-up view covers expenses someone already fronted.
- Book searches sample or live fares, stay searches, and ticket links. Any result can be added to the wallet.
- Discover ranks extra places from the survey and the hearts. Ask for something like “somewhere quieter than Mykonos.”
- The plan is a day-by-day with morning, afternoon, and evening, plus the train or ferry between cities. Drag a day to reorder cities. Anything in Book or Discover can drop onto a day.
- The group tab has polls (with a deadline and a nudge for people who have not voted) and a packing list. Personal items include a passport that stays valid for three months after you leave Schengen, and an ETIAS note for 2027. Shared items are one check for the group.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Without Supabase, data is stored in `data/db.json` on the server. Everyone using that server shares the same trips. Delete the file to restore the sample group.

## Environment

Copy `.env.example` to `.env.local`. Every value is optional.

| Variable                        | Purpose                                                                                                                                                                                         |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `XAI_API_KEY` or `GROK_API_KEY` | Enables **Ask Grok** on the plan tab.                                                                                                                                                           |
| `XAI_MODEL`                     | Model name. Defaults to `grok-3`.                                                                                                                                                               |
| `SUPABASE_URL`                  | Project URL. Together with the anon key, stores trips in Supabase.                                                                                                                              |
| `SUPABASE_ANON_KEY`             | Publishable anon key. Leave both empty to use `data/db.json`.                                                                                                                                   |
| `STRIPE_SECRET_KEY`             | The organizer’s Stripe secret key. Test keys start with `sk_test_`. Checkout charges this account. Leave empty and “Pay my share” records a demo payment with no card.                          |
| `STRIPE_WEBHOOK_SECRET`         | Signing secret for `POST /api/stripe/webhook`. In test mode, `stripe listen --forward-to localhost:3000/api/stripe/webhook` prints it. The webhook marks a share paid after Checkout completes. |
| `PLATFORM_FEE_PERCENT`          | Optional percent added as its own line on a pooled payment, so the app can earn on money that still settles in the organizer’s account. Default `0`. Capped at 30.                              |
| `TRAVELPAYOUTS_TOKEN`           | [Aviasales Data API](https://www.travelpayouts.com/developers/api) token. Without it, flight search shows labeled sample fares.                                                                 |
| `TRAVELPAYOUTS_MARKER`          | Travelpayouts affiliate marker on Skyscanner deep links.                                                                                                                                        |
| `BOOKING_AID`                   | Booking.com affiliate `aid` from the [Booking.com affiliate programme](https://www.booking.com/affiliate-program/v2/index.html).                                                                |
| `EXPEDIA_AFFILIATE`             | Expedia Group / Vrbo `camref` from their affiliate programme. Used on Expedia and Vrbo searches.                                                                                                |
| `GYG_PARTNER_ID`                | [GetYourGuide partner](https://partner.getyourguide.com/) id on ticket links.                                                                                                                   |
| `VIATOR_PID`                    | [Viator affiliate](https://www.viator.com/affiliates) partner id on ticket links.                                                                                                               |

Pooled payments go to the organizer’s Stripe account. Andiamo does not hold a balance, pay hosts, or issue tickets. The organizer books and pays out. Airbnb has no public affiliate programme, so those searches are labeled as not commissioned. Affiliate links that do carry a partner id help fund Andiamo.

## Deploy

### Vercel

The app can run on Vercel with no disk. Set these environment variables on the project (the publishable anon key, not the secret key):

| Variable            | Purpose                                                        |
| ------------------- | -------------------------------------------------------------- |
| `SUPABASE_URL`      | Supabase project URL.                                          |
| `SUPABASE_ANON_KEY` | Publishable anon key. Reads and writes `public.andiamo_store`. |

The table is `key text primary key`, `data jsonb not null`, `updated_at timestamptz`. The whole database is one row, `key = 'db'`. If that row is missing, the server seeds it from the committed `data/db.json` (the `nova27` demo) and does not write the file. API routes are dynamic, so trip data is not cached as a static page.

`XAI_API_KEY` is still optional. Leave `SUPABASE_URL` and `SUPABASE_ANON_KEY` unset to keep the JSON file.

### A Node host with a disk

Without those two variables, answers live in `data/db.json`. That file has to survive restarts.

```bash
npm run build
npm start
```

On Render, Railway, Fly.io, or a VPS: set the start command to `npm start` and keep the disk. Set `XAI_API_KEY` in the host’s environment if you want the AI note.

The invite link is `/t/<code>`. Send that, not the home page, if the home page is only the sample.

## Costs

Figures are **estimates** for early June 2027, per person, from PHL or NYC, with about four friends sharing lodging. They are December 2026 fare snapshots and public cost guides, not quotes.

Mid-range on the slider is that researched total (flights, lodging, food, getting around). Hostel and budget scale lodging and food down. Boutique and luxury scale them up. Flights and local transport stay the same. Most sightseeing tickets, bags, insurance, and nightlife are not inside the total. Peru’s “getting around” line does include Machu Picchu entry, bus, and train.

A one-week Italy + Greece estimate at mid-range is about $1,800–$3,000. Portugal + Spain is about $1,350–$2,300. Puerto Rico is about $600–$1,200. Icelandair’s stopover does not make the airfare cheaper. It adds Iceland at about $110–$190 a day, and Icelandair does not fly from PHL (JFK, EWR, and Boston do). A sampled Lisbon nonstop was about $818 from JFK and $1,308 from PHL, so the app links both NYC and Philadelphia.

## Photos and booking links

Photos are from Unsplash under the Unsplash License, plus a few Wikimedia Commons images. Booking buttons open a prefilled search (Google Flights, Skyscanner, Booking.com, Hostelworld, Airbnb, Expedia, Vrbo, GetYourGuide, Viator, Ferryhopper, Trainline, Italo). They do not book anything. Outbound links go through `/api/out`, which adds an affiliate id only when that env var is set.

## Screenshots

The sample group, the cost comparison, and the Italy + Greece map:

![Group summary](docs/screenshots/group.png)

![First-run survey](docs/screenshots/survey.png)

![Compare trips](docs/screenshots/compare.png)

![Italy and Greece route](docs/screenshots/route.png)

![Rome](docs/screenshots/city.png)

Later passes: `docs/screenshots/group-v3.png`, `survey-v3.png`, `route-v3.png`, `city-v3.png`, `city-lower-v3.png`, `plan-v3.png`.
