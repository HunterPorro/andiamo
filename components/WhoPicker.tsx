"use client";

import { useState } from "react";
import type { Member } from "@/lib/types";

export function WhoPicker({ members, onClaim }: { members: Member[]; onClaim: (id: string) => void }) {
  const [id, setId] = useState("");
  return (
    <form
      className="form-grid"
      onSubmit={(e) => {
        e.preventDefault();
        if (id) onClaim(id);
      }}
    >
      <label>
        Who are you on this trip?
        <select value={id} onChange={(e) => setId(e.target.value)} required aria-label="Who are you on this trip?">
          <option value="">Choose your name</option>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </select>
      </label>
      <button className="btn" type="submit">
        That’s me
      </button>
    </form>
  );
}
