"use client";

import { useEffect, useState } from "react";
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
  quote,
  vibeCounts,
} from "@/lib/logic";
import type { Bundle, DepositItem, HeartType, Member, MemberInput } from "@/lib/types";
import { ActivityFeed } from "@/components/group/ActivityFeed";
import { ArrivalsPanel } from "@/components/group/ArrivalsPanel";
import { PackPanel } from "@/components/group/PackPanel";
import { PollsPanel } from "@/components/group/PollsPanel";
import { SurveyPanel } from "@/components/group/SurveyPanel";
import { UpNext } from "@/components/group/UpNext";
import { Avatar } from "@/components/ui/Avatar";
import { CostLead } from "@/components/ui/CostLead";
import { HeartButton } from "@/components/ui/HeartButton";
import { BudgetChart } from "@/components/ui/BudgetChart";

/** "Maya", "Maya and Jordan", "Maya, Jordan and Priya". */
function listNames(names: string[]) {
  if (names.length < 2) return names[0] || "";
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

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
  onOpenTab,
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
  onOpenTab?: (tab: "book" | "money") => void;
  onClaim?: (id: string) => void;
  onSave?: (input: MemberInput, opts?: { stay?: boolean }) => Promise<boolean>;
  saving?: boolean;
  initialView?: string;
}) {
  const { members, hearts } = bundle;
  const overlap = overlapInfo(members);
  const budget = budgetOverlap(members);
  const vibes = vibeCounts(members);
  const plan = buildPlan(members, hearts, bundle.trip.route);
  const may = eachDate("2027-05-22", "2027-05-31");
  const june = eachDate("2027-06-01", "2027-06-30");
  const lane = initialView === "polls" || initialView === "packing" || initialView === "arrivals" ? initialView : "overview";
  const [section, setSection] = useState<"overview" | "polls" | "arrivals" | "packing">(lane);
  const [redo, setRedo] = useState(initialView === "survey");
  useEffect(() => {
    if (initialView === "polls" || initialView === "packing" || initialView === "arrivals" || initialView === "overview")
      setSection(initialView);
  }, [initialView]);

  return (
    <div className="stack">
      {members.length === 0 ? (
        <div className="card">
          <h2>Nobody has answered yet</h2>
          <p>Add your name and take the survey. The date overlap, the budget, and the plan all come from those answers.</p>
          {onSave && <SurveyPanel me={me} saving={saving} onSave={(input) => onSave(input, { stay: true })} />}
        </div>
      ) : (
        <>
          <div className="chips views" aria-label="Group sections">
            {(["overview", "polls", "arrivals", "packing"] as const).map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={section === id}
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
              {!me && onClaim && (
                <section className="card join-card">
                  <h2>Which one is you?</h2>
                  <p>
                    Tap your name to see the trip as you. New to the group? Answer five quick questions, about two minutes. Your answers
                    move the dates, the route and the budget.
                  </p>
                  <div className="join-names">
                    {members.map((m) => (
                      <button key={m.id} type="button" className="join-name" onClick={() => onClaim(m.id)}>
                        <Avatar name={m.name} />
                        {m.name.split(" ")[0]}
                      </button>
                    ))}
                    {onSave && (
                      <button type="button" className="join-name new" onClick={() => setRedo(true)}>
                        I’m not listed
                      </button>
                    )}
                  </div>
                  {redo && onSave && <SurveyPanel me={null} saving={saving} onSave={(input) => onSave(input, { stay: true })} />}
                </section>
              )}
              <section className="card next-decision">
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
                <div className="answered-row">
                  <span className="avatars" aria-hidden>
                    {members.map((m) => (
                      <Avatar key={m.id} name={m.name} />
                    ))}
                  </span>
                  <p>
                    {listNames(members.map((m) => m.name.split(" ")[0]))} answered. The survey stays open until{" "}
                    {pretty(addDays(plan.start, -42))}.
                  </p>
                </div>
                {me && onSave && (
                  <button className="textbtn" type="button" onClick={() => setRedo((open) => !open)}>
                    {redo ? "Hide the survey" : "Change my answers"}
                  </button>
                )}
                {me && redo && onSave && <SurveyPanel me={me} saving={saving} onSave={(input) => onSave(input, { stay: true })} />}
              </section>

              <UpNext
                bundle={bundle}
                me={me}
                onOpen={(target) => {
                  if (target.tab === "group") {
                    setSection(target.view || "overview");
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  } else onOpenTab?.(target.tab);
                }}
              />

              <ActivityFeed bundle={bundle} me={me} />

              <section className="stats rise repeat-cards">
                <div className="stat">
                  <span>Everyone is free</span>
                  <b>{overlap.best.length ? `${pretty(overlap.best[0])}–${pretty(overlap.best[overlap.best.length - 1])}` : "None yet"}</b>
                </div>
                <div className="stat">
                  <span>Group limit, per person</span>
                  <b>{budget?.ok ? `Up to ${money(budget.ceiling)}` : "No overlap"}</b>
                </div>
                <div className="stat">
                  <span>The plan</span>
                  <b>
                    {pretty(plan.start)}–{pretty(plan.end)}
                  </b>
                </div>
                <div className="stat">
                  <span>Leaning toward</span>
                  <b>{destById(plan.winnerId)?.name || "Not settled"}</b>
                </div>
              </section>

              <div className="grid-2">
                <section className="card">
                  <h2>Who can travel</h2>
                  <p className="muted">Darker days mean more people are free. Outlined days work for everyone, in a row.</p>
                  {may.some((day) => (overlap.counts[day] || 0) > 0) && (
                    <Month title="May" days={may} counts={overlap.counts} total={members.length} best={overlap.best} />
                  )}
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
                        <Avatar name={m.name} />
                        <div>
                          <strong>{m.name}</strong>
                          <div className="muted">
                            {TIER_LABEL[m.lodging]},{" "}
                            {m.length === "either" ? "one or two weeks" : m.length === "2" ? "two weeks" : "one week"}
                          </div>
                        </div>
                        <div className="member-range">
                          {money(m.budgetMin)}–{money(m.budgetMax)}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              {members.length > 1 && budget && (
                <section className="card budget-card">
                  <h2>Where the budgets meet</h2>
                  <p className="muted">{budgetSentence(members, budget)}</p>
                  <BudgetChart members={members} tone="light" />
                </section>
              )}

              <section className="card">
                <h2>Where the group disagrees</h2>
                <ul className="argue-list">
                  {plan.conflicts.slice(0, 3).map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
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
                  <p className="muted">Same trip, per person. Mid-range is the researched total. Other beds scale lodging and food only.</p>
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
                    .join(", ")}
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
              className={["day", best.includes(day) ? "best" : "", total && count / total >= 0.5 ? "deep" : ""].join(" ").trim()}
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

function budgetSentence(members: Member[], budget: { floor: number; ceiling: number; ok: boolean }) {
  const tightest = members.reduce((a, b) => (b.budgetMax < a.budgetMax ? b : a));
  const pickiest = members.reduce((a, b) => (b.budgetMin > a.budgetMin ? b : a));
  const first = (m: Member) => m.name.split(" ")[0];
  if (budget.ok) {
    return `Plan around ${money(budget.floor)} to ${money(budget.ceiling)} per person. ${first(tightest)}’s ${money(budget.ceiling)} is the ceiling everything else is checked against.`;
  }
  return `The ranges don’t meet yet. ${first(tightest)} tops out at ${money(budget.ceiling)} and ${first(pickiest)} starts at ${money(budget.floor)}, so one of them has to move before the plan can fit everyone.`;
}
