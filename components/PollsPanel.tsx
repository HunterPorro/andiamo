"use client";

import { useState } from "react";
import { cityById } from "@/lib/catalog";
import { pretty } from "@/lib/logic";
import { displayPolls, displayVotes, missingVoters, nudgeLine, resultOpen, tally } from "@/lib/polls";
import { recById } from "@/lib/recs";
import type { Bundle, Member } from "@/lib/types";

export function PollsPanel({
  bundle,
  me,
  onChange,
  onSchedule,
}: {
  bundle: Bundle;
  me: Member | null;
  onChange: (bundle: Bundle) => void;
  onSchedule: (title: string, kind: string) => void;
}) {
  const polls = displayPolls(bundle.trip.demo, bundle.trip.id, bundle.polls);
  const votes = displayVotes(bundle.trip.demo, bundle.trip.id, bundle.polls, bundle.votes);
  const [question, setQuestion] = useState("");
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [deadline, setDeadline] = useState("");
  const [nudged, setNudged] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function post(body: unknown) {
    const res = await fetch(`/api/trips/${bundle.trip.code}/polls`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Could not save the poll.");
    onChange(json);
  }

  async function vote(pollId: string, optionId: string) {
    if (!me) {
      setNote("Add your name on the survey, then vote.");
      return;
    }
    setBusy(true);
    setNote(null);
    try {
      await post({ action: "vote", pollId, optionId, memberId: me.id });
    } catch (err) {
      setNote(err instanceof Error ? err.message : "Could not save the vote.");
    } finally {
      setBusy(false);
    }
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNote(null);
    try {
      await post({ question, options: [a, b], deadline });
      setQuestion("");
      setA("");
      setB("");
      setNote("Poll added.");
    } catch (err) {
      setNote(err instanceof Error ? err.message : "Could not add the poll.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      {note && (
        <p className="callout" role="status">
          {note}
        </p>
      )}
      {!polls.length && (
        <div className="empty">
          <strong>No polls yet.</strong>
          <p>Ask the group a short question. The result can go on the itinerary.</p>
        </div>
      )}
      {[...polls]
        .sort((a, b) => a.deadline.localeCompare(b.deadline))
        .map((poll) => {
          const result = tally(poll, votes);
          const mine = me ? votes.find((vote) => vote.pollId === poll.id && vote.memberId === me.id) : null;
          const place = result.leader && (cityById(result.leader.id) || recById(result.leader.id));
          const open = result.leader ? resultOpen(result.leader.count, bundle.members.length, poll.deadline) : false;
          const missing = missingVoters(poll, votes, bundle.members);
          const breaker = missing[0]?.name.split(" ")[0];
          return (
            <section className="card" key={poll.id} aria-labelledby={`poll-${poll.id}`}>
              <p className="kicker">Deadline {pretty(poll.deadline)}</p>
              <h2 id={`poll-${poll.id}`}>{poll.question}</h2>
              <p className="fine">{nudgeLine(poll, votes, bundle.members)}</p>
              <div className="poll-options" role="group" aria-label={poll.question}>
                {result.rows.map((row) => {
                  const pct = bundle.members.length ? Math.round((row.count / bundle.members.length) * 100) : 0;
                  const selected = mine?.optionId === row.id;
                  const who = votes
                    .filter((vote) => vote.pollId === poll.id && vote.optionId === row.id)
                    .map((vote) => bundle.members.find((member) => member.id === vote.memberId)?.name.split(" ")[0])
                    .filter(Boolean);
                  return (
                    <button
                      key={row.id}
                      type="button"
                      className={selected ? "poll-option on" : "poll-option"}
                      aria-pressed={selected}
                      disabled={busy}
                      onClick={() => vote(poll.id, row.id)}
                    >
                      <span>
                        <strong>{row.label}</strong>
                        <em>
                          {row.count} of {bundle.members.length}
                          {who.length ? ` · ${who.join(", ")}` : ""}
                        </em>
                      </span>
                      <span className="meter" aria-hidden>
                        <i style={{ width: `${pct}%` }} />
                      </span>
                    </button>
                  );
                })}
              </div>
              {result.tied && breaker && (
                <div className="links">
                  <p>{breaker}&apos;s vote breaks the tie.</p>
                  <button className="btn" type="button" onClick={() => setNudged(poll.id)}>
                    {nudged === poll.id ? `Nudged ${breaker}` : "Nudge"}
                  </button>
                </div>
              )}
              {result.leader && open && (
                <div className="links">
                  <p>
                    <strong>{result.leader.label}</strong> is ahead.
                  </p>
                  <button className="btn primary" type="button" onClick={() => onSchedule(result.leader!.label, place ? "place" : "note")}>
                    Add {result.leader.label} to the plan
                  </button>
                </div>
              )}
            </section>
          );
        })}
      <section className="card">
        <h2>New poll</h2>
        <form className="form-grid" onSubmit={create}>
          <label>
            Question
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              required
              placeholder="Ask the group a question"
              aria-label="Poll question"
            />
          </label>
          <label>
            Deadline
            <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} required aria-label="Poll deadline" />
          </label>
          <label>
            Choice A
            <input value={a} onChange={(e) => setA(e.target.value)} required placeholder="First choice" aria-label="First choice" />
          </label>
          <label>
            Choice B
            <input value={b} onChange={(e) => setB(e.target.value)} required placeholder="Second choice" aria-label="Second choice" />
          </label>
          <button className="btn primary" type="submit" disabled={busy}>
            Create poll
          </button>
        </form>
      </section>
    </div>
  );
}
