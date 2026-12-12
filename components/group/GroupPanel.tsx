"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { DEST_SHOTS } from "@/lib/places";
import { TIER_LABEL, VIBE_LABEL, destById, heartLabel, LODGING_TIERS, VIBE_IDS } from "@/lib/catalog";
import {
  addDays,
  budgetOverlap,
  buildPlan,
  eachDate,
  fitAgainst,
  heartNames,
  midpoint,
  money,
  moneyEur,
  moneyRange,
  overlapInfo,
  pretty,
  PRICE_NOTE,
  quote,
  vibeCounts,
} from "@/lib/logic";
import type { Bundle, DepositItem, HeartType, Member, MemberInput } from "@/lib/types";
import { ActivityFeed } from "@/components/group/ActivityFeed";
import { ArrivalsPanel } from "@/components/group/ArrivalsPanel";
import { PackPanel } from "@/components/group/PackPanel";
import { PollsPanel } from "@/components/group/PollsPanel";
import { SurveyPanel } from "@/components/group/SurveyPanel";
import { Avatar } from "@/components/ui/Avatar";
import { CostLead } from "@/components/ui/CostLead";
import { HeartButton } from "@/components/ui/HeartButton";
import { WhoPicker } from "@/components/ui/WhoPicker";

const SECTION_LABEL = { overview: "Overview", polls: "Polls", arrivals: "Arrivals", packing: "Packing" } as const;

const DEPOSITS: { id: DepositItem; label: string }[] = [
  { id: "flights", label: "Flights" },
  { id: "first-night", label: "First night" },
  { id: "ferries", label: "Ferries" },
];

export function GroupPanel({
  bundle,
  me,
  onHeart,
  onCheck,
  onChange,
  onSchedule,
  onSeeFits,
  onClaim,
  onSave,
  saving = false,
  initialView,
}: {
  bundle: Bundle;
  me: Member | null;
  onHeart: (type: HeartType, id: string) => void;
  onCheck: (memberId: string, item: DepositItem) => void;
  onChange: (bundle: Bundle) => void;
  onSchedule: (title: string, kind: string) => void;
  onSeeFits?: () => void;
  onClaim?: (id: string) => void;
  onSave?: (input: MemberInput, opts?: { stay?: boolean }) => Promise<boolean>;
  saving?: boolean;
  initialView?: string;
}) {
  const { members, hearts } = bundle;
  const overlap = overlapInfo(members);
  const budget = budgetOverlap(members);
  const vibes = vibeCounts(members);
  const plan = buildPlan(members, hearts);
  const may = eachDate("2027-05-22", "2027-05-31");
  const june = eachDate("2027-06-01", "2027-06-30");
  const lane = initialView === "polls" || initialView === "packing" || initialView === "arrivals" ? initialView : "overview";
  const [section, setSection] = useState<"overview" | "polls" | "arrivals" | "packing">(lane);
  const [redo, setRedo] = useState(initialView === "survey");
  const depart = overlap.best[0] || plan.start;
  const [daysOut, setDaysOut] = useState<number | null>(null);
  useEffect(() => {
    const ms = Date.parse(`${depart}T00:00:00Z`) - Date.now();
    setDaysOut(Math.max(0, Math.ceil(ms / 86400000)));
  }, [depart]);
  useEffect(() => {
    if (initialView === "polls" || initialView === "packing" || initialView === "arrivals" || initialView === "overview")
      setSection(initialView);
  }, [initialView]);

  return (
    <div className="stack">
      {(members.length === 0 || section === "overview") && (
        <section className="mast">
          <Image
            src={DEST_SHOTS["italy-greece"].src}
            alt={DEST_SHOTS["italy-greece"].alt}
            fill
            priority
            sizes="(max-width: 860px) 100vw, 1120px"
          />
          <div className="mast-copy">
            <p className="kicker">{bundle.trip.demo ? "Five friends, one budget" : bundle.trip.name}</p>
            <h2>
              {overlap.best.length
                ? `${pretty(overlap.best[0])} to ${pretty(overlap.best[overlap.best.length - 1])}.`
                : "Dates still don’t overlap."}
            </h2>
            <p className="lede">
              {plan.cost
                ? `${destById(plan.winnerId)?.name || "The trip"} is about ${moneyEur(midpoint(plan.cost.total))} per person.`
                : "The plan starts once someone answers."}{" "}
              {budget?.ok ? `The group limit is ${money(budget.ceiling)} per person.` : "The budgets don’t overlap yet."}
            </p>
          </div>
          <span className="credit corner">
            <button
              type="button"
              className="credit-btn light"
              aria-label={`Photo credit: ${DEST_SHOTS["italy-greece"].credit}`}
              title={DEST_SHOTS["italy-greece"].credit}
            >
              i
            </button>
          </span>
        </section>
      )}
      {members.length === 0 ? (
        <div className="card">
          <h2>Nobody has answered yet</h2>
          <p>Add your name and take the survey. The date overlap, the budget, and the plan all come from those answers.</p>
        </div>
      ) : (
        <>
          <div className="chips" role="tablist" aria-label="Group sections">
            {(["overview", "polls", "arrivals", "packing"] as const).map((id) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={section === id}
                className={section === id ? "chip on" : "chip"}
                onClick={() => setSection(id)}
              >
                {SECTION_LABEL[id]}
              </button>
            ))}
          </div>
          {section === "polls" && <PollsPanel bundle={bundle} me={me} onChange={onChange} onSchedule={onSchedule} />}
          {section === "arrivals" && <ArrivalsPanel bundle={bundle} me={me} onChange={onChange} onClaim={onClaim} />}
          {section === "packing" && <PackPanel bundle={bundle} me={me} onChange={onChange} onClaim={onClaim} />}
          {section === "overview" && (
            <>
              <section className="card next-decision">
                <p className="kicker">Dashboard</p>
                <p className="count-big" aria-live="polite">
                  {daysOut === null ? "Counting the days" : `${daysOut} days out`}
                </p>
                <h2>
                  {plan.cost && budget?.ok
                    ? `${destById(plan.winnerId)?.name}: ${fitAgainst(midpoint(plan.cost.total), budget.ceiling)}`
                    : "Agree a budget everyone can live with"}
                </h2>
                {plan.cost && budget?.ok && midpoint(plan.cost.total) > budget.ceiling && onSeeFits && (
                  <button className="btn primary" type="button" onClick={onSeeFits}>
                    See versions that fit the group limit
                  </button>
                )}
                <p>
                  Answers in by {pretty(addDays(plan.start, -42))}. All {members.length} answered.
                </p>
                {onSave && (
                  <button className="textbtn" type="button" onClick={() => setRedo((open) => !open)}>
                    {redo ? "Hide the survey" : "Redo my answers"}
                  </button>
                )}
                {redo && onSave && <SurveyPanel me={me} saving={saving} onSave={(input) => onSave(input, { stay: true })} />}
                {!me && onClaim && <WhoPicker members={members} onClaim={onClaim} />}
                <ul className="answered">
                  {members.map((m) => (
                    <li key={m.id}>
                      <strong>{m.name.split(" ")[0]}</strong>
                      <span>Answered</span>
                    </li>
                  ))}
                </ul>
              </section>

              <ActivityFeed bundle={bundle} me={me} />

              <section className="stats rise repeat-cards">
                <div className="stat">
                  <span>Shared dates</span>
                  <b>{overlap.best.length ? `${pretty(overlap.best[0])}–${pretty(overlap.best[overlap.best.length - 1])}` : "None yet"}</b>
                </div>
                <div className="stat">
                  <span>Group limit, per person</span>
                  <b>{budget?.ok ? `Up to ${money(budget.ceiling)}` : "No overlap"}</b>
                </div>
                <div className="stat">
                  <span>Length the dates allow</span>
                  <b>{plan.weeks === 1 ? "1 week" : "2 weeks"}</b>
                </div>
                <div className="stat">
                  <span>Leaning toward</span>
                  <b>{destById(plan.winnerId)?.name || "—"}</b>
                </div>
              </section>

              <div className="grid-2">
                <section className="card">
                  <h2>Who can travel</h2>
                  <p className="muted">Darker days mean more people are free. Outlined days work for everyone, in a row.</p>
                  <Month title="May" days={may} counts={overlap.counts} total={members.length} best={overlap.best} />
                  <Month title="June" days={june} counts={overlap.counts} total={members.length} best={overlap.best} />
                </section>
                <section className="card">
                  <h2>What people want</h2>
                  <div className="bars">
                    {VIBE_IDS.map((v) => (
                      <div className="bar-row" key={v}>
                        <span>{VIBE_LABEL[v]}</span>
                        <div className="track">
                          <i style={{ width: `${members.length ? (vibes[v] / members.length) * 100 : 0}%` }} />
                        </div>
                        <span>{vibes[v]}</span>
                      </div>
                    ))}
                  </div>
                  <div className="members">
                    {members.map((m) => (
                      <div className="member" key={m.id}>
                        <div>
                          <strong>{m.name}</strong>
                          <div className="muted">
                            {TIER_LABEL[m.lodging]} ·{" "}
                            {m.length === "either" ? "1 or 2 weeks" : `${m.length} week${m.length === "2" ? "s" : ""}`}
                          </div>
                        </div>
                        <div>
                          {money(m.budgetMin)}–{money(m.budgetMax)}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              <section className="card">
                <h2>Where the group will argue</h2>
                <div className="stack">
                  {plan.conflicts.slice(0, 3).map((c) => (
                    <div key={c} className="callout warn">
                      {c}
                    </div>
                  ))}
                </div>
              </section>

              <section className="card">
                <h2>Where you already agree</h2>
                <div className="avatars">
                  {members.map((m) => (
                    <Avatar key={m.id} name={m.name} />
                  ))}
                </div>
                <p>
                  {overlap.best.length
                    ? `${overlap.best.length} days in a row work for everyone, ${pretty(overlap.best[0])} to ${pretty(overlap.best[overlap.best.length - 1])}.`
                    : "The calendars still don’t share a run of days."}
                </p>
                <div className="meter" aria-hidden>
                  <i style={{ width: `${Math.min(100, (overlap.best.length / 14) * 100)}%` }} />
                </div>
                <p className="muted">
                  {budget?.ok ? `The shared budget is ${money(budget.floor)}–${money(budget.ceiling)}.` : "Budgets don’t overlap yet."}
                </p>
              </section>

              {plan.winnerId && plan.cost && (
                <section className="card">
                  <h2>What each person is looking at</h2>
                  <p className="muted">
                    Same trip, per person. Mid-range is the researched total. Other beds scale lodging and food only. {PRICE_NOTE}
                  </p>
                  {plan.cost && <CostLead cost={plan.cost} ceiling={budget?.ok ? budget.ceiling : null} />}
                  <div className="tier-table">
                    {LODGING_TIERS.map((tier) => {
                      const cost = quote(plan.winnerId, plan.weeks, tier, "none");
                      const people = members.filter((m) => m.lodging === tier);
                      return (
                        <div key={tier} className={tier === plan.lodging ? "tier-row on" : "tier-row"}>
                          <strong>{TIER_LABEL[tier]}</strong>
                          <span>{moneyEur(midpoint(cost.total))} per person</span>
                          <em>{people.length ? people.map((m) => m.name.split(" ")[0]).join(", ") : "—"}</em>
                        </div>
                      );
                    })}
                  </div>
                  <h3>Deposits</h3>
                  <p className="muted">
                    Flights {moneyRange(plan.cost.flights)}. First night about{" "}
                    {moneyRange({
                      lo: Math.max(20, Math.round(plan.cost.lodging.lo / (plan.weeks === 1 ? 7 : 14))),
                      hi: Math.max(40, Math.round(plan.cost.lodging.hi / (plan.weeks === 1 ? 7 : 14))),
                    })}
                    .{" "}
                    {plan.winnerId === "italy-greece"
                      ? "Greek ferries about $40–$120."
                      : `Getting around ${moneyRange(plan.cost.transport)}.`}
                  </p>
                  <div className="checks" role="group" aria-label="Who has booked">
                    <div className="check-head">
                      <span>Who</span>
                      {DEPOSITS.map((item) => (
                        <span key={item.id}>{item.label}</span>
                      ))}
                    </div>
                    {members.map((member) => (
                      <div className="check-row" key={member.id}>
                        <strong>{member.name.split(" ")[0]}</strong>
                        {DEPOSITS.map((item) => {
                          const on = bundle.checks.some((check) => check.memberId === member.id && check.item === item.id);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              className={on ? "check on" : "check"}
                              aria-pressed={on}
                              aria-label={`${member.name.split(" ")[0]} ${on ? "booked" : "has not booked"} ${item.label}`}
                              onClick={() => onCheck(member.id, item.id)}
                            >
                              {on ? "Booked" : "Open"}
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <section className="card">
                <h2>Hearts</h2>
                {hearts.length === 0 && (
                  <div className="empty">
                    <strong>Nothing saved yet.</strong>
                    <p>
                      A heart tells the group you want a place. It is a vote, not a booking. Heart Naxos if the cheaper island is the one
                      you want.
                    </p>
                  </div>
                )}
                <div className="tallies">
                  {Array.from(new Set(hearts.map((h) => `${h.targetType}:${h.targetId}`))).map((key) => {
                    const cut = key.indexOf(":");
                    const type = key.slice(0, cut);
                    const id = key.slice(cut + 1);
                    const names = heartNames(hearts, members, type, id);
                    const mine = !!me && hearts.some((h) => h.memberId === me.id && h.targetType === type && h.targetId === id);
                    return (
                      <div className="tally" key={key}>
                        <span className="avatars">
                          {names.map((n) => (
                            <Avatar key={n} name={n} />
                          ))}
                        </span>
                        <strong>{heartLabel(type, id)}</strong>
                        <HeartButton on={mine} count={names.length} names={[]} onClick={() => onHeart(type as HeartType, id)} />
                      </div>
                    );
                  })}
                </div>
                <p className="muted">
                  {hearts
                    .map((h) => heartLabel(h.targetType, h.targetId))
                    .filter((v, i, a) => a.indexOf(v) === i)
                    .slice(0, 8)
                    .join(" · ")}
                </p>
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
}

function Month({
  title,
  days,
  counts,
  total,
  best,
}: {
  title: string;
  days: string[];
  counts: Record<string, number>;
  total: number;
  best: string[];
}) {
  const [y, m, d] = days[0].split("-").map(Number);
  const pad = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
  return (
    <div>
      <strong>{title}</strong>
      <div className="cal-head">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((n) => (
          <span key={n}>{n}</span>
        ))}
      </div>
      <div className="week">
        {Array.from({ length: pad }).map((_, i) => (
          <span key={i} />
        ))}
        {days.map((day) => {
          const count = counts[day] || 0;
          return (
            <div
              key={day}
              className={best.includes(day) ? "day best" : "day"}
              style={{ ["--p" as string]: total ? count / total : 0 }}
              title={`${pretty(day)}: ${count} free`}
            >
              {Number(day.slice(-2))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
