"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ComparePanel, GroupPanel, PlanPanel, RoutePanel, SurveyPanel } from "./panels";
import type { Bundle, HeartType, Member, MemberInput } from "@/lib/types";

const TABS = [
  ["group", "Group"],
  ["survey", "Survey"],
  ["compare", "Compare"],
  ["route", "Italy + Greece"],
  ["plan", "Plan"],
] as const;

type Tab = (typeof TABS)[number][0];

export function TripStudio({ bundle: initial, initialTab }: { bundle: Bundle; initialTab?: string }) {
  const router = useRouter();
  const [bundle, setBundle] = useState(initial);
  const [tab, setTab] = useState<Tab>(TABS.some((t) => t[0] === initialTab) ? (initialTab as Tab) : "group");
  const [me, setMe] = useState<Member | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [joinName, setJoinName] = useState("");
  const [tripName, setTripName] = useState("After graduation");
  const [copied, setCopied] = useState(false);
  const code = bundle.trip.code;

  useEffect(() => {
    const id = localStorage.getItem(`andiamo:${code}`);
    setMe(bundle.members.find((m) => m.id === id) || null);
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
      return;
    }
    localStorage.setItem(`andiamo:${code}`, json.id);
    setMe(json);
    await refresh();
    if (!opts?.stay) setTab("group");
  }

  async function onHeart(targetType: HeartType, targetId: string) {
    if (!me) {
      setTab("survey");
      setError("Add your name in the survey first. Then you can heart places.");
      return;
    }
    setError(null);
    const res = await fetch(`/api/trips/${code}/hearts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ memberId: me.id, targetType, targetId }),
    });
    const json = await res.json();
    if (!res.ok) {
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
    if (res.ok) router.push(`/t/${trip.code}?tab=survey`);
  }

  async function copyLink() {
    const url = `${window.location.origin}/t/${code}`;
    await navigator.clipboard.writeText(url);
    setError(null);
    setJoinName("");
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <main className="shell">
      <header className="masthead">
        <div>
          <div className="kicker">{bundle.trip.demo ? "Sample group · Villanova ’27" : "Your group"}</div>
          <div className="brand">
            Andiamo
            <small>{bundle.trip.name}. Early June 2027, from Philadelphia or New York.</small>
          </div>
        </div>
        <div className="top-actions">
          {me ? (
            <span className="muted">You are {me.name}</span>
          ) : (
            <form
              className="inline"
              onSubmit={(e) => {
                e.preventDefault();
                if (!joinName.trim()) return;
                onSave(
                  {
                    name: joinName.trim(),
                    budgetMin: 1500,
                    budgetMax: 2500,
                    freeFrom: "2027-06-05",
                    freeTo: "2027-06-19",
                    blackouts: [],
                    length: "either",
                    vibes: [],
                    lodging: "mid",
                  },
                  { stay: true },
                );
              }}
            >
              <input
                aria-label="Your name"
                placeholder="Your name to join"
                value={joinName}
                onChange={(e) => setJoinName(e.target.value)}
              />
            </form>
          )}
          <button className="btn" type="button" onClick={copyLink}>
            {copied ? "Link copied" : "Copy invite link"}
          </button>
          <form onSubmit={createTrip} className="inline" style={{ display: "flex", gap: 6 }}>
            <input aria-label="New trip name" value={tripName} onChange={(e) => setTripName(e.target.value)} />
            <button className="btn primary" type="submit">
              New trip
            </button>
          </form>
        </div>
      </header>

      <nav className="tabs">
        {TABS.map(([id, label]) => (
          <button key={id} className={tab === id ? "tab on" : "tab"} onClick={() => setTab(id)} type="button">
            {label}
          </button>
        ))}
      </nav>
      {error && <p className="err">{error}</p>}

      {tab === "group" && <GroupPanel bundle={bundle} onHeart={onHeart} me={me} />}
      {tab === "survey" && <SurveyPanel me={me} saving={saving} onSave={onSave} />}
      {tab === "compare" && <ComparePanel bundle={bundle} me={me} onHeart={onHeart} />}
      {tab === "route" && <RoutePanel bundle={bundle} me={me} onHeart={onHeart} />}
      {tab === "plan" && <PlanPanel bundle={bundle} />}
    </main>
  );
}
