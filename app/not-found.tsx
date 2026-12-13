import Link from "next/link";

/**
 * A wrong or expired trip link. Drawn as a ticket that was never issued, so it still looks
 * like part of the app, with the two things someone can do from here.
 */
export default function NotFound() {
  return (
    <main className="shell state-page">
      <Link className="brand" href="/">
        Andiamo
      </Link>
      <div className="void-ticket">
        <div className="void-main">
          <p className="void-route" aria-hidden="true">
            <span>???</span>
            <span>???</span>
          </p>
          <h1>There’s no trip at this link.</h1>
          <p>
            Trip links are a short code at the end of the address. Check it against the one in your group chat, or ask whoever started the
            trip to send it again.
          </p>
          <div className="state-actions">
            <Link className="btn primary" href="/">
              Start a trip
            </Link>
            <Link className="btn" href="/t/nova27">
              See the sample trip
            </Link>
          </div>
        </div>
        <div className="void-stub" aria-hidden="true">
          <span className="void-stamp">Not issued</span>
        </div>
      </div>
    </main>
  );
}
