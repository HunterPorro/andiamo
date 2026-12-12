"use client";

import Image from "next/image";
import { useState } from "react";
import { useDialog } from "@/components/ui/useDialog";
import { cityById, TIER_LABEL, VIBE_LABEL, WINDOW_END, WINDOW_START } from "@/lib/catalog";
import { eachDate, money, pretty } from "@/lib/logic";
import type { Lodging, MemberInput, Vibe } from "@/lib/types";
import { palette } from "@/lib/palette";

const CONFETTI = [palette.sea, palette.coral, palette.lemon, palette.olive];

const VIBES = Object.keys(VIBE_LABEL) as Vibe[];
const TIERS: Lodging[] = ["hostel", "budget", "mid", "boutique", "luxury"];

const VIBE_PHOTO: Record<Vibe, { src: string; alt: string }> = {
  beaches: {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/31/Agios_Prokopios_Beach_at_sunset%2C_Naxos%2C_Greece_julesvernex2.jpg/1280px-Agios_Prokopios_Beach_at_sunset%2C_Naxos%2C_Greece_julesvernex2.jpg",
    alt: "Agios Prokopios beach on Naxos",
  },
  nightlife: {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8a/Windmills_in_Mykonos_02.jpg/1280px-Windmills_in_Mykonos_02.jpg",
    alt: "Windmills above Mykonos town",
  },
  history: {
    src: "https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=800&q=70",
    alt: "The Colosseum in Rome",
  },
  food: {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d1/Mercato_centrale_di_san_lorenzo_02.jpg/1280px-Mercato_centrale_di_san_lorenzo_02.jpg",
    alt: "Mercato Centrale in Florence",
  },
  islands: {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/da/Naxos_%CE%9D%CE%AC%CE%BE%CE%BF%CF%82_Chora_2020-08-20_28_Portara_%CE%A0%CE%BF%CF%81%CF%84%CE%AC%CF%81%CE%B1.jpg/1280px-Naxos_%CE%9D%CE%AC%CE%BE%CE%BF%CF%82_Chora_2020-08-20_28_Portara_%CE%A0%CE%BF%CF%81%CF%84%CE%AC%CF%81%CE%B1.jpg",
    alt: "The Portara on Naxos",
  },
  hiking: {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e9/Manarola_NW_Cinque_Terre_Sep23_A7C_07233.jpg/1280px-Manarola_NW_Cinque_Terre_Sep23_A7C_07233.jpg",
    alt: "Manarola in the Cinque Terre",
  },
};

const VIBE_HINT: Record<Vibe, string> = {
  beaches: "Agios Prokopios, Plaka, a swim day",
  nightlife: "Mykonos once, not the whole budget",
  history: "Colosseum, Acropolis, Uffizi",
  food: "Trastevere, Mercato Centrale, a tavern",
  islands: "Naxos, Paros, maybe Santorini",
  hiking: "Path of the Gods, Cinque Terre trails",
};

const BED: Record<Lodging, string> = {
  hostel: "A dorm near Termini or the port. Fine for one night.",
  budget: "A private room. Basic hotel or a tight apartment.",
  mid: "A flat split four ways. This is the researched baseline.",
  boutique: "A small hotel on a quieter street. Rooms that face a bus route cost less.",
  luxury: "A caldera view or a pool. This is how the ceiling breaks.",
};

const STEPS = 8;

export function Onboarding({
  tripName,
  onDone,
  onLater,
  saving,
  error,
}: {
  tripName: string;
  onDone: (input: MemberInput) => void;
  onLater: () => void;
  saving: boolean;
  error?: string | null;
}) {
  const dialog = useDialog<HTMLDivElement>(onLater);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [form, setForm] = useState<MemberInput>({
    name: "",
    budgetMin: 1500,
    budgetMax: 2800,
    freeFrom: "2027-06-05",
    freeTo: "2027-06-19",
    blackouts: [],
    length: "either",
    vibes: [],
    lodging: "mid",
  });
  const days = eachDate(WINDOW_START, WINDOW_END);

  function go(next: number) {
    setDir(next > step ? 1 : -1);
    setStep(next);
  }

  function pickDate(day: string) {
    setForm((f) => {
      if (!f.freeFrom || (f.freeFrom && f.freeTo && f.freeFrom !== f.freeTo)) {
        return { ...f, freeFrom: day, freeTo: day, blackouts: [] };
      }
      const [a, b] = f.freeFrom <= day ? [f.freeFrom, day] : [day, f.freeFrom];
      return { ...f, freeFrom: a, freeTo: b, blackouts: f.blackouts.filter((d) => d >= a && d <= b) };
    });
  }

  function toggleBlackout(day: string) {
    setForm((f) => ({
      ...f,
      blackouts: f.blackouts.includes(day) ? f.blackouts.filter((d) => d !== day) : [...f.blackouts, day],
    }));
  }

  function toggleVibe(v: Vibe) {
    setForm((f) => ({
      ...f,
      vibes: f.vibes.includes(v) ? f.vibes.filter((x) => x !== v) : [...f.vibes, v],
    }));
  }

  const canNext = step !== 0 || form.name.trim().length > 0;

  return (
    <div className="sheet-scrim onboard-scrim">
      <div className="onboard" role="dialog" aria-modal="true" aria-label={`Survey for ${tripName}`} ref={dialog} tabIndex={-1}>
        <header className="onboard-top">
          <div className="progress" aria-hidden>
            <i style={{ width: `${((step + 1) / STEPS) * 100}%` }} />
          </div>
          <span className="stepcount">
            {step + 1} / {STEPS}
          </span>
        </header>

        <div className="onboard-main">
          <div className={`onboard-stage ${dir > 0 ? "forward" : "back"}`} key={step}>
            {step === 0 && (
              <div className="q">
                <p className="eyebrow">{tripName}</p>
                <h1>What should the group call you?</h1>
                <p className="sub">Your name shows on hearts, the date grid, and the plan. First name is enough.</p>
                <input
                  className="biginput"
                  autoFocus
                  placeholder="Maya"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  aria-label="Your name"
                />
              </div>
            )}

            {step === 1 && (
              <div className="q">
                <p className="eyebrow">Length</p>
                <h1>One week or two?</h1>
                <p className="sub">Graduation is early June. A week is Rome, Florence, Athens, and one island. Two weeks adds the coast.</p>
                <div className="choices">
                  {(
                    [
                      ["1", "1 week", "About Jun 5–13. Four stops. Fly into Rome, home from Athens."],
                      ["2", "2 weeks", "Coast plus two islands. More trains and one ferry day."],
                      ["either", "Either", "Use me wherever the overlap lands."],
                    ] as const
                  ).map(([id, title, detail]) => (
                    <button
                      key={id}
                      type="button"
                      className={form.length === id ? "choice on" : "choice"}
                      aria-pressed={form.length === id}
                      onClick={() => setForm({ ...form, length: id })}
                    >
                      <strong>{title}</strong>
                      <span>{detail}</span>
                      {form.length === id && <em className="tick">Selected</em>}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="q">
                <p className="eyebrow">Dates</p>
                <h1>Which days are you free?</h1>
                <p className="sub">
                  Tap a start day, then an end day. Window is {pretty(WINDOW_START)} through {pretty(WINDOW_END)}. Right now{" "}
                  {pretty(form.freeFrom)} to {pretty(form.freeTo)}.
                </p>
                <DateGrid days={days} from={form.freeFrom} to={form.freeTo} onPick={pickDate} />
              </div>
            )}

            {step === 3 && (
              <div className="q">
                <p className="eyebrow">Blackouts</p>
                <h1>Any day inside that range you can’t do?</h1>
                <p className="sub">Weddings, a sibling’s graduation, a flight you already hold. Skip this if the whole range works.</p>
                <DateGrid days={days} from={form.freeFrom} to={form.freeTo} blackouts={form.blackouts} onPick={toggleBlackout} />
              </div>
            )}

            {step === 4 && (
              <div className="q">
                <p className="eyebrow">Per person</p>
                <h1>What can you spend, all in?</h1>
                <p className="sub">Flights, a bed split about four ways, food, and getting around. Tickets and nightlife sit on top.</p>
                <p className="budget-read">
                  {money(form.budgetMin)} – {money(form.budgetMax)}
                </p>
                <label className="range-label">
                  Lowest you can do
                  <input
                    type="range"
                    min={400}
                    max={4500}
                    step={50}
                    value={form.budgetMin}
                    onChange={(e) => {
                      const budgetMin = Number(e.target.value);
                      setForm((f) => ({ ...f, budgetMin, budgetMax: Math.max(f.budgetMax, budgetMin) }));
                    }}
                  />
                </label>
                <label className="range-label">
                  Highest you’ll go
                  <input
                    type="range"
                    min={400}
                    max={5000}
                    step={50}
                    value={form.budgetMax}
                    onChange={(e) => {
                      const budgetMax = Number(e.target.value);
                      setForm((f) => ({ ...f, budgetMax, budgetMin: Math.min(f.budgetMin, budgetMax) }));
                    }}
                  />
                </label>
              </div>
            )}

            {step === 5 && (
              <div className="q">
                <p className="eyebrow">Pick a few</p>
                <h1>What do you want the days to feel like?</h1>
                <p className="sub">Choose every one that sounds like your trip. The plan uses these when people want different things.</p>
                <div className="vibes">
                  {VIBES.map((v) => (
                    <button
                      key={v}
                      type="button"
                      className={form.vibes.includes(v) ? "vibe on" : "vibe"}
                      aria-pressed={form.vibes.includes(v)}
                      onClick={() => toggleVibe(v)}
                    >
                      <img src={VIBE_PHOTO[v].src} alt="" loading="lazy" decoding="async" />
                      <span>
                        <strong>{VIBE_LABEL[v]}</strong>
                        {VIBE_HINT[v]}
                        {form.vibes.includes(v) && <em className="tick">Selected</em>}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 6 && (
              <div className="q">
                <p className="eyebrow">Where you sleep</p>
                <h1>How nice does the bed need to be?</h1>
                <p className="sub">Mid-range is a shared apartment. Santorini and Mykonos jump a tier even when you don’t mean to.</p>
                <div className="choices">
                  {TIERS.map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      className={form.lodging === tier ? "choice on" : "choice"}
                      aria-pressed={form.lodging === tier}
                      onClick={() => setForm({ ...form, lodging: tier })}
                    >
                      <strong>{TIER_LABEL[tier]}</strong>
                      <span>{BED[tier]}</span>
                      {form.lodging === tier && <em className="tick">Selected</em>}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 7 && (
              <div className="q done">
                <div className="confetti" aria-hidden>
                  {Array.from({ length: 18 }).map((_, i) => (
                    <i
                      key={i}
                      style={{
                        left: `${(i * 53) % 100}%`,
                        animationDelay: `${(i % 6) * 0.08}s`,
                        background: CONFETTI[i % CONFETTI.length],
                      }}
                    />
                  ))}
                </div>
                <p className="eyebrow">You’re in</p>
                <h1>{form.name.trim().split(" ")[0]}, the group can see you.</h1>
                <p className="sub">
                  {pretty(form.freeFrom)} to {pretty(form.freeTo)}, {money(form.budgetMin)}–{money(form.budgetMax)},{" "}
                  {form.length === "either" ? "one or two weeks" : form.length === "1" ? "one week" : "two weeks"}. Hearts come next.
                </p>
              </div>
            )}
          </div>
          <PassPreview tripName={tripName} form={form} step={step} />
        </div>

        <footer className="onboard-bar">
          {error && <p className="err">{error}</p>}
          <button type="button" className="textbtn" onClick={() => (step === 0 ? onLater() : go(step - 1))} disabled={saving}>
            {step === 0 ? "Not now" : "Back"}
          </button>
          {step === 3 || step === 5 ? (
            <button type="button" className="textbtn" onClick={() => go(step + 1)}>
              Skip
            </button>
          ) : (
            <span className="skip-slot" />
          )}
          {step < 7 ? (
            <button type="button" className="btn primary" disabled={!canNext} onClick={() => go(step + 1)}>
              Continue
            </button>
          ) : (
            <button type="button" className="btn primary" disabled={saving} onClick={() => onDone({ ...form, name: form.name.trim() })}>
              {saving ? "Saving…" : "See the group"}
            </button>
          )}
        </footer>
      </div>
    </div>
  );
}

/**
 * The boarding pass fills in as the answers come, so the survey reads as
 * being issued a ticket rather than filling in a form. Desktop only.
 */
// The survey's backdrop on wide screens: the coast the trip is heading for.
const PASS_PHOTO = cityById("amalfi")?.image ?? "";

function PassPreview({ tripName, form, step }: { tripName: string; form: MemberInput; step: number }) {
  const length = form.length === "either" ? "One or two weeks" : form.length === "1" ? "One week" : "Two weeks";
  const fields: { label: string; value: string; from: number }[] = [
    { label: "Traveler", value: form.name.trim() || "Your name", from: 0 },
    { label: "Length", value: length, from: 1 },
    { label: "Free", value: `${pretty(form.freeFrom)} – ${pretty(form.freeTo)}`, from: 2 },
    {
      label: "Can’t do",
      value: form.blackouts.length ? form.blackouts.map(pretty).join(", ") : "Nothing blocked",
      from: 3,
    },
    { label: "Spend", value: `${money(form.budgetMin)}–${money(form.budgetMax)}`, from: 4 },
    { label: "Bed", value: TIER_LABEL[form.lodging], from: 6 },
  ];
  return (
    <aside className="pass-preview" aria-hidden="true">
      <Image className="pass-photo" src={PASS_PHOTO} alt="" fill sizes="44vw" />
      <div className="pass">
        <div className="pass-head">
          <span>Andiamo</span>
          <strong>{tripName}</strong>
        </div>
        <dl>
          {fields.map((field) => (
            <div key={field.label} className={step >= field.from ? "set" : undefined}>
              <dt>{field.label}</dt>
              <dd key={step < field.from ? "blank" : field.label === "Traveler" ? "name" : field.value}>
                {step >= field.from ? field.value : ""}
              </dd>
            </div>
          ))}
        </dl>
        <div className="pass-stamps">
          {step >= 5 &&
            form.vibes.map((vibe, index) => (
              <span key={vibe} style={{ ["--r" as string]: `${(index % 2 ? 6 : -7) + index}deg` }}>
                {VIBE_LABEL[vibe]}
              </span>
            ))}
        </div>
        <div className="pass-foot">
          <span>{step >= STEPS - 1 ? "Ready to issue" : "Issued when you finish"}</span>
        </div>
      </div>
    </aside>
  );
}

function DateGrid({
  days,
  from,
  to,
  blackouts,
  onPick,
}: {
  days: string[];
  from: string;
  to: string;
  blackouts?: string[];
  onPick: (day: string) => void;
}) {
  const months = [
    { title: "May", days: days.filter((d) => d.startsWith("2027-05")) },
    { title: "June", days: days.filter((d) => d.startsWith("2027-06")) },
  ];
  return (
    <div className="pick-months">
      {months.map((month) => {
        const [y, m, d0] = month.days[0].split("-").map(Number);
        const pad = (new Date(Date.UTC(y, m - 1, d0)).getUTCDay() + 6) % 7;
        return (
          <div key={month.title}>
            <strong>{month.title}</strong>
            <div className="cal-head">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((n) => (
                <span key={n}>{n}</span>
              ))}
            </div>
            <div className="pick-grid">
              {Array.from({ length: pad }).map((_, i) => (
                <span key={i} />
              ))}
              {month.days.map((day) => {
                const inside = day >= from && day <= to;
                const blocked = blackouts?.includes(day);
                const edge = day === from || day === to;
                const disabled = blackouts ? !inside : false;
                return (
                  <button
                    key={day}
                    type="button"
                    disabled={disabled}
                    className={blocked ? "blocked" : edge ? "edge" : inside && !blackouts ? "inside" : ""}
                    onClick={() => onPick(day)}
                  >
                    {Number(day.slice(-2))}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
