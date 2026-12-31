import { money0, px, rText, setupContracts, setupSizeText, usd } from "@/lib/format";
import { noTradeBounds, journalMoney } from "@/lib/derive";
import type { Day, JournalEntry, Setup } from "@/lib/schema";
import type { LadderMark, LeanKind, LineTone, SnapLine } from "@/lib/derive";
import type { DayPnl } from "@/lib/derive";
import { fmtDay } from "@/lib/format";

const TONE: Record<LineTone, string> = {
  resistance: "var(--red)",
  stop: "var(--red)",
  support: "var(--green)",
  target: "var(--green)",
  entry: "var(--blue)",
  now: "var(--now)",
  neutral: "var(--ntz)",
};

export function PriceLadder({ day, marks }: { day: Day; marks: LadderMark[] }) {
  const W = 1200;
  const top = 24;
  const rowH = 30;
  const sorted = [...marks].sort((a, b) => (b.high ?? b.price) - (a.high ?? a.price));
  const prices = marks.flatMap((m) => (m.high !== undefined ? [m.price, m.high] : [m.price]));
  const max = Math.max(...prices);
  const min = Math.min(...prices);
  const span = Math.max(max - min, 1);
  const plotH = Math.max(sorted.length * rowH, 420);
  const yOf = (p: number) => top + ((max - p) / span) * plotH;
  const H = top * 2 + plotH;
  const axisX = 60;
  const labelX = 150;
  const labelY: number[] = [];
  sorted.forEach((m, i) => {
    const y = yOf(m.high !== undefined ? (m.price + m.high) / 2 : m.price);
    labelY.push(i === 0 ? y : Math.max(y, labelY[i - 1] + rowH));
  });
  const overflow = labelY.length ? labelY[labelY.length - 1] - (H - top) : 0;
  const extra = overflow > 0 ? overflow : 0;
  const ntz = noTradeBounds(day);
  return (
    <svg viewBox={"0 0 " + W + " " + (H + extra)} width="100%" role="img" aria-label="Price ladder of today's key levels">
      {ntz && ntz.high <= max && ntz.low >= min ? (
        <rect x={axisX - 20} y={yOf(ntz.high)} width={40} height={Math.max(yOf(ntz.low) - yOf(ntz.high), 2)} fill="var(--ntz)" opacity={0.25} />
      ) : null}
      <line x1={axisX} x2={axisX} y1={top - 10} y2={top + plotH + 10} stroke="var(--line-strong)" strokeWidth={1.5} />
      {sorted.map((m, i) => {
        const y1 = yOf(m.high ?? m.price);
        const y2 = yOf(m.price);
        const tone: LineTone = m.tone ?? (m.group === "now" ? "now" : "neutral");
        const c = TONE[tone];
        const ly = labelY[i];
        const mid = (y1 + y2) / 2;
        const priceText = m.high !== undefined ? px(m.price) + "–" + px(m.high) : px(m.price);
        return (
          <g key={m.label + i}>
            {m.high !== undefined ? (
              <rect x={axisX - 14} y={y1} width={28} height={Math.max(y2 - y1, 2)} fill={c} opacity={0.35} />
            ) : (
              <line
                x1={axisX - (m.group === "now" ? 26 : 14)}
                x2={axisX + 14}
                y1={y1}
                y2={y1}
                stroke={c}
                strokeWidth={m.group === "now" ? 3 : 2}
                strokeDasharray={m.group === "setup" ? "6 4" : undefined}
              />
            )}
            <path d={"M " + (axisX + 16) + " " + mid + " L " + (labelX - 14) + " " + ly} stroke="var(--line)" strokeWidth={1} fill="none" />
            <text x={labelX} y={ly + 5} fontSize={16} fill="var(--muted)" className="mono">
              {priceText}
            </text>
            <text x={labelX + 190} y={ly + 5} fontSize={16} fill="var(--text)" fontWeight={m.group === "now" ? 600 : 400}>
              {m.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function SnapshotLadder({ day, lines }: { day: Day; lines: SnapLine[] }) {
  const W = 560;
  const rowH = 40;
  const top = 20;
  const sorted = [...lines].sort((a, b) => (b.high ?? b.price) - (a.high ?? a.price));
  const prices = lines.flatMap((m) => (m.high !== undefined ? [m.price, m.high] : [m.price]));
  const ntz = noTradeBounds(day);
  const max = Math.max(...prices);
  const min = Math.min(...prices);
  const span = Math.max(max - min, 1);
  const H = top * 2 + Math.max(sorted.length - 1, 1) * rowH + 8;
  const plotH = H - top * 2;
  const yOf = (p: number) => top + ((max - p) / span) * plotH;
  const axisX = 36;
  const labelX = 64;
  const labelY = sorted.map((_, i) => top + i * rowH);
  const zoneTop = ntz ? Math.max(Math.min(ntz.high, max), min) : 0;
  const zoneBot = ntz ? Math.max(Math.min(ntz.low, max), min) : 0;
  return (
    <svg viewBox={"0 0 " + W + " " + H} width="100%" role="img" aria-label="Snapshot price ladder" className="block">
      {ntz && zoneTop > zoneBot ? (
        <rect x={axisX - 18} y={yOf(zoneTop)} width={W - axisX + 10} height={Math.max(yOf(zoneBot) - yOf(zoneTop), 3)} fill="var(--ntz)" opacity={0.18} />
      ) : null}
      <line x1={axisX} x2={axisX} y1={top - 12} y2={H - top + 12} stroke="var(--line-strong)" strokeWidth={2} />
      {sorted.map((m, i) => {
        const c = TONE[m.tone];
        const y1 = yOf(m.high ?? m.price);
        const y2 = yOf(m.price);
        const mid = (y1 + y2) / 2;
        const priceText = m.high !== undefined ? px(m.price) + "–" + px(m.high) : px(m.price);
        return (
          <g key={m.label + i}>
            {m.high !== undefined ? (
              <rect x={axisX - 16} y={y1} width={32} height={Math.max(y2 - y1, 3)} fill={c} opacity={0.4} />
            ) : (
              <line x1={axisX - 18} x2={axisX + 18} y1={y1} y2={y1} stroke={c} strokeWidth={m.strong ? 5 : 3} />
            )}
            <path d={"M " + (axisX + 20) + " " + mid + " L " + (labelX - 8) + " " + labelY[i]} stroke="var(--line)" strokeWidth={1} fill="none" />
            <text x={labelX} y={labelY[i] + 8} fontSize={24} fontWeight={700} fill="var(--text)" className="mono">
              {priceText}
            </text>
            <text x={labelX + 200} y={labelY[i] + 8} fontSize={21} fontWeight={m.strong ? 700 : 500} fill="var(--text)">
              {m.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function BiasArrow({ dir, color }: { dir: "up" | "down" | "sideways"; color: string }) {
  if (dir === "sideways") {
    return (
      <svg viewBox="0 0 64 64" width={64} height={64} aria-label="Sideways">
        <line x1={8} y1={32} x2={56} y2={32} stroke={color} strokeWidth={8} strokeLinecap="round" />
        <path d="M 46 20 L 60 32 L 46 44" stroke={color} strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M 18 20 L 4 32 L 18 44" stroke={color} strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  const up = dir === "up";
  return (
    <svg viewBox="0 0 64 64" width={64} height={64} aria-label={up ? "Up" : "Down"} style={{ transform: up ? undefined : "rotate(180deg)" }}>
      <line x1={32} y1={56} x2={32} y2={14} stroke={color} strokeWidth={8} strokeLinecap="round" />
      <path d="M 14 30 L 32 10 L 50 30" stroke={color} strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function LeanGauge({ kind }: { kind: LeanKind }) {
  const segs: { key: LeanKind; label: string; color: string }[] = [
    { key: "up", label: "Trend up", color: "var(--green)" },
    { key: "chop", label: "Chop", color: "var(--ntz)" },
    { key: "down", label: "Trend down", color: "var(--red)" },
  ];
  return (
    <div className="flex w-full gap-1.5">
      {segs.map((s) => {
        const on = s.key === kind;
        return (
          <div key={s.key} className="flex flex-1 flex-col items-center gap-1.5">
            <div
              className="w-full rounded-full border"
              style={{
                height: on ? 16 : 10,
                marginTop: on ? 0 : 3,
                background: on ? s.color : "var(--bg-soft)",
                borderColor: on ? s.color : "var(--line)",
              }}
            />
            <div className={`text-center text-sm ${on ? "font-bold text-text" : "text-faint"}`}>{s.label}</div>
          </div>
        );
      })}
    </div>
  );
}

export function Meter({ pct, color, marker }: { pct: number; color: string; marker?: number }) {
  const w = Math.max(0, Math.min(100, pct));
  return (
    <div className="relative h-3.5 w-full overflow-visible rounded-full bg-soft">
      <div className="h-full rounded-full" style={{ width: w + "%", background: color }} />
      {marker !== undefined ? (
        <div
          className="absolute -top-1 h-[22px] w-0.5 bg-text"
          style={{ left: Math.max(0, Math.min(100, marker)) + "%" }}
        />
      ) : null}
    </div>
  );
}

export function TradeBar({ j }: { j: JournalEntry }) {
  const { entry: barEntry, stop: barStop } = j;
  if (barEntry === null || barStop === null) return null;
  const pts = [barEntry, barStop, ...(j.target !== null ? [j.target] : []), ...(j.exit !== null ? [j.exit] : [])];
  const lo = Math.min(...pts);
  const hi = Math.max(...pts);
  const span = Math.max(hi - lo, 1);
  const x = (p: number) => 20 + ((p - lo) / span) * 360;
  const marks: { p: number; c: string; t: string }[] = [
    ...(barStop === barEntry ? [] : [{ p: barStop, c: "var(--red)", t: "Stop" }]),
    { p: barEntry, c: "var(--blue)", t: "Entry" },
    ...(j.target !== null ? [{ p: j.target, c: "var(--green)", t: "Target" }] : []),
    ...(j.exit !== null ? [{ p: j.exit, c: "var(--now)", t: "Exit" }] : []),
  ];
  return (
    <svg viewBox="0 0 400 64" width="100%" role="img" aria-label="Entry, stop, target and exit" className="block">
      <line x1={20} x2={380} y1={26} y2={26} stroke="var(--line-strong)" strokeWidth={4} strokeLinecap="round" />
      <line x1={Math.min(x(barEntry), x(barStop))} x2={Math.max(x(barEntry), x(barStop))} y1={26} y2={26} stroke="var(--red)" strokeWidth={4} opacity={0.5} />
      {j.target !== null ? (
        <line x1={Math.min(x(barEntry), x(j.target))} x2={Math.max(x(barEntry), x(j.target))} y1={26} y2={26} stroke="var(--green)" strokeWidth={4} opacity={0.5} />
      ) : null}
      {marks.map((m, i) => (
        <g key={i}>
          <circle cx={x(m.p)} cy={26} r={m.t === "Exit" ? 8 : 6} fill={m.c} stroke="var(--bg)" strokeWidth={2} />
          <text x={x(m.p)} y={12} textAnchor="middle" fontSize={11} fill="var(--muted)">
            {m.t}
          </text>
          <text x={x(m.p)} y={54} textAnchor="middle" fontSize={12} fill="var(--text)" className="mono">
            {px(m.p)}
          </text>
        </g>
      ))}
    </svg>
  );
}

export function Donut({ wins, losses }: { wins: number; losses: number }) {
  const total = wins + losses;
  const frac = total ? wins / total : 0;
  const R = 52;
  const C = 2 * Math.PI * R;
  return (
    <svg viewBox="0 0 140 140" width={140} height={140} role="img" aria-label="Win rate">
      <circle cx={70} cy={70} r={R} fill="none" stroke={total ? "var(--red)" : "var(--bg-soft)"} strokeWidth={16} />
      {total ? (
        <circle
          cx={70}
          cy={70}
          r={R}
          fill="none"
          stroke="var(--green)"
          strokeWidth={16}
          strokeDasharray={frac * C + " " + C}
          transform="rotate(-90 70 70)"
        />
      ) : null}
      <text x={70} y={76} textAnchor="middle" fontSize={24} fontWeight={700} fill="var(--text)">
        {total ? Math.round(frac * 100) + "%" : "–"}
      </text>
    </svg>
  );
}

export function LineChart({
  points,
  ceiling,
  floor,
  caption,
}: {
  points: { label: string; value: number }[];
  ceiling: number;
  floor: number;
  caption?: string;
}) {
  const W = 720;
  const H = 220;
  const padL = 56;
  const padR = 16;
  const padT = 16;
  const padB = 36;
  const span = Math.max(ceiling - floor, 1);
  const x = (i: number) => padL + (points.length <= 1 ? 0 : (i / (points.length - 1)) * (W - padL - padR));
  const y = (v: number) => padT + ((ceiling - v) / span) * (H - padT - padB);
  const d = points.map((p, i) => `${i === 0 ? "M" : "L"} ${x(i)} ${y(p.value)}`).join(" ");
  const zeroY = y(0);
  return (
    <div>
      {caption ? <div className="mb-2 text-sm text-muted">{caption}</div> : null}
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={caption ?? "Line chart"} className="block">
        <line x1={padL} x2={W - padR} y1={zeroY} y2={zeroY} stroke="var(--line)" strokeDasharray="4 4" />
        <text x={8} y={y(ceiling) + 4} fontSize={12} fill="var(--faint)" className="mono">
          {money0(ceiling)}
        </text>
        <text x={8} y={y(floor) + 4} fontSize={12} fill="var(--faint)" className="mono">
          {money0(floor)}
        </text>
        <path d={d} fill="none" stroke="var(--blue)" strokeWidth={2.5} />
        {points.map((p, i) => (
          <g key={p.label + i}>
            <circle cx={x(i)} cy={y(p.value)} r={points.length > 20 ? 2.5 : 3.5} fill={p.value >= 0 ? "var(--green)" : "var(--red)"}><title>{p.label + ": " + journalMoney(p.value)}</title></circle>
            {(i === 0 || i === points.length - 1) && (
              <text x={x(i)} y={H - 12} textAnchor={i === 0 ? "start" : "end"} fontSize={11} fill="var(--faint)">
                {p.label}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}

export function PnlBars({ bars }: { bars: { label: string; value: number; display: string }[] }) {
  const max = Math.max(...bars.map((b) => Math.abs(b.value)), 1);
  return (
    <div className="flex flex-col gap-3">
      {bars.map((b) => (
        <div key={b.label} className="grid grid-cols-[88px_1fr_88px] items-center gap-3">
          <div className="text-sm text-muted">{b.label}</div>
          <div className="h-3 overflow-hidden rounded-full bg-soft">
            <div
              className="h-full rounded-full"
              style={{
                width: (Math.abs(b.value) / max) * 100 + "%",
                background: b.value >= 0 ? "var(--green)" : "var(--red)",
              }}
            />
          </div>
          <div className={`mono text-right text-sm ${b.value >= 0 ? "text-up" : "text-down"}`}>{b.display}</div>
        </div>
      ))}
    </div>
  );
}

export function PnlCalendar({ days }: { days: DayPnl[] }) {
  if (!days.length) return null;
  const byDate = new Map(days.map((d) => [d.date, d.pnl]));
  const first = new Date(days[0].date + "T12:00:00");
  const last = new Date(days[days.length - 1].date + "T12:00:00");
  const start = new Date(first);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const cells: { key: string; pnl: number | null; day: number }[] = [];
  for (const d = new Date(start); d <= last || cells.length % 5 !== 0; d.setDate(d.getDate() + 1)) {
    const dow = d.getDay();
    if (dow === 0 || dow === 6) continue;
    const key = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    cells.push({ key, pnl: byDate.has(key) ? byDate.get(key)! : null, day: d.getDate() });
    if (cells.length > 400) break;
  }
  const maxAbs = Math.max(...days.map((d) => Math.abs(d.pnl)), 1);
  return (
    <div className="grid max-w-[520px] grid-cols-5 gap-1.5">
      {["Mon", "Tue", "Wed", "Thu", "Fri"].map((d) => (
        <div key={d} className="text-center text-xs text-faint">
          {d}
        </div>
      ))}
      {cells.map((c) => {
        const traded = c.pnl !== null;
        const bg = !traded ? "var(--bg-soft)" : c.pnl! >= 0 ? "var(--green)" : "var(--red)";
        const op = !traded ? 1 : 0.35 + 0.65 * (Math.abs(c.pnl!) / maxAbs);
        return (
          <div
            key={c.key}
            title={c.key + (traded ? ": " + journalMoney(c.pnl!) + (days.find((d) => d.date === c.key)?.fees ? " net after $" + (days.find((d) => d.date === c.key)!.fees ?? 0).toFixed(2) + " fees and adjustments" : "") : "")}
            className="flex aspect-[1.6] flex-col items-center justify-center rounded-md text-xs"
            style={{ background: bg, opacity: op, color: traded ? "#071018" : "var(--faint)" }}
          >
            <span>{fmtDay(c.key)}</span>
            {traded ? <span className="mono font-bold">{journalMoney(c.pnl!)}</span> : null}
          </div>
        );
      })}
    </div>
  );
}

export function RRBar({ s, cap = 150 }: { s: Setup; cap?: number }) {
  const risk = Math.abs(s.entry - s.stop);
  const r1 = Math.abs(s.t1 - s.entry);
  const r2 = Math.abs(s.t2 - s.entry);
  const total = risk + Math.max(r1, r2);
  const sideColor = s.side === "long" ? "text-up" : "text-down";
  return (
    <div className="flex min-w-[220px] flex-1 flex-col gap-1.5">
      <div className="flex flex-wrap justify-between gap-2">
        <span className={`font-bold ${sideColor}`}>{s.name}</span>
        <span className="text-sm text-muted">Risk {usd(-risk * setupContracts(s, cap) * 2)} on {setupSizeText(s, cap)}</span>
      </div>
      <div className="flex h-4 w-full overflow-hidden rounded-full bg-soft">
        <div style={{ width: (risk / total) * 100 + "%", background: "var(--red)" }} />
        <div style={{ width: (Math.max(r1, r2) / total) * 100 + "%", background: "var(--green)" }} />
      </div>
      <div className="flex flex-col gap-0.5 text-xs text-muted">
        <div className="flex justify-between gap-2">
          <span>Stop {px(s.stop)}</span>
          <span className="text-entry">Entry {px(s.entry)}</span>
        </div>
        <div>
          T1 {rText(s, s.t1)} · T2 {rText(s, s.t2)}
        </div>
      </div>
    </div>
  );
}
