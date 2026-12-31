"use client";

import Image from "next/image";
import { useState, type CSSProperties } from "react";
import type { Day, SnapshotSetup } from "@/lib/schema";
import { px } from "@/lib/format";

const ptsText = (n: number) => (Math.round(n * 100) / 100).toString() + " pts";

const UPDATE_TABS = [
  { key: "morning", label: "7:00 Morning" },
  { key: "postOpen", label: "9:30 Post-open" },
  { key: "midday", label: "11:00 Midday" },
  { key: "wrap", label: "3:15 Wrap-up" },
] as const;
type UpdateTabKey = (typeof UPDATE_TABS)[number]["key"];

export function UpdateTabs({ day }: { day: Day }) {
  const C = { text: "var(--text)", muted: "var(--muted)", border: "var(--line)", accent: "var(--blue)", selected: "var(--soft)" };
  const snapshots = day.snapshots;
  const available = UPDATE_TABS.filter((t) => Boolean(snapshots?.[t.key]));
  const latest = available.length ? available[available.length - 1].key : null;
  const latestId = day.date + ":" + (latest ?? "") + ":" + (latest ? snapshots?.[latest]?.asOf ?? "" : "");
  const [choice, setChoice] = useState<{ key: UpdateTabKey; latestId: string } | null>(null);
  if (!snapshots || !latest) return null;
  const active = choice && choice.latestId === latestId && snapshots[choice.key] ? choice.key : latest;
  const snap = snapshots[active];
  if (!snap) return null;

  const setupRowsView = (s: SnapshotSetup) => {
    const pp = s.contracts * 2;
    const risk = Math.abs(s.entry - s.stop);
    const r = (t: number) => risk === 0 ? "–" : (Math.round((Math.abs(t - s.entry) / risk) * 100) / 100).toString() + "R";
    const money = (v: number) => (v < 0 ? "−$" : v > 0 ? "+$" : "$") + Math.abs(v).toLocaleString("en-US", { maximumFractionDigits: 2 });
    return [
      { label: "Entry", value: px(s.entry), sub: s.contracts + " MNQ" },
      { label: "Stop", value: px(s.stop), sub: ptsText(risk) + " · " + money(-risk * pp) },
      { label: "T1", value: px(s.t1), sub: money(Math.abs(s.t1 - s.entry) * pp) + " · " + r(s.t1) },
      { label: "T2", value: px(s.t2), sub: money(Math.abs(s.t2 - s.entry) * pp) + " · " + r(s.t2) },
    ];
  };
  const heading: CSSProperties = { fontSize: 15, fontWeight: 700, color: C.text, margin: "4px 0 0" };
  const muted: CSSProperties = { fontSize: 14, color: C.muted, margin: 0 };
  const chart = snap.chart.src;

  return (
    <section id="updates" aria-label="Daily updates" style={{ display: "flex", flexDirection: "column", gap: 14, color: C.text, border: "1px solid " + C.border, borderRadius: 12, padding: 16 }}>
      <div role="tablist" aria-label="Daily updates" style={{ display: "flex", flexWrap: "wrap", gap: 8, borderBottom: "1px solid " + C.border, paddingBottom: 12 }}>
        {UPDATE_TABS.map((t) => {
          const exists = Boolean(snapshots[t.key]);
          const selected = t.key === active;
          return (
            <button
              key={t.key}
              id={"update-tab-" + t.key}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={"update-panel"}
              disabled={!exists}
              onClick={() => setChoice({ key: t.key, latestId })}
              style={{
                flex: "1 1 140px",
                padding: "10px 12px",
                borderRadius: 8,
                border: "1px solid " + (selected ? C.accent : C.border),
                background: selected ? C.selected : "transparent",
                color: C.text,
                font: "inherit",
                fontWeight: selected ? 700 : 500,
                cursor: exists ? "pointer" : "default",
                opacity: exists ? 1 : 0.4,
              }}
            >
              {t.label}
              {!exists ? <span style={{ display: "block", fontSize: 12, fontWeight: 400 }}>Not yet available</span> : null}
            </button>
          );
        })}
      </div>

      <div id="update-panel" role="tabpanel" aria-labelledby={"update-tab-" + active} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={muted}>{"Snapshot from " + day.date + ", " + snap.asOf}</div>
        <div style={{ fontSize: 16, fontWeight: 600 }}>{snap.statusLine}</div>
        <div><span style={{ fontWeight: 700 }}>Bias: </span>{snap.bias}</div>
        {snap.lean ? <div><span style={{ fontWeight: 700 }}>Trend or chop: </span>{snap.lean}</div> : null}
        <div style={{ border: "1px solid " + C.border, borderRadius: 8, padding: "10px 12px" }}>
          <span style={{ fontWeight: 700 }}>{active === "wrap" ? "Review: " : "Best call: "}</span>{snap.bestCall}
        </div>

        {snap.setups.length ? (
          <>
            <div style={heading}>Setups at this update</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))", gap: 12 }}>
              {snap.setups.map((s, i) => (
                <div key={i} style={{ border: "1px solid " + C.border, borderRadius: 8, padding: 12, display: "flex", flexDirection: "column", gap: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                    <span style={{ fontWeight: 700 }}>{s.name}</span>
                    <span style={muted}>{s.side.toUpperCase() + " · " + s.status}</span>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
                    {setupRowsView(s).map((v) => (
                      <div key={v.label}>
                        <div style={{ ...muted, fontSize: 12 }}>{v.label}</div>
                        <div style={{ fontSize: 20, fontWeight: 700 }}>{v.value}</div>
                        <div style={{ ...muted, fontSize: 13 }}>{v.sub}</div>
                      </div>
                    ))}
                  </div>
                  {s.trigger ? <div style={muted}>{s.trigger}</div> : null}
                  {s.note ? <div style={muted}>{s.note}</div> : null}
                </div>
              ))}
            </div>
            <div style={{ ...muted, fontSize: 12 }}>T1 and T2 show reward relative to risk (R). Dollar values are before fees.</div>
          </>
        ) : (
          <div style={muted}>{active === "wrap" ? "The wrap-up gives no new setups." : "No new setup at this update."}</div>
        )}

        {snap.earlierOutcomes.length ? (
          <>
            <div style={heading}>{active === "wrap" ? "Final outcomes" : "Earlier setups, as of this update"}</div>
            <ul style={{ margin: 0, paddingLeft: 20, display: "flex", flexDirection: "column", gap: 6, fontSize: 14 }}>
              {snap.earlierOutcomes.map((e, i) => (
                <li key={i}><span style={{ fontWeight: 700 }}>{e.name + " — " + e.status + ": "}</span>{e.outcome}</li>
              ))}
            </ul>
          </>
        ) : null}

        {snap.levels.length ? (
          <>
            <div style={heading}>Key levels</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 220px), 1fr))", gap: "6px 16px", fontSize: 14 }}>
              {snap.levels.map((l, i) => (
                <div key={i}>
                  <span style={{ fontWeight: 700 }}>{px(l.price) + (l.high !== undefined ? "–" + px(l.high) : "")}</span>
                  <span style={{ color: C.muted }}>{" · " + l.label}</span>
                </div>
              ))}
            </div>
          </>
        ) : null}

        {chart ? (
          <>
            <div style={heading}>Chart at this update</div>
            <figure style={{ margin: 0 }}>
              <Image src={snap.chart.src} alt={snap.chart.alt} width={1920} height={1072} style={{ display: "block", width: "100%", height: "auto", borderRadius: 8 }} />
              {snap.chart.caption ? <figcaption style={{ ...muted, marginTop: 6 }}>{snap.chart.caption}</figcaption> : null}
            </figure>
          </>
        ) : null}
      </div>
    </section>
  );
}
