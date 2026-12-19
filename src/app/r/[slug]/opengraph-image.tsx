import { ImageResponse } from "next/og";
import { formatUsd } from "@/lib/format";
import { loadReport } from "./data";

export const alt = "TokenWise LLM cost report";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const report = await loadReport(slug);
  const t = report?.analysis.totals;
  const saving = t && t.savingsMonthly > 0;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "64px 72px",
        background: "#f7f7f5",
        color: "#16181d",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", fontSize: 32, fontWeight: 700, color: "#0e7c66" }}>
        TokenWise
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", fontSize: 36, color: "#4b5160" }}>
          {t ? (saving ? "This LLM stack could save" : "This LLM stack is") : "LLM cost report"}
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 120,
            fontWeight: 800,
            letterSpacing: -3,
            color: "#0b5e4e",
          }}
        >
          {t
            ? saving
              ? `${formatUsd(t.savingsAnnual)}/yr`
              : "already efficient"
            : "See the breakdown"}
        </div>
        {t && (
          <div style={{ display: "flex", fontSize: 36, color: "#16181d", marginTop: 8 }}>
            {`${formatUsd(t.currentMonthly)}/mo today → ${formatUsd(t.optimizedMonthly)}/mo optimised`}
          </div>
        )}
      </div>
      <div style={{ display: "flex", fontSize: 26, color: "#6b7180" }}>
        Model choice · routing · caching · batch — priced from official provider pages
      </div>
    </div>,
    size,
  );
}
