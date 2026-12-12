"use client";

import { useEffect, useState } from "react";
import { TIER_LABEL, VIBE_LABEL, WINDOW_END, WINDOW_START, LODGING_TIERS, VIBE_IDS } from "@/lib/catalog";
import { eachDate, pretty } from "@/lib/logic";
import type { Member, MemberInput } from "@/lib/types";

const blank = (): MemberInput => ({
  name: "",
  budgetMin: 1500,
  budgetMax: 2500,
  freeFrom: "2027-06-05",
  freeTo: "2027-06-19",
  blackouts: [],
  length: "either",
  vibes: [],
  lodging: "mid",
});

export function SurveyPanel({
  me,
  saving,
  onSave,
}: {
  me: Member | null;
  saving: boolean;
  onSave: (input: MemberInput, opts?: { stay?: boolean }) => Promise<void | boolean>;
}) {
  const [form, setForm] = useState<MemberInput>(me ? { ...me } : blank());
  const [msg, setMsg] = useState<string | null>(null);
  const days = eachDate(WINDOW_START, WINDOW_END);

  useEffect(() => {
    if (!me) return;
    setForm({
      name: me.name,
      budgetMin: me.budgetMin,
      budgetMax: me.budgetMax,
      freeFrom: me.freeFrom,
      freeTo: me.freeTo,
      blackouts: me.blackouts,
      length: me.length,
      vibes: me.vibes,
      lodging: me.lodging,
    });
  }, [me]);

  function patch(partial: Partial<MemberInput>) {
    setForm((f) => ({ ...f, ...partial }));
  }

  return (
    <form
      className="card stack"
      onSubmit={(e) => {
        e.preventDefault();
        if (!form.name.trim()) {
          setMsg("Add your name.");
          return;
        }
        if (form.freeFrom > form.freeTo) {
          setMsg("The first free day has to come before the last one.");
          return;
        }
        setMsg(null);
        onSave(form);
      }}
    >
      <div>
        <h2>{me ? "Update your answers" : "A short survey"}</h2>
        <p className="muted">Six questions. This is what the group summary and the plan are built from.</p>
      </div>
      <label className="field">
        Name
        <input value={form.name} onChange={(e) => patch({ name: e.target.value })} placeholder="Your name" />
      </label>
      <div className="form-grid">
        <label className="field">
          Budget minimum
          <input type="number" min={0} value={form.budgetMin} onChange={(e) => patch({ budgetMin: Number(e.target.value) })} />
        </label>
        <label className="field">
          Budget maximum
          <input type="number" min={0} value={form.budgetMax} onChange={(e) => patch({ budgetMax: Number(e.target.value) })} />
        </label>
        <label className="field">
          First day you can travel
          <input
            type="date"
            min={WINDOW_START}
            max={WINDOW_END}
            value={form.freeFrom}
            onChange={(e) => patch({ freeFrom: e.target.value })}
          />
        </label>
        <label className="field">
          Last day you can travel
          <input type="date" min={WINDOW_START} max={WINDOW_END} value={form.freeTo} onChange={(e) => patch({ freeTo: e.target.value })} />
        </label>
      </div>
      <div>
        <div className="muted">Days inside that range you cannot do. Click to mark them.</div>
        <div className="survey-days">
          {days.map((day) => {
            const inside = day >= form.freeFrom && day <= form.freeTo;
            const on = form.blackouts.includes(day);
            return (
              <button
                type="button"
                key={day}
                className={on ? "on" : ""}
                disabled={!inside}
                onClick={() =>
                  patch({
                    blackouts: on ? form.blackouts.filter((d) => d !== day) : [...form.blackouts, day],
                  })
                }
                title={pretty(day)}
              >
                {Number(day.slice(-2))}
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <div className="muted">Trip length</div>
        <div className="chips">
          {(["1", "2", "either"] as const).map((len) => (
            <button type="button" key={len} className={form.length === len ? "chip on" : "chip"} onClick={() => patch({ length: len })}>
              {len === "either" ? "Either" : `${len} week${len === "2" ? "s" : ""}`}
            </button>
          ))}
        </div>
      </div>
      <div>
        <div className="muted">Vibe</div>
        <div className="chips">
          {VIBE_IDS.map((v) => (
            <button
              type="button"
              key={v}
              className={form.vibes.includes(v) ? "chip on" : "chip"}
              onClick={() => patch({ vibes: form.vibes.includes(v) ? form.vibes.filter((x) => x !== v) : [...form.vibes, v] })}
            >
              {VIBE_LABEL[v]}
            </button>
          ))}
        </div>
      </div>
      <div>
        <div className="muted">How nice should the bed be?</div>
        <div className="chips">
          {LODGING_TIERS.map((tier) => (
            <button
              type="button"
              key={tier}
              className={form.lodging === tier ? "chip on" : "chip"}
              onClick={() => patch({ lodging: tier })}
            >
              {TIER_LABEL[tier]}
            </button>
          ))}
        </div>
      </div>
      {msg && <p className="err">{msg}</p>}
      <button className="btn primary" type="submit" disabled={saving}>
        {saving ? "Saving…" : "Save my answers"}
      </button>
    </form>
  );
}
