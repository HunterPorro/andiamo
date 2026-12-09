import { ImageResponse } from "next/og";
import { getBundle } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const alt = "Andiamo trip invite";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: { code: string } }) {
  const bundle = await getBundle(params.code);
  const name = bundle?.trip.name || "Group trip";
  const people = bundle?.members.length ?? 0;
  const who = `${people} ${people === 1 ? "person" : "people"} · early June 2027`;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          padding: "64px",
          background: "linear-gradient(160deg, #003580 0%, #006ce4 48%, #e8590c 140%)",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: "-0.04em", opacity: 0.9 }}>Andiamo</div>
        <div style={{ fontSize: 76, fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 1.05, marginTop: 12 }}>{name}</div>
        <div style={{ fontSize: 32, marginTop: 18 }}>{who}</div>
      </div>
    ),
    { ...size },
  );
}
