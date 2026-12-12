import { pretty } from "./logic";
import type { Member, Poll, Vote } from "./types";

export function tally(poll: Poll, votes: Vote[]) {
  const rows = poll.options.map((option) => ({
    ...option,
    count: votes.filter((vote) => vote.pollId === poll.id && vote.optionId === option.id).length,
  }));
  const cast = rows.reduce((sum, row) => sum + row.count, 0);
  const max = Math.max(0, ...rows.map((row) => row.count));
  const leaders = rows.filter((row) => row.count === max && max > 0);
  return { rows, cast, leader: leaders.length === 1 ? leaders[0] : null, tied: leaders.length > 1 };
}

export function missingVoters(poll: Poll, votes: Vote[], members: Member[]) {
  const voted = new Set(votes.filter((vote) => vote.pollId === poll.id).map((vote) => vote.memberId));
  return members.filter((member) => !voted.has(member.id));
}

export function majority(memberCount: number) {
  return Math.floor(Math.max(0, memberCount) / 2) + 1;
}

export function resultOpen(leaderCount: number, memberCount: number, deadline: string, today = new Date().toISOString().slice(0, 10)) {
  return leaderCount >= majority(memberCount) || Boolean(deadline && deadline < today);
}

export function nudgeLine(poll: Poll, votes: Vote[], members: Member[]) {
  const missing = missingVoters(poll, votes, members);
  if (!missing.length) return "Everyone has voted.";
  const names = missing.map((member) => member.name.split(" ")[0]);
  const who = names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
  const verb = names.length === 1 ? "hasn't" : "haven't";
  return `${who} ${verb} voted. Deadline ${pretty(poll.deadline)}.`;
}
