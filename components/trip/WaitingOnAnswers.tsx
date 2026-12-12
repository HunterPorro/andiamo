/** What Plan and Money show before anyone has answered: a faint preview of the page, and the two ways forward. */
export function WaitingOnAnswers({ tab, onSurvey, onInvite }: { tab: "plan" | "money"; onSurvey: () => void; onInvite: () => void }) {
  const copy =
    tab === "plan"
      ? {
          title: "The plan fills in from everyone’s answers",
          body: "Dates come from when people are free, the trip from what they can spend, and the days from what they want to do. One answer is enough to see a first draft.",
        }
      : {
          title: "Money starts once people have joined",
          body: "Each share is split across the people on the trip. Answer the survey and send the link, then ask the group to chip in for the first deposit.",
        };
  return (
    <section className="card waiting">
      <div className="waiting-ghost" aria-hidden>
        {tab === "plan" ? (
          <>
            <div className="ghost-strip">
              <i style={{ flexGrow: 3 }} />
              <i style={{ flexGrow: 2 }} />
              <i style={{ flexGrow: 2 }} />
            </div>
            <div className="ghost-days">
              {[0, 1, 2].map((n) => (
                <div key={n}>
                  <b />
                  <span />
                  <span />
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="ghost-ledger">
            {[72, 48, 60].map((w, n) => (
              <div key={n}>
                <b style={{ width: `${w}%` }} />
                <span />
              </div>
            ))}
          </div>
        )}
      </div>
      <h2>{copy.title}</h2>
      <p>{copy.body}</p>
      <div className="links">
        <button className="btn primary" type="button" onClick={onSurvey}>
          Answer the survey
        </button>
        <button className="btn" type="button" onClick={onInvite}>
          Invite the group
        </button>
      </div>
    </section>
  );
}
