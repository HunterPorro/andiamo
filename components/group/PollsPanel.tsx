"use client";

import { useState } from "react";
import { cityById } from "@/lib/catalog";
import { pretty } from "@/lib/logic";
import { missingVoters, nudgeLine, resultOpen, tally } from "@/lib/polls";
import { recById } from "@/lib/recs";
import type { Bundle, Member } from "@/lib/types";
import { errorMessage, tripApi } from "@/lib/api";
import { Avatar } from "@/components/ui/Avatar";
import { DateField } from "@/components/ui/DateField";

/** "Closes Feb 20", "Closes tomorrow", "Closed Feb 20": read against today, in the trip's calendar dates. */
function closesLabel(deadline: string, today = new Date().toISOString().slice(0, 10)) {
  if (deadline < today) return `Closed ${pretty(deadline)}`;
  if (deadline === today) return "Closes today";
  const days = Math.round((Date.parse(deadline) - Date.parse(today)) / 86400000);
  if (days === 1) return "Closes tomorrow";
  if (days <= 6) return `Closes in ${days} days`;
  return `Closes ${pretty(deadline)}`;
}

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
  const polls = bundle.polls;
  const votes = bundle.votes;
  const [question, setQuestion] = useState("");
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [deadline, setDeadline] = useState("");
  const [nudged, setNudged] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const api = tripApi(bundle.trip.code);

  async function vote(pollId: string, optionId: string) {
    if (!me) {
      setNote("Add your name on the survey, then vote.");
      return;
    }
    setBusy(true);
    setNote(null);
    try {
      onChange(await api.vote(pollId, me.id, optionId));
    } catch (err) {
      setNote(errorMessage(err, "Could not save the vote."));
    } finally {
      setBusy(false);
    }
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!deadline) {
      setNote("Pick a deadline so people know when the vote closes.");
      return;
    }
    setBusy(true);
    setNote(null);
    try {
      onChange(await api.createPoll({ question, options: [a, b], deadline, memberId: me?.id }));
      setQuestion("");
      setA("");
      setB("");
      setNote("Poll added.");
    } catch (err) {
      setNote(errorMessage(err, "Could not add the poll."));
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
              <p className="kicker">{closesLabel(poll.deadline)}</p>
              <h2 id={`poll-${poll.id}`}>{poll.question}</h2>
              <p className="fine">{nudgeLine(poll, votes, bundle.members)}</p>
              <div className="poll-options" role="group" aria-label={poll.question}>
                {result.rows.map((row) => {
                  const pct = bundle.members.length ? Math.round((row.count / bundle.members.length) * 100) : 0;
                  const selected = mine?.optionId === row.id;
                  const voters = votes
                    .filter((vote) => vote.pollId === poll.id && vote.optionId === row.id)
                    .map((vote) => bundle.members.find((member) => member.id === vote.memberId))
                    .filter((member): member is Member => Boolean(member));
                  const who = voters.map((member) => member.name.split(" ")[0]);
                  return (
                    <button
                      key={row.id}
                      type="button"
                      className={selected ? "poll-option on" : "poll-option"}
                      aria-pressed={selected}
                      disabled={busy}
                      onClick={() => vote(poll.id, row.id)}
                    >
                      <span className="poll-label">
                        <strong>{row.label}</strong>
                        {selected && <span className="badge good">Your vote</span>}
                      </span>
                      <span className="poll-count">
                        <span className="avatars" aria-hidden>
                          {voters.map((member) => (
                            <Avatar key={member.id} name={member.name} />
                          ))}
                        </span>
                        <em>
                          {row.count} of {bundle.members.length}
                          <span className="visually-hidden">{who.length ? `: ${who.join(", ")}` : ""}</span>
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
            <DateField
              ariaLabel="Poll deadline"
              placeholder="Pick a deadline"
              value={deadline}
              onChange={setDeadline}
              fallbackMonth="2027-02-01"
            />
          </label>
          <label>
            Choice A
            <input value={a} onChange={(e) => setA(e.target.value)} required placeholder="First choice" aria-label="First choice" />
          </label>
          <label>
            Choice B
            <input value={b} onChange={(e) => setB(e.target.value)} required placeholder="Second choice" aria-label="Second choice" />
          </label>
          <div className="form-actions">
            <button className="btn primary" type="submit" disabled={busy}>
              Create poll
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
