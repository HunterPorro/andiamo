/**
 * The trip page renders on the server, so there's a beat between tapping a link and the
 * ticket arriving. This holds its shape so nothing jumps when it lands.
 */
export default function TripLoading() {
  return (
    <main className="shell" aria-busy="true">
      <p className="sr-only" role="status">
        Loading the trip
      </p>
      <div className="ticket skeleton-ticket" aria-hidden="true">
        <div className="ticket-main">
          <div className="sk sk-brand" />
          <div className="sk sk-title" />
          <div className="sk-route">
            {Array.from({ length: 5 }, (_, i) => (
              <span key={i} className="sk sk-code" style={{ ["--i" as string]: i }} />
            ))}
          </div>
          <div className="sk-fields">
            <span className="sk sk-field" />
            <span className="sk sk-field" />
            <span className="sk sk-field" />
          </div>
        </div>
        <div className="ticket-stub">
          <span className="sk sk-stamp" />
        </div>
      </div>
      <div className="sk-tabs" aria-hidden="true">
        {Array.from({ length: 5 }, (_, i) => (
          <span key={i} className="sk sk-tab" />
        ))}
      </div>
      <div className="sk-panel" aria-hidden="true">
        <span className="sk sk-card" />
        <span className="sk sk-card" />
      </div>
    </main>
  );
}
