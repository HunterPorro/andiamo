"use client";

import Link from "next/link";
import { useEffect } from "react";

/** Shown when a page throws while rendering, usually because the store couldn't be reached. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="shell state-page">
      <Link className="brand" href="/">
        Andiamo
      </Link>
      <div className="state-card">
        <h1>This page didn’t load.</h1>
        <p>
          Trips are saved on the server, so anything that was saved before this is still there. This is usually a dropped connection. Try
          again in a moment.
        </p>
        <div className="state-actions">
          <button className="btn primary" type="button" onClick={reset}>
            Try again
          </button>
          <Link className="btn" href="/">
            Go to the home page
          </Link>
        </div>
        {error.digest && <p className="state-ref">Reference {error.digest}</p>}
      </div>
    </main>
  );
}
