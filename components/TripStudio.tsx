"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ComparePanel, GroupPanel, PlanPanel, RoutePanel, SurveyPanel } from "./panels";
import { BookPanel } from "./BookPanel";
import { DiscoverPanel } from "./DiscoverPanel";
import { WalletPanel } from "./WalletPanel";
import { Onboarding } from "./Onboarding";
import { InviteSheet } from "./InviteSheet";
import { budgetOverlap, buildPlan, fitAgainst, midpoint, moneyEur, overlapInfo, pretty } from "@/lib/logic";
import type { Bundle, DepositItem, HeartType, Member, MemberInput } from "@/lib/types";

const TABS = [
  ["group", "Group"],
  ["survey", "Survey"],
  ["compare", "Compare"],
  ["route", "Routes"],
  ["plan", "Plan"],
  ["wallet", "Wallet"],
  ["book", "Book"],
  ["discover", "Discover"],
] as const;

type Tab = (typeof TABS)[number][0];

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
  const [bundle, setBundle] = useState(initial);
  const [tab, setTab] = useState<Tab>(TABS.some((t) => t[0] === initialTab) ? (initialTab as Tab) : "group");
  const [me, setMe] = useState<Member | null>(null);
  const [ready, setReady] = useState(false);
  const [showOnboard, setShowOnboard] = useState(true);
  const [heartTip, setHeartTip] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [tripName, setTripName] = useState("June 2027");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [stage, setStage] = useState<{ title: string; kind: string } | null>(null);
  const code = bundle.trip.code;
  const tabsRef = useRef<HTMLElement>(null);
  const [mark, setMark] = useState({ x: 0, w: 0 });
  const depart = overlapInfo(bundle.members).best[0] || "2027-06-05";
  const [daysOut, setDaysOut] = useState<number | null>(null);

  useEffect(() => {
    const ms = Date.parse(`${depart}T00:00:00Z`) - Date.now();
    setDaysOut(Math.max(0, Math.ceil(ms / 86400000)));
  }, [depart]);

  useEffect(() => {
    const bar = tabsRef.current;
    const active = bar?.querySelector<HTMLButtonElement>(".tab.on");
    if (!bar || !active) return;
    setMark({ x: active.offsetLeft, w: active.offsetWidth });
  }, [tab, ready]);

  useEffect(() => {
    setHeartTip(localStorage.getItem("andiamo:heart-tip") !== "1");
  }, []);

  useEffect(() => {
    if (!payReturn?.demo || !payReturn.pool || !payReturn.member) return;
    let cancel = false;
    (async () => {
      const res = await fetch(`/api/trips/${code}/wallet`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "paid", poolId: payReturn.pool, memberId: payReturn.member, method: "stripe" }),
      });
      if (cancel || !res.ok) return;
      setBundle(await res.json());
      setTab("wallet");
      setToast("Payment recorded");
      window.setTimeout(() => setToast(null), 1600);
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
    const res = await fetch(`/api/trips/${code}`, { cache: "no-store" });
    if (res.ok) setBundle(await res.json());
  }

  async function onSave(input: MemberInput, opts?: { stay?: boolean }) {
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/trips/${code}/members`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...input, id: me?.id }),
    });
    const json = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(json.error || "Could not save.");
      return false;
    }
    localStorage.setItem(`andiamo:${code}`, json.id);
    localStorage.setItem(`andiamo:${code}:onboarded`, "1");
    setMe(json);
    setShowOnboard(false);
    setToast("Survey saved");
    window.setTimeout(() => setToast(null), 1600);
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
    const existing = bundle.hearts.find((heart) => heart.memberId === me.id && heart.targetType === targetType && heart.targetId === targetId);
    const hearts = existing
      ? bundle.hearts.filter((heart) => heart.id !== existing.id)
      : [...bundle.hearts, { id: `opt-${Date.now()}`, tripId: bundle.trip.id, memberId: me.id, targetType, targetId }];
    setBundle({ ...bundle, hearts });
    setToast(existing ? "Heart removed" : "Saved for the group");
    window.setTimeout(() => setToast(null), 1600);
    const res = await fetch(`/api/trips/${code}/hearts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ memberId: me.id, targetType, targetId }),
    });
    const json = await res.json();
    if (!res.ok) {
      setBundle(prev);
      setError(json.error || "Could not save that heart.");
      return;
    }
    setBundle(json);
  }

  async function createTrip(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/trips", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: tripName }),
    });
    const trip = await res.json();
    if (res.ok) router.push(`/t/${trip.code}`);
  }

  async function onCheck(memberId: string, item: DepositItem) {
    const prev = bundle;
    const existing = bundle.checks.find((check) => check.memberId === memberId && check.item === item);
    const checks = existing
      ? bundle.checks.filter((check) => check.id !== existing.id)
      : [...bundle.checks, { id: `opt-${Date.now()}`, tripId: bundle.trip.id, memberId, item }];
    setBundle({ ...bundle, checks });
    setToast("Checklist updated");
    window.setTimeout(() => setToast(null), 1600);
    const res = await fetch(`/api/trips/${code}/checks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ memberId, item }),
    });
    if (!res.ok) {
      setBundle(prev);
      setError("Could not update that deposit.");
      return;
    }
    setBundle(await res.json());
  }

  const overlap = overlapInfo(bundle.members);
  const budget = budgetOverlap(bundle.members);
  const dateLabel = overlap.best.length
    ? `${pretty(overlap.best[0])} – ${pretty(overlap.best[overlap.best.length - 1])}`
    : "Early June 2027";
  const plan = buildPlan(bundle.members, bundle.hearts);
  const estimate = plan.cost ? moneyEur(midpoint(plan.cost.total)) : "Add answers";
  const fit = plan.cost && budget?.ok ? fitAgainst(midpoint(plan.cost.total), budget.ceiling) : null;

  return (
    <main className="shell">
      <header className="masthead">
        <div className="brand-lock">
          <button className="brand" type="button" onClick={() => setTab("group")}>
            Andiamo
          </button>
          {daysOut !== null && <span className="countdown">{daysOut} days out</span>}
        </div>
        <div className="searchbar" role="group" aria-label="This trip">
          <span>
            <em>Dates</em>
            <b>{dateLabel}</b>
          </span>
          <span>
            <em>Travelers</em>
            <b>
              {bundle.members.length} {bundle.members.length === 1 ? "person" : "people"}
            </b>
          </span>
          <span>
            <em>Estimate, per person</em>
            <b>{estimate}</b>
            {fit && <em className="fitline">{fit}</em>}
          </span>
        </div>
        <div className="top-actions">
          <button className="btn" type="button" onClick={() => setInviteOpen(true)}>
            Invite
          </button>
          <form onSubmit={createTrip} className="inline">
            <input aria-label="New trip name" value={tripName} onChange={(e) => setTripName(e.target.value)} />
            <button className="btn primary" type="submit">
              New trip
            </button>
          </form>
        </div>
      </header>

      <nav className="tabs" aria-label="Sections" ref={tabsRef}>
        <span className="tab-mark" style={{ width: mark.w, transform: `translateX(${mark.x}px)` }} />
        {TABS.map(([id, label]) => (
          <button key={id} className={tab === id ? "tab on" : "tab"} onClick={() => setTab(id)} type="button">
            {label}
          </button>
        ))}
      </nav>
      {heartTip && !showOnboard && (tab === "group" || tab === "route") && (
        <div className="callout heart-tip">
          <p>
            <strong>A heart is a vote.</strong> Tap it on a city or a thing to do, and the group can see you want it. It does not book anything.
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
      {error && !showOnboard && <p className="err">{error}</p>}

      <div className="panel-in" key={tab}>
        {tab === "group" && (
          <GroupPanel
            bundle={bundle}
            onHeart={onHeart}
            onCheck={onCheck}
            me={me}
            onChange={setBundle}
            initialView={initialView}
            onSchedule={(title, kind) => {
              setStage({ title, kind });
              setTab("plan");
              setToast(`${title} goes on the first morning. Drag it if that is the wrong slot.`);
              window.setTimeout(() => setToast(null), 2200);
            }}
          />
        )}
        {tab === "survey" && <SurveyPanel me={me} saving={saving} onSave={onSave} />}
        {tab === "compare" && <ComparePanel bundle={bundle} me={me} onHeart={onHeart} />}
        {tab === "route" && <RoutePanel bundle={bundle} me={me} onHeart={onHeart} />}
        {tab === "plan" && <PlanPanel bundle={bundle} stage={stage} onStaged={() => setStage(null)} onChange={setBundle} />}
        {tab === "wallet" && (
          <WalletPanel bundle={bundle} me={me} feePercent={feePercent} paymentsLive={paymentsLive} onChange={setBundle} />
        )}
        {tab === "book" && (
          <BookPanel
            bundle={bundle}
            onAdded={setBundle}
            onSchedule={(title, kind) => {
              setStage({ title, kind });
              setTab("plan");
              setToast(`${title} goes on the first morning.`);
              window.setTimeout(() => setToast(null), 2200);
            }}
          />
        )}
        {tab === "discover" && (
          <DiscoverPanel
            bundle={bundle}
            onHeart={onHeart}
            onSchedule={(title, kind) => {
              setStage({ title, kind });
              setTab("plan");
              setToast(`${title} goes on the first morning.`);
              window.setTimeout(() => setToast(null), 2200);
            }}
          />
        )}
      </div>
      <footer className="app-foot">
        <p>Affiliate links help fund Andiamo. Airbnb searches are not commissioned. Pooled payments collect to the organizer’s Stripe account. The organizer books and pays hosts.</p>
      </footer>
      {toast && <div className="toast">{toast}</div>}
      {inviteOpen && (
        <InviteSheet url={`${window.location.origin}/t/${code}`} tripName={bundle.trip.name} onClose={() => setInviteOpen(false)} />
      )}

      <nav className="dock" aria-label="Sections">
        {TABS.map(([id, label]) => (
          <button key={id} className={tab === id ? "on" : ""} type="button" onClick={() => setTab(id)}>
            <DockIcon id={id} />
            {label}
          </button>
        ))}
      </nav>

      {ready && showOnboard && (
        <Onboarding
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
  if (id === "survey") {
    return (
      <svg {...props}>
        <rect x="5" y="3.5" width="14" height="17" rx="2" />
        <path d="M8 8h8M8 12h8M8 16h5" />
      </svg>
    );
  }
  if (id === "compare") {
    return (
      <svg {...props}>
        <rect x="3.5" y="4" width="7" height="16" rx="1.5" />
        <rect x="13.5" y="8" width="7" height="12" rx="1.5" />
      </svg>
    );
  }
  if (id === "route") {
    return (
      <svg {...props}>
        <path d="M12 21s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10z" />
        <circle cx="12" cy="11" r="2" />
      </svg>
    );
  }
  if (id === "wallet") {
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
  if (id === "discover") {
    return (
      <svg {...props}>
        <circle cx="11" cy="11" r="6" />
        <path d="M20 20l-3.5-3.5" />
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
