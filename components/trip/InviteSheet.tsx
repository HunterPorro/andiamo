"use client";

import { useEffect, useId, useState } from "react";
import { useDialog } from "@/components/ui/useDialog";
import QRCode from "qrcode";
import { palette } from "@/lib/palette";

export function InviteSheet({
  url,
  tripName,
  dates,
  onClose,
}: {
  url: string;
  tripName: string;
  dates: string | null;
  onClose: () => void;
}) {
  const titleId = useId();
  const dialog = useDialog<HTMLDivElement>(onClose);
  const [qr, setQr] = useState("");
  const [copied, setCopied] = useState(false);
  const text = `Join ${tripName} on Andiamo${dates ? `, ${dates}` : ""}. Tell us your budget and dates, then heart what you want to do: ${url}`;
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(text)}`;
  const imessage = `sms:?&body=${encodeURIComponent(text)}`;

  useEffect(() => {
    let live = true;
    QRCode.toDataURL(url, { margin: 1, width: 320, color: { dark: palette.ink, light: palette.white } }).then((data) => {
      if (live) setQr(data);
    });
    return () => {
      live = false;
    };
  }, [url]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access can be refused (insecure origin, permissions). Select the field instead.
      document.querySelector<HTMLInputElement>(".sheet input[readonly]")?.select();
    }
  }

  return (
    <div className="sheet-scrim invite" role="presentation" onClick={onClose}>
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        ref={dialog}
        tabIndex={-1}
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
          <button className="btn primary" type="button" onClick={copy} data-autofocus>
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
