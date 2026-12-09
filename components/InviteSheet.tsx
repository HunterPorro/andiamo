"use client";

import { useEffect, useId, useState } from "react";
import QRCode from "qrcode";

export function InviteSheet({
  url,
  tripName,
  onClose,
}: {
  url: string;
  tripName: string;
  onClose: () => void;
}) {
  const titleId = useId();
  const [qr, setQr] = useState("");
  const [copied, setCopied] = useState(false);
  const text = `Join ${tripName} on Andiamo. Early June 2027, one shared plan: ${url}`;
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(text)}`;
  const imessage = `sms:?&body=${encodeURIComponent(text)}`;

  useEffect(() => {
    let live = true;
    QRCode.toDataURL(url, { margin: 1, width: 320, color: { dark: "#003580", light: "#ffffff" } }).then((data) => {
      if (live) setQr(data);
    });
    return () => {
      live = false;
    };
  }, [url]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function copy() {
    await navigator.clipboard.writeText(url);
    setCopied(true);
  }

  return (
    <div className="sheet-scrim invite" role="presentation" onClick={onClose}>
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet-handle" aria-hidden />
        <div className="sheet-head">
          <h2 id={titleId}>Invite the group</h2>
          <button className="btn" type="button" onClick={onClose}>
            Close
          </button>
        </div>
        <p className="muted">Anyone with the link can answer the survey and heart places. No account.</p>
        <label className="field">
          Link
          <input readOnly value={url} aria-label="Invite link" onFocus={(e) => e.currentTarget.select()} />
        </label>
        <div className="sheet-actions">
          <button className="btn primary" type="button" onClick={copy}>
            {copied ? "Copied" : "Copy link"}
          </button>
          <a className="btn" href={whatsapp} target="_blank" rel="noreferrer">
            WhatsApp
          </a>
          <a className="btn" href={imessage}>
            iMessage
          </a>
        </div>
        <p className="share-text">{text}</p>
        {qr ? <img className="qr" src={qr} alt={`QR code for ${tripName}`} width={220} height={220} /> : <div className="qr skel" />}
      </div>
    </div>
  );
}
