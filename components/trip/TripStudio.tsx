"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ComparePanel } from "@/components/explore/ComparePanel";
import { RoutePanel } from "@/components/explore/RoutePanel";
import { GroupPanel } from "@/components/group/GroupPanel";
import { PlanPanel } from "@/components/plan/PlanPanel";
import { BookPanel } from "@/components/book/BookPanel";
import { DiscoverPanel } from "@/components/explore/DiscoverPanel";
import { WalletPanel } from "@/components/money/WalletPanel";
import { Onboarding } from "@/components/trip/Onboarding";
import { InviteSheet } from "@/components/trip/InviteSheet";
import { WaitingOnAnswers } from "@/components/trip/WaitingOnAnswers";
import { TripBackdrop } from "@/components/trip/TripBackdrop";
import { TripTicket } from "@/components/trip/TripTicket";
import { Avatar } from "@/components/ui/Avatar";
import { addDays, budgetOverlap, buildPlan, fitAgainst, initialStops, midpoint, moneyEur, overlapInfo, pretty } from "@/lib/logic";
import { createTrip as startTrip, errorMessage, tripApi } from "@/lib/api";
import type { Bundle, DepositItem, HeartType, Member, MemberInput } from "@/lib/types";

const TABS = [
  ["group", "Group"],
  ["explore", "Explore"],
  ["plan", "Plan"],
  ["book", "Book"],
  ["money", "Money"],
] as const;

type Tab = (typeof TABS)[number][0];
type ExplorePart = "compare" | "routes" | "discover";

function openTab(initial?: string): { tab: Tab; explore: ExplorePart } {
  if (initial === "money" || initial === "wallet") return { tab: "money", explore: "compare" };
  if (initial === "compare") return { tab: "explore", explore: "compare" };
  if (initial === "route" || initial === "routes") return { tab: "explore", explore: "routes" };
  if (initial === "discover") return { tab: "explore", explore: "discover" };
  if (initial === "survey") return { tab: "group", explore: "compare" };
  if (initial === "plan" || initial === "book" || initial === "explore" || initial === "group") {
    return { tab: initial, explore: "compare" };
  }
  return { tab: "group", explore: "compare" };
}

export function TripStudio({
  bundle: initial,
  initialTab,
  initialView,
  feePercent = 0,
  paymentsLive = false,
  payReturn,
}: {
  bundle: Bundle;
  initialTab?: string;
  initialView?: string;
  feePercent?: number;
  paymentsLive?: boolean;
  payReturn?: { demo?: boolean; pool?: string; member?: string };
}) {
  const router = useRouter();
  const opened = openTab(initialTab);
  const [bundle, setBundle] = useState(initial);
  const [tab, setTab] = useState<Tab>(opened.tab);
  // Which way the last tab change went, so the new panel slides in from that side.
  const order = TABS.map(([id]) => id as Tab);
  const lastTab = useRef<Tab>(opened.tab);
  const direction = order.indexOf(tab) >= order.indexOf(lastTab.current) ? "next" : "prev";
  useEffect(() => {
    lastTab.current = tab;
  }, [tab]);
  const [explore, setExplore] = useState<ExplorePart>(opened.explore);
  const [me, setMe] = useState<Member | null>(null);
  const [ready, setReady] = useState(false);
  const [showOnboard, setShowOnboard] = useState(true);
  const [heartTip, setHeartTip] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [tripName, setTripName] = useState("June 2027");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [toast, setToast] = useState<{ text: string; id: number } | null>(null);
  const toastTimer = useRef<number>();
  const [stage, setStage] = useState<{ title: string; kind: string } | null>(null);
  const code = bundle.trip.code;
  const api = tripApi(code);
  const tabsRef = useRef<HTMLElement>(null);
  // The section bar sticks to the top once the ticket scrolls away, and takes the trip's name with it.
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  const [mark, setMark] = useState({ x: 0, w: 0 });
  // The underline follows the open tab, and re-measures when the window or the fonts change size.
  useEffect(() => {
    const bar = tabsRef.current;
    if (!bar) return;
    const measure = () => {
      const active = bar.querySelector<HTMLButtonElement>(".tab.on");
      if (active) setMark({ x: active.offsetLeft, w: active.offsetWidth });
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(bar);
    document.fonts?.ready.then(measure);
    return () => watch.disconnect();
  }, [tab, ready]);

  useEffect(() => {
    const mark = sentinelRef.current;
    if (!mark || typeof IntersectionObserver === "undefined") return;
    const watch = new IntersectionObserver(([entry]) => setStuck(!entry.isIntersecting && entry.boundingClientRect.top < 0));
    watch.observe(mark);
    return () => watch.disconnect();
  }, [ready]);

  useEffect(() => {
    setHeartTip(localStorage.getItem("andiamo:heart-tip") !== "1");
  }, []);

  useEffect(() => {
    if (!payReturn?.demo || !payReturn.pool || !payReturn.member) return;
    let cancel = false;
    (async () => {
      const next = await tripApi(code)
        .markPaid(payReturn.pool!, payReturn.member!, "stripe")
        .catch(() => null);
      if (cancel || !next) return;
      setBundle(next);
      setTab("money");
      flash("Payment recorded", 1600);
    })();
    return () => {
      cancel = true;
    };
  }, [code, payReturn?.demo, payReturn?.member, payReturn?.pool]);

  useEffect(() => {
    const id = localStorage.getItem(`andiamo:${code}`);
    const done = localStorage.getItem(`andiamo:${code}:onboarded`);
    setMe(bundle.members.find((m) => m.id === id) || null);
    setShowOnboard(!id && done !== "1");
    setReady(true);
  }, [bundle, code]);

  async function refresh() {
    const next = await api.load().catch(() => null);
    if (next) setBundle(next);
  }

  /** One message at a time; a new one replaces the old and restarts its clock. */
  function flash(text: string, ms = 1800) {
    window.clearTimeout(toastTimer.current);
    setToast({ text, id: Date.now() });
    toastTimer.current = window.setTimeout(() => setToast(null), ms);
  }

  // Other people edit the same trip. Pick up their changes when this tab comes back into view,
  // and every half minute while it stays open, so nobody plans against a stale copy.
  useEffect(() => {
    let stopped = false;
    const pull = async () => {
      if (document.visibilityState !== "visible") return;
      const next = await tripApi(code)
        .load()
        .catch(() => null);
      if (!stopped && next) setBundle(next);
    };
    const timer = window.setInterval(pull, 30_000);
    document.addEventListener("visibilitychange", pull);
    window.addEventListener("focus", pull);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", pull);
      window.removeEventListener("focus", pull);
    };
  }, [code]);

  // Keep the open section in the address, so a reload or a shared link lands in the same place.
  useEffect(() => {
    const url = new URL(window.location.href);
    const value = tab === "explore" ? (explore === "routes" ? "routes" : explore) : tab;
    if (url.searchParams.get("tab") === value) return;
    url.searchParams.set("tab", value);
    url.searchParams.delete("view");
    window.history.replaceState(window.history.state, "", url);
  }, [tab, explore]);

  async function onSave(input: MemberInput, opts?: { stay?: boolean }) {
    setSaving(true);
    setError(null);
    let json: Member;
    try {
      json = await api.saveMember({ ...input, id: me?.id });
    } catch (err) {
      setError(errorMessage(err, "Could not save."));
      return false;
    } finally {
      setSaving(false);
    }
    localStorage.setItem(`andiamo:${code}`, json.id);
    localStorage.setItem(`andiamo:${code}:onboarded`, "1");
    setMe(json);
    setShowOnboard(false);
    flash("Survey saved", 1600);
    await refresh();
    if (!opts?.stay) setTab("group");
    return true;
  }

  async function onHeart(targetType: HeartType, targetId: string) {
    if (!me) {
      setShowOnboard(true);
      setError("Tell the group your name first. Then you can heart places.");
      return;
    }
    setError(null);
    const prev = bundle;
    const existing = bundle.hearts.find(
      (heart) => heart.memberId === me.id && heart.targetType === targetType && heart.targetId === targetId,
    );
    const hearts = existing
      ? bundle.hearts.filter((heart) => heart.id !== existing.id)
      : [...bundle.hearts, { id: `opt-${Date.now()}`, tripId: bundle.trip.id, memberId: me.id, targetType, targetId }];
    setBundle({ ...bundle, hearts });
    flash(existing ? "Heart removed" : "Saved for the group", 1600);
    try {
      setBundle(await api.heart(me.id, targetType, targetId));
    } catch (err) {
      setBundle(prev);
      setError(errorMessage(err, "Could not save that heart."));
    }
  }

  async function createTrip(e: React.FormEvent) {
    e.preventDefault();
    const trip = await startTrip(tripName).catch(() => null);
    if (trip) router.push(`/t/${trip.code}`);
  }

  async function onCheck(memberId: string, item: DepositItem) {
    const prev = bundle;
    const existing = bundle.checks.find((check) => check.memberId === memberId && check.item === item);
    const checks = existing
      ? bundle.checks.filter((check) => check.id !== existing.id)
      : [...bundle.checks, { id: `opt-${Date.now()}`, tripId: bundle.trip.id, memberId, item }];
    setBundle({ ...bundle, checks });
    flash("Checklist updated", 1600);
    try {
      setBundle(await api.toggleDeposit(memberId, item));
    } catch (err) {
      setBundle(prev);
      setError(errorMessage(err, "Could not update that deposit."));
    }
  }

  function claim(id: string) {
    localStorage.setItem(`andiamo:${code}`, id);
    localStorage.setItem(`andiamo:${code}:onboarded`, "1");
    setMe(bundle.members.find((member) => member.id === id) || null);
    setShowOnboard(false);
  }

  const overlap = overlapInfo(bundle.members);
  const budget = budgetOverlap(bundle.members);
  const plan = buildPlan(bundle.members, bundle.hearts, bundle.trip.route);
  const planStops = initialStops(plan);
  const planNights = planStops.reduce((sum, stop) => sum + stop.nights, 0);
  // The header shows the trip itself (first night to the flight home), the same dates as the
  // itinerary. Before there is a plan, it falls back to the window everyone is free.
  const dateLabel =
    planNights > 0 && overlap.best.length
      ? `${pretty(plan.start)} – ${pretty(addDays(plan.start, planNights))}`
      : overlap.best.length
        ? `${pretty(overlap.best[0])} – ${pretty(overlap.best[overlap.best.length - 1])}`
        : "Early June 2027";
  const estimate = plan.cost ? moneyEur(midpoint(plan.cost.total)) : "After the survey";
  const fit = plan.cost && budget?.ok ? fitAgainst(midpoint(plan.cost.total), budget.ceiling) : null;

  return (
    <main className="shell">
      {/* The full ticket sits on the group's home. Other sections keep only the name and the route, so their work starts higher up. */}
      <div className={tab === "group" ? "trip-hero" : "trip-hero compact"}>
        <TripBackdrop stops={planStops} tripName={bundle.trip.name} />
        <TripTicket
          tripName={bundle.trip.name}
          stops={planStops}
          dates={dateLabel}
          travelers={bundle.members.length}
          estimate={estimate}
          fit={fit}
          budgetKnown={Boolean(plan.cost && budget?.ok)}
          onHome={() => setTab("group")}
          onInvite={() => setInviteOpen(true)}
          switcher={
            <details className="switcher">
              <summary aria-label="New trip">
                <svg className="switcher-plus" viewBox="0 0 14 14" aria-hidden="true">
                  <path d="M7 1.5v11M1.5 7h11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
                <span className="switcher-text">New trip</span>
              </summary>
              <form onSubmit={createTrip}>
                <input
                  aria-label="New trip name"
                  placeholder="Name it, e.g. Lisbon in May"
                  value={tripName}
                  onChange={(e) => setTripName(e.target.value)}
                />
                <button className="btn primary" type="submit">
                  Start it
                </button>
              </form>
            </details>
          }
        />
      </div>

      <div className="tabs-sentinel" ref={sentinelRef} aria-hidden="true" />
      <div className={stuck ? "tabs-bar stuck" : "tabs-bar"}>
        <span className="tabs-trip" aria-hidden={!stuck}>
          {bundle.trip.name}
        </span>
        <nav className="tabs" aria-label="Sections" ref={tabsRef}>
          <span className="tab-mark" style={{ width: mark.w, transform: `translateX(${mark.x}px)` }} />
          {TABS.map(([id, label]) => (
            <button
              key={id}
              className={tab === id ? "tab on" : "tab"}
              aria-current={tab === id ? "page" : undefined}
              onClick={() => setTab(id)}
              type="button"
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="tabs-side">
          <span className="tabs-faces">
            {bundle.members.slice(0, 5).map((m) => (
              <Avatar key={m.id} name={m.name} />
            ))}
          </span>
          <button type="button" className="btn" onClick={() => setInviteOpen(true)}>
            Invite
          </button>
        </div>
      </div>
      {heartTip && !showOnboard && ((tab === "group" && me) || (tab === "explore" && explore === "routes")) && (
        <div className="callout heart-tip">
          <p>
            <strong>A heart is a vote.</strong> Tap it on a city or a thing to do, and the group can see you want it. It does not book
            anything.
          </p>
          <button
            type="button"
            className="textbtn"
            onClick={() => {
              localStorage.setItem("andiamo:heart-tip", "1");
              setHeartTip(false);
            }}
          >
            Got it
          </button>
        </div>
      )}
      {error && !showOnboard && (
        <div className="err-banner" role="alert">
          <p>{error}</p>
          <button type="button" className="textbtn" onClick={() => setError(null)}>
            Dismiss
          </button>
        </div>
      )}

      <div className="panel-in" data-dir={direction} key={tab}>
        {tab === "group" && (
          <GroupPanel
            bundle={bundle}
            onHeart={onHeart}
            onCheck={onCheck}
            me={me}
            onChange={setBundle}
            onSeeFits={() => {
              setExplore("compare");
              setTab("explore");
            }}
            onOpenTab={(next) => {
              setTab(next);
              window.scrollTo({ top: 0 });
            }}
            onClaim={claim}
            onSave={onSave}
            saving={saving}
            initialView={initialTab === "survey" ? "survey" : initialView}
            onSchedule={(title, kind) => {
              setStage({ title, kind });
              setTab("plan");
              flash(`${title} goes on the first morning. Drag it if that is the wrong slot.`, 2200);
            }}
          />
        )}
        {tab === "explore" && (
          <div className="stack">
            <div className="chips views" aria-label="Explore">
              {(
                [
                  ["compare", "Compare"],
                  ["routes", "Routes"],
                  ["discover", "Discover"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={explore === id}
                  className={explore === id ? "chip on" : "chip"}
                  onClick={() => setExplore(id)}
                >
                  {label}
                </button>
              ))}
            </div>
            {explore === "compare" && <ComparePanel bundle={bundle} me={me} onHeart={onHeart} />}
            {explore === "routes" && <RoutePanel bundle={bundle} me={me} onHeart={onHeart} />}
            {explore === "discover" && (
              <DiscoverPanel
                bundle={bundle}
                onHeart={onHeart}
                onSchedule={(title, kind) => {
                  setStage({ title, kind });
                  setTab("plan");
                  flash(`${title} goes on the first morning.`, 2200);
                }}
              />
            )}
          </div>
        )}
        {(tab === "plan" || tab === "money") && bundle.members.length === 0 && (
          <WaitingOnAnswers
            tab={tab}
            onSurvey={() => {
              setTab("group");
              window.scrollTo({ top: 0 });
            }}
            onInvite={() => setInviteOpen(true)}
          />
        )}
        {tab === "plan" && bundle.members.length > 0 && (
          <PlanPanel bundle={bundle} stage={stage} onStaged={() => setStage(null)} onChange={setBundle} />
        )}
        {tab === "money" && bundle.members.length > 0 && (
          <WalletPanel bundle={bundle} me={me} feePercent={feePercent} paymentsLive={paymentsLive} onChange={setBundle} onClaim={claim} />
        )}
        {tab === "book" && (
          <BookPanel
            bundle={bundle}
            me={me}
            onAdded={setBundle}
            onClaim={claim}
            onSchedule={(title, kind) => {
              setStage({ title, kind });
              setTab("plan");
              flash(`${title} goes on the first morning.`, 2200);
            }}
          />
        )}
      </div>
      <footer className="app-foot">
        <p>
          Affiliate links help fund Andiamo. Airbnb searches are not commissioned. Pooled payments collect to the organizer’s Stripe
          account. The organizer books and pays hosts.
        </p>
      </footer>
      <div className="toast-slot" role="status" aria-live="polite">
        {toast && (
          <div className="toast" key={toast.id}>
            {toast.text}
          </div>
        )}
      </div>
      {inviteOpen && (
        <InviteSheet
          url={`${window.location.origin}/t/${code}`}
          tripName={bundle.trip.name}
          dates={overlap.best.length ? dateLabel : null}
          onClose={() => setInviteOpen(false)}
        />
      )}

      <nav
        className="dock"
        aria-label="Sections"
        style={{
          ["--n" as string]: TABS.length,
          ["--at" as string]: Math.max(
            0,
            TABS.findIndex(([id]) => id === tab),
          ),
        }}
      >
        <span className="dock-pill" aria-hidden="true" />
        {TABS.map(([id, label]) => (
          <button
            key={id}
            className={tab === id ? "on" : ""}
            aria-current={tab === id ? "page" : undefined}
            type="button"
            onClick={() => {
              setTab(id);
              window.scrollTo({ top: 0 });
            }}
          >
            <DockIcon id={id} />
            {label}
          </button>
        ))}
      </nav>

      {ready && showOnboard && (
        <Onboarding
          tripName={bundle.trip.name}
          saving={saving}
          error={error}
          onLater={() => {
            localStorage.setItem(`andiamo:${code}:onboarded`, "1");
            setShowOnboard(false);
          }}
          onDone={(input) => onSave(input)}
        />
      )}
    </main>
  );
}

function DockIcon({ id }: { id: Tab }) {
  const props = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, "aria-hidden": true };
  if (id === "group") {
    return (
      <svg {...props}>
        <circle cx="9" cy="8" r="3" />
        <path d="M3.5 19c.6-3 2.7-4.5 5.5-4.5S14 16 14.5 19" />
        <circle cx="17" cy="9" r="2.2" />
        <path d="M16.2 14.6c2.2.3 3.8 1.6 4.3 4.4" />
      </svg>
    );
  }
  if (id === "explore") {
    return (
      <svg {...props}>
        <circle cx="11" cy="11" r="6" />
        <path d="M20 20l-3.5-3.5" />
      </svg>
    );
  }
  if (id === "money") {
    return (
      <svg {...props}>
        <rect x="3" y="6" width="18" height="13" rx="2" />
        <path d="M3 10h18M16 15h2" />
      </svg>
    );
  }
  if (id === "book") {
    return (
      <svg {...props}>
        <path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4" />
      </svg>
    );
  }
  return (
    <svg {...props}>
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path d="M8 3.5V7M16 3.5V7M4 10h16" />
    </svg>
  );
}
