import { heartLabel } from "./catalog";
import type { ActivityEvent, Member } from "./types";

function firstName(members: Member[], id: string | null) {
  const member = id ? members.find((row) => row.id === id) : null;
  return member ? member.name.split(" ")[0] : null;
}

function quoted(text: string) {
  return `“${text}”`;
}

/** One line for the feed, such as "Priya hearted Naxos". */
export function describe(event: ActivityEvent, members: Member[]) {
  const s = event.subject;
  const named = firstName(members, event.memberId);
  if (!named && event.verb === "paid-share") return `A payment came through for ${s}`;
  const who = named || "Someone";
  switch (event.verb) {
    case "joined":
      return `${who} joined the trip`;
    case "updated-survey":
      return `${who} changed their answers`;
    case "hearted": {
      const [type, ...rest] = s.split(":");
      return `${who} hearted ${heartLabel(type, rest.join(":"))}`;
    }
    case "voted":
      return `${who} voted on ${quoted(s)}`;
    case "created-poll":
      return `${who} asked ${quoted(s)}`;
    case "paid-share":
      return `${who} paid their share of ${s}`;
    case "added-expense":
      return `${who} logged ${s}`;
    case "added-pool":
      return `${who} started collecting for ${s}`;
    case "added-reservation":
      return `${who} booked ${s}`;
    case "added-arrival":
      return `${who} added a flight, ${s}`;
    case "added-plan-item":
      return `${who} put ${s} on the plan`;
  }
}

export function relativeTime(at: string, now = Date.now()) {
  const minutes = Math.round((now - Date.parse(at)) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  if (hours < 48) return "yesterday";
  return new Date(at).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** Events newer than the last time this person opened the trip. */
export function unseen(events: ActivityEvent[], lastSeen: string | null, me: string | null) {
  if (!lastSeen) return [];
  return events.filter((event) => event.at > lastSeen && event.memberId !== me);
}
