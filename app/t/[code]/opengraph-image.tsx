import { ImageResponse } from "next/og";
import { routeCodes } from "@/lib/codes";
import { buildPlan, initialStops, overlapInfo, pretty } from "@/lib/logic";
import { palette } from "@/lib/palette";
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
  const best = bundle ? overlapInfo(bundle.members).best : [];
  const when = best.length ? `${pretty(best[0])} to ${pretty(best[best.length - 1])}` : "Early June 2027";
  const codes = routeCodes(bundle ? initialStops(buildPlan(bundle.members, bundle.hearts, bundle.trip.route)) : [], "PHL", 4);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", padding: 56, background: palette.ink, fontFamily: "sans-serif" }}>
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            background: palette.plaster,
            borderRadius: 20,
            padding: "48px 56px",
            position: "relative",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", color: palette.inkSoft, fontSize: 26 }}>
            <span style={{ color: palette.ink, fontWeight: 800, letterSpacing: "-0.03em" }}>Andiamo</span>
            <span>Invite</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 84, fontWeight: 800, letterSpacing: "-0.045em", color: palette.ink, lineHeight: 1 }}>{name}</div>
            <div
              style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 30, fontSize: 34, fontWeight: 700, color: palette.sea }}
            >
              {codes.map((code, i) => (
                <div key={`${code}-${i}`} style={{ display: "flex", alignItems: "center", gap: 18 }}>
                  {i > 0 && <div style={{ width: 44, height: 3, background: palette.sea, opacity: 0.4 }} />}
                  <span>{code}</span>
                </div>
              ))}
            </div>
          </div>
          <div style={{ display: "flex", gap: 56, fontSize: 28, color: palette.ink }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ color: palette.inkSoft, fontSize: 22 }}>Dates</span>
              <span style={{ fontWeight: 700 }}>{when}</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ color: palette.inkSoft, fontSize: 22 }}>Travelers</span>
              <span style={{ fontWeight: 700 }}>{people || "Just you so far"}</span>
            </div>
          </div>
          <div
            style={{
              position: "absolute",
              right: 56,
              bottom: 44,
              width: 150,
              height: 150,
              borderRadius: 75,
              border: `5px solid ${palette.coral}`,
              color: palette.coral,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 28,
              fontWeight: 800,
              transform: "rotate(-12deg)",
            }}
          >
            Join us
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
