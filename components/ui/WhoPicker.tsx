"use client";

import { useState } from "react";
import type { Member } from "@/lib/types";
import { Select } from "./Select";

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
        <Select
          ariaLabel="Who are you on this trip?"
          placeholder="Choose your name"
          value={id}
          onChange={setId}
          options={members.map((member) => ({ value: member.id, label: member.name }))}
        />
      </label>
      <button className="btn" type="submit">
        That’s me
      </button>
    </form>
  );
}
