import { UpdateTabs } from "@/components/update-tabs";
import Image from "next/image";
import {
  BiasArrow,
  Donut,
  LeanGauge,
  LineChart,
  Meter,
  PnlBars,
  PnlCalendar,
  PriceLadder,
  RRBar,
  SnapshotLadder,
  TradeBar,
} from "@/components/charts";
import { DISCLAIMER, RULES } from "@/lib/constants";
import {
  aPlusState,
  jEntryText,
  jExitText,
  jIsClosed,
  jSize,
  signedMoney,
  signedPnl,
  journalMoney,
  journalFeeText,
  journalWinText,
  journalGroups,
  allSetups,
  bestCallLine,
  biasDir,
  dollarsOfLog,
  evalStats,
  glanceSetup,
  isEndOfDay,
  jDollars,
  jGross,
  jFees,
  jPoints,
  jR,
  journalDays,
  ladderMarks,
  leanKind,
  nextKeyTime,
  prevClose,
  snapshotLines,
} from "@/lib/derive";
import {
  EVAL_COST,
  EVAL_DD,
  EVAL_START,
  EVAL_STEP_UP,
  EVAL_TARGET,
  currentRiskCap,
  setupContracts,
  setupSizeText,
  fmtDay,
  money0,
  ptsText,
  px,
  qqq,
  rText,
  rewardPts,
  riskPts,
  shortDate,
  usd,
} from "@/lib/format";
import type { Day, JournalEntry, LogRow, Setup } from "@/lib/schema";

function Badge({ text, tone }: { text: string; tone: "up" | "down" | "entry" | "muted" | "warn" }) {
  const map = {
    up: "bg-[var(--green-dim)] text-up",
    down: "bg-[var(--red-dim)] text-down",
    entry: "bg-[var(--blue-dim)] text-entry",
    muted: "bg-soft text-muted",
    warn: "bg-[var(--amber-dim)] text-warn",
  };
  return <span className={`badge ${map[tone]}`}>{text}</span>;
}

function EmptyNote({ text }: { text: string }) {
  return <div className="rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-muted">{text}</div>;
}

function Section({
  id,
  heading,
  caption,
  collapsible,
  defaultOpen,
  children,
}: {
  id?: string;
  heading: string;
  caption?: string;
  collapsible?: boolean;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const body = (
    <>
      {caption ? <p className="mb-4 text-sm text-muted">{caption}</p> : null}
      <div className="space-y-4">{children}</div>
    </>
  );
  if (!collapsible) {
    return (
      <section id={id} className="panel p-4 sm:p-5">
        <h2 className="mb-4 text-xl font-bold">{heading}</h2>
        {body}
      </section>
    );
  }
  return (
    <details id={id} className="section panel p-4 sm:p-5" open={defaultOpen}>
      <summary className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{heading}</h2>
        <span className="text-xs uppercase tracking-wider text-faint">Toggle</span>
      </summary>
      {body}
    </details>
  );
}

function setupRows(s: Setup, cap: number) {
  const pp = setupContracts(s, cap) * 2;
  return [
    ["Entry", px(s.entry), ""],
    ["Stop", px(s.stop), ptsText(riskPts(s)) + ", " + usd(-riskPts(s) * pp) + (riskPts(s) * pp > cap ? " (over cap — skip)" : "")],
    ["T1", px(s.t1), ptsText(rewardPts(s, s.t1)) + ", " + usd(rewardPts(s, s.t1) * pp) + " (" + rText(s, s.t1) + ")"],
    ["T2", px(s.t2), ptsText(rewardPts(s, s.t2)) + ", " + usd(rewardPts(s, s.t2) * pp) + " (" + rText(s, s.t2) + ")"],
  ];
}

function compactSetup(s: Setup, cap: number) {
  const risk = riskPts(s);
  const pp = setupContracts(s, cap) * 2;
  return [
    s.name,
    s.trigger,
    px(s.entry),
    px(s.stop) + " (" + usd(-risk * pp) + ", " + setupSizeText(s, cap) + ")",
    px(s.t1) + " (" + usd(rewardPts(s, s.t1) * pp) + ", " + rText(s, s.t1) + ")",
    px(s.t2) + " (" + usd(rewardPts(s, s.t2) * pp) + ", " + rText(s, s.t2) + ")",
  ];
}

function DataTable({
  columns,
  rows,
  align,
}: {
  columns: string[];
  rows: React.ReactNode[][];
  align?: Array<"start" | "end">;
}) {
  return (
    <div className="table-wrap">
      <table className="data">
        <thead>
          <tr>
            {columns.map((c, i) => (
              <th key={c} className={align?.[i] === "end" ? "num" : undefined}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j} className={align?.[j] === "end" ? "num" : undefined}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PriceCell({ label, value, sub, color }: { label: string; value: number; sub: string; color: string }) {
  return (
    <div className="min-w-[120px]">
      <div className="text-sm font-bold" style={{ color }}>
        {label}
      </div>
      <div className="mono text-[32px] font-bold leading-none">{px(value)}</div>
      <div className="mt-1 text-sm text-muted">{sub}</div>
    </div>
  );
}

function EvalPanel({ journal }: { journal: JournalEntry[] }) {
  const { days, closed, total, bal, floor, buffer } = evalStats(journal);
  const cap = currentRiskCap(total);
  const empty = closed.length === 0;
  return (
    <div className="panel flex flex-wrap gap-x-7 gap-y-4 p-4">
      <div className="w-full">
        <span className="tile-label">Tradeify Miami $25K evaluation{empty ? " · no journal trades yet" : ""}</span>
        {closed.length ? <div className="text-sm text-muted">{journalFeeText(closed)}</div> : null}
      </div>
      <div className="flex min-w-[200px] flex-1 flex-col gap-1.5">
        <span className="tile-label">Profit target</span>
        <span className="mono text-xl font-bold">
          {signedMoney(Math.max(total, 0))} / {money0(EVAL_TARGET)}
        </span>
        <Meter pct={(Math.max(total, 0) / EVAL_TARGET) * 100} color="var(--green)" />
        <span className="text-sm text-muted">{Math.round((Math.max(total, 0) / EVAL_TARGET) * 100)}% of the way there · {signedMoney(Math.max(0, EVAL_TARGET - total))} to go · pass at {money0(EVAL_START + EVAL_TARGET)}</span>
      </div>
      <div className="flex min-w-[200px] flex-1 flex-col gap-1.5">
        <span className="tile-label">Buffer above static floor</span>
        <span className={`mono text-xl font-bold ${buffer < 400 ? "text-down" : ""}`}>
          {signedMoney(buffer)}
        </span>
        <Meter pct={(buffer / EVAL_DD) * 100} color={buffer < 400 ? "var(--red)" : "var(--green)"} />
        <span className="text-sm text-muted">
          Balance {signedMoney(bal)} · static floor {money0(floor)} (never moves up)
        </span>
      </div>
      <div className="flex min-w-[200px] flex-1 flex-col gap-1.5">
        <span className="tile-label">Risk per trade</span>
        <span className="mono text-xl font-bold">about {money0(cap)}</span>
        <Meter pct={(Math.max(total, 0) / EVAL_STEP_UP) * 100} color="var(--blue)" />
        <span className="text-sm text-muted">
          {total >= EVAL_STEP_UP
            ? "Up at least " + money0(EVAL_STEP_UP) + " · never over $250"
            : signedMoney(Math.max(total, 0)) + " / " + money0(EVAL_STEP_UP) + " profit, then about $200 · never over $250"}
        </span>
      </div>
      <div className="flex min-w-[200px] flex-1 flex-col gap-1.5">
        <span className="tile-label">Days traded</span>
        <span className="mono text-xl font-bold">{days.length}</span>
        <span className="text-sm text-muted">
          {closed.length} {closed.length === 1 ? "closed journal entry" : "closed journal entries"} · no minimum · eval cost {money0(EVAL_COST)}
        </span>
      </div>
    </div>
  );
}

function TradeCard({ j }: { j: JournalEntry }) {
  const d = jDollars(j);
  const p = jPoints(j);
  const r = jR(j);
  return (
    <div className="panel flex flex-col gap-2 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge text={j.side.toUpperCase()} tone={j.side === "long" ? "up" : j.side === "short" ? "down" : "muted"} />
        <span className="font-bold">
          {j.setupType}
          {j.setupName ? " · " + j.setupName : ""}
        </span>
        <span className="text-sm text-muted">
          {fmtDay(j.date)} · {jSize(j)}
        </span>
      </div>
      <div className={`mono text-[26px] font-bold ${d === null ? "text-muted" : d >= 0 ? "text-up" : "text-down"}`}>
        {d === null ? "Open" : signedPnl(j)}
      </div>
      <div className="text-sm text-muted">
        {(p === null ? "" : Math.round(p * 100) / 100 + " pts · ") +
          (r === null ? "" : r.toFixed(2) + "R · ") +
          "in " +
          (j.entryTime || "–") +
          " · out " +
          (j.exitTime || "–") +
          " CT"}
      </div>
      <TradeBar j={j} />
      {j.planRating !== null ? (
        <div className="text-sm text-muted">
          Plan rating:{" "}
          {[1, 2, 3, 4, 5].map((n) => (
            <span key={n} className={n <= (j.planRating ?? 0) ? "text-entry" : "text-line-strong"}>
              ●
            </span>
          ))}{" "}
          {j.planRating}/5
        </div>
      ) : null}
      {j.fees !== undefined && j.pnlOverride === undefined && jGross(j) !== null ? <div className="text-sm text-muted">{"Gross " + journalMoney(jGross(j)!) + " · fees and adjustments −$" + j.fees.toFixed(2) + " · net shown above"}</div> : null}
      {j.notes ? <div className="text-sm">{j.notes}</div> : null}
    </div>
  );
}

function LogMarkers({ log }: { log: LogRow[] }) {
  const dates = [...new Set(log.map((r) => r.date))];
  return (
    <div className="flex flex-wrap gap-4">
      {dates.map((d) => (
        <div key={d} className="flex min-w-[120px] flex-col gap-1.5 rounded-xl border border-line px-3.5 py-2.5">
          <span className="font-bold">{d}</span>
          {log
            .filter((r) => r.date === d)
            .map((r, i) => {
              const c = r.outcome === "win" ? "var(--green)" : r.outcome === "loss" ? "var(--red)" : "var(--ntz)";
              const dd = dollarsOfLog(r);
              return (
                <div key={i} className="flex items-center gap-2 text-sm text-muted">
                  <span className="inline-block h-3 w-3 rounded-full" style={{ background: c }} />
                  <span>{r.setup}</span>
                  <span className="mono text-text">{dd === null ? "no fill" : usd(dd)}</span>
                </div>
              );
            })}
        </div>
      ))}
    </div>
  );
}

export function Desk({
  day,
  log,
  journal,
  archive = false,
}: {
  day: Day;
  log: LogRow[];
  journal: JournalEntry[];
  archive?: boolean;
}) {
  const po = day.postOpen;
  const a = day.aPlus;
  const tag = shortDate(day.date);
  const bias = biasDir(day);
  const pc = prevClose(day);
  const change = pc ? day.price - pc.value : null;
  const biasColor = bias.dir === "up" ? "var(--green)" : bias.dir === "down" ? "var(--red)" : "var(--muted)";
  const state = aPlusState(day, log);
  const stateTone = state === "won" ? "up" : state === "lost" || state === "dead" ? "down" : state === "triggered" ? "entry" : "muted";
  const risk = riskPts(a);
  const riskCap = currentRiskCap(evalStats(journal).total);
  const sizedPerPoint = setupContracts(a, riskCap) * 2;
  const glance = glanceSetup(day, log);
  const liveSetup = glance.live;
  const livePerPoint = liveSetup ? setupContracts(liveSetup, riskCap) * 2 : 0;
  const call = bestCallLine(day);
  const next = nextKeyTime(day);
  const lk = leanKind(day);
  const clues = day.checklist.clues;
  const met = clues.filter((c) => c.status === "met").length;
  const snap = snapshotLines(day, tag);
  const marks = ladderMarks(day);

  const filled = log.filter((r) => r.outcome !== "no fill");
  const wins = filled.filter((r) => r.outcome === "win").length;
  const net = filled.reduce((sum, r) => sum + (dollarsOfLog(r) ?? 0), 0);

  const jClosed = journal.filter((j) => jIsClosed(j)).sort((x, y) => (x.date + x.entryTime).localeCompare(y.date + y.entryTime));
  const jDays = journalDays(journal);
  const jWins = jClosed.filter((j) => (jDollars(j) ?? 0) > 0);
  const jLosses = jClosed.filter((j) => (jDollars(j) ?? 0) < 0);
  const jTotal = jClosed.reduce((s, j) => s + (jDollars(j) ?? 0), 0);
  const avg = (xs: number[]) => (xs.length ? xs.reduce((s, v) => s + v, 0) / xs.length : null);
  const avgWin = avg(jWins.map((j) => jDollars(j) ?? 0));
  const avgLoss = avg(jLosses.map((j) => jDollars(j) ?? 0));
  const rs = jClosed.map(jR).filter((v): v is number => v !== null);
  const avgR = avg(rs);
  const bestDay = jDays.length ? [...jDays].sort((x, y) => y.pnl - x.pnl)[0] : null;
  const worstDay = jDays.length ? [...jDays].sort((x, y) => x.pnl - y.pnl)[0] : null;
  const rated = journal.filter((j) => j.planRating !== null);
  const followed = rated.filter((j) => (j.planRating ?? 0) >= 4).length;
  const equity = jClosed.reduce<{ label: string; value: number }[]>(
    (points, j, i) => {
      const prev = points[points.length - 1]?.value ?? 0;
      points.push({ label: fmtDay(j.date) + " #" + (i + 1), value: Math.round((prev + (jDollars(j) ?? 0)) * 100) / 100 });
      return points;
    },
    [{ label: "Start", value: 0 }],
  );
  const eqMax = Math.max(...equity.map((p) => p.value), 100);
  const eqMin = Math.min(...equity.map((p) => p.value), 0);
  const bySetup = journalGroups(jClosed);
  const planCurve = log
    .filter((r) => r.outcome !== "no fill")
    .reduce<{ label: string; value: number }[]>(
      (points, r) => {
        const prev = points[points.length - 1]?.value ?? 0;
        points.push({
          label: r.date + " " + r.setup.replace(" (failed retest)", ""),
          value: Math.round(prev + (dollarsOfLog(r) ?? 0)),
        });
        return points;
      },
      [{ label: "Start", value: 0 }],
    );
  const planMax = Math.max(...planCurve.map((p) => p.value), 100);
  const planMin = Math.min(...planCurve.map((p) => p.value), 0);

  const toc = [
    { label: "At a glance", id: "glance" },
    ...(!archive ? [{ label: "Trade journal", id: "journal" }, { label: "Journal stats", id: "stats" }] : []),
    { label: "Summary", id: "summary" },
    { label: "Today's game plan", id: "game-plan" },
    { label: "Support and resistance", id: "levels" },
    { label: "Trend context", id: "trend" },
    { label: "Trend-or-chop checklist", id: "checklist" },
    ...(po ? [{ label: "Post-open update", id: "post-open" }] : []),
    ...(day.watch.length ? [{ label: "What to look for today", id: "watch" }] : []),
    ...(day.chart.src ? [{ label: "Chart", id: "chart" }] : []),
    ...(!archive && log.length ? [{ label: "Setup log", id: "log" }] : []),
    { label: "Rules reminder", id: "rules" },
  ];

  return (
    <div className="space-y-5">
      <UpdateTabs day={day} />
      <Section id="glance" heading="At a glance">
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="flex flex-col gap-2.5">
            <div className="tile-label">Bias</div>
            <div className="flex items-center gap-3.5">
              <BiasArrow dir={bias.dir} color={biasColor} />
              <div className="text-[34px] font-bold" style={{ color: biasColor }}>
                {bias.word}
              </div>
            </div>
            <div className="mono text-[30px] font-bold">{px(day.price)}</div>
            {change !== null && pc ? (
              <div className={`text-base font-semibold ${change > 0 ? "text-up" : change < 0 ? "text-down" : "text-muted"}`}>
                {(change > 0 ? "+" : change < 0 ? "−" : "") +
                  px(Math.abs(Math.round(change * 100) / 100)) +
                  " pts (" +
                  (change > 0 ? "+" : change < 0 ? "−" : "") +
                  Math.abs((change / pc.value) * 100).toFixed(2) +
                  "%) vs " +
                  pc.label +
                  " " +
                  px(pc.value)}
              </div>
            ) : null}
            <div className="text-sm text-faint">As of {day.priceAsOf}</div>
          </div>

{glance.mode === "morning" ? (
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="tile-label">A+ trade</span>
              <Badge text={a.side.toUpperCase()} tone={a.side === "long" ? "up" : "down"} />
              <Badge text={state.toUpperCase()} tone={stateTone} />
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-3">
              <PriceCell label={tag + " A+ entry"} value={a.entry} sub="Entry" color="var(--blue)" />
              <PriceCell
                label={tag + " A+ stop"}
                value={a.stop}
                sub={ptsText(risk) + " · " + usd(-risk * sizedPerPoint)}
                color="var(--red)"
              />
              <PriceCell
                label={tag + " A+ T1"}
                value={a.t1}
                sub={usd(rewardPts(a, a.t1) * sizedPerPoint) + " · " + rText(a, a.t1)}
                color="var(--green)"
              />
              <PriceCell
                label={tag + " A+ T2"}
                value={a.t2}
                sub={usd(rewardPts(a, a.t2) * sizedPerPoint) + " · " + rText(a, a.t2)}
                color="var(--green)"
              />
            </div>
            <div className="text-sm text-faint">{setupSizeText(a, riskCap)}, ${sizedPerPoint} per point · current risk cap about ${riskCap}</div>
          </div>
) : (
<div className="flex flex-col gap-2.5">
  {glance.mode === "live" && liveSetup ? (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <span className="tile-label">{glance.label}</span>
        <Badge text={liveSetup.side.toUpperCase()} tone={liveSetup.side === "long" ? "up" : "down"} />
      </div>
      <div className="text-base font-semibold">{liveSetup.name}</div>
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        <PriceCell label={tag + " Live entry"} value={liveSetup.entry} sub="Entry" color="var(--blue)" />
        <PriceCell label={tag + " Live stop"} value={liveSetup.stop} sub={ptsText(riskPts(liveSetup)) + " · " + usd(-riskPts(liveSetup) * livePerPoint)} color="var(--red)" />
        <PriceCell label={tag + " Live T1"} value={liveSetup.t1} sub={usd(rewardPts(liveSetup, liveSetup.t1) * livePerPoint) + " · " + rText(liveSetup, liveSetup.t1)} color="var(--green)" />
        <PriceCell label={tag + " Live T2"} value={liveSetup.t2} sub={usd(rewardPts(liveSetup, liveSetup.t2) * livePerPoint) + " · " + rText(liveSetup, liveSetup.t2)} color="var(--green)" />
      </div>
      <div className="text-sm text-faint">{setupSizeText(liveSetup, riskCap) + ", $" + livePerPoint + " per point · current risk cap about $" + riskCap}</div>
      <div className="text-sm text-muted">{liveSetup.trigger}</div>
    </>
  ) : glance.mode === "review" ? (
    <>
      <div className="tile-label">End-of-day review</div>
      <ul className="list-disc space-y-1.5 pl-5 text-sm">
        {glance.review.map((r, i) => (
          <li key={i}><span className="font-semibold">{r.name + " (" + px(r.entry) + ")"}</span>{": " + r.outcome}</li>
        ))}
      </ul>
    </>
  ) : (
    <>
      <div className="text-xl font-bold">No live setup: best call is no trade</div>
      {glance.bestCall ? <div className="text-sm text-muted">{glance.bestCall}</div> : null}
    </>
  )}
  {glance.mode !== "review" ? <div className="border-t border-line pt-2 text-sm text-muted">{glance.morning}</div> : null}
</div>
)}

          <div className="flex flex-col gap-2.5">
            <div className="tile-label">Trend or chop</div>
            <div className="text-[28px] font-bold">{day.checklist.lean || "Pending"}</div>
            <LeanGauge kind={lk} />
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex gap-1.5">
                {clues.map((c, i) => (
                  <span
                    key={i}
                    title={c.clue + ": " + c.status}
                    className="inline-block h-3.5 w-3.5 rounded-full border-2"
                    style={{
                      background: c.status === "met" ? "var(--text)" : "transparent",
                      borderColor: c.status === "not met" ? "var(--amber)" : "var(--faint)",
                    }}
                  />
                ))}
              </div>
              <span className="text-sm text-muted">
                {met}/{clues.length} clues met
              </span>
            </div>
            {day.checklist.actual ? <div className="text-sm text-muted">Actual: {day.checklist.actual}</div> : null}
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="flex flex-col gap-2.5">
            <div className="tile-label">Key lines vs price</div>
            <div className="hidden md:block">
              <SnapshotLadder day={day} lines={snap} />
            </div>
            <ol className="space-y-2 md:hidden">
              {[...snap]
                .sort((a, b) => (b.high ?? b.price) - (a.high ?? a.price))
                .map((line) => (
                  <li key={line.label} className="flex items-baseline justify-between gap-3 border-b border-line/70 py-1.5">
                    <span className="mono text-lg font-bold" style={{ color: line.tone === "now" ? "var(--now)" : line.tone === "entry" ? "var(--blue)" : line.tone === "support" || line.tone === "target" ? "var(--green)" : line.tone === "resistance" || line.tone === "stop" ? "var(--red)" : "var(--text)" }}>
                      {line.high !== undefined ? px(line.price) + "–" + px(line.high) : px(line.price)}
                    </span>
                    <span className={`text-right text-sm ${line.strong ? "font-bold" : "text-muted"}`}>{line.label}</span>
                  </li>
                ))}
            </ol>
            <div className="flex flex-wrap gap-3.5 text-sm text-muted">
              <span>
                <span className="text-entry">●</span> Entry
              </span>
              <span>
                <span className="text-down">●</span> Stop / resistance
              </span>
              <span>
                <span className="text-up">●</span> Target / support
              </span>
              <span>
                <span style={{ color: "var(--ntz)" }}>■</span> No-trade zone
              </span>
            </div>
          </div>
          {day.chart.src ? (
            <div className="flex flex-col gap-2.5">
              <div className="tile-label">Chart</div>
              <a href="#chart" className="block overflow-hidden rounded-xl border border-line">
                <Image src={day.chart.src} alt={day.chart.alt} width={1920} height={1072} priority className="h-auto w-full" />
              </a>
              <div className="text-sm text-muted">Select the thumbnail to jump to the full chart.</div>
            </div>
          ) : null}
        </div>

        {call || next ? (
          <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1.5 rounded-xl border border-line px-4 py-3.5">
            <span className="tile-label">Best call</span>
            {call ? <span className="text-[22px] font-bold">{call}</span> : null}
            {next ? <span className="text-base text-muted">Next: {next}</span> : null}
          </div>
        ) : null}
        {!archive ? <EvalPanel journal={journal} /> : null}
      </Section>

      <nav className="panel flex flex-wrap gap-2 p-3 text-sm">
        {toc.map((item) => (
          <a key={item.id} href={"#" + item.id} className="rounded-full border border-line px-3 py-1 text-muted hover:text-text">
            {item.label}
          </a>
        ))}
      </nav>

      {!archive ? (
        <>
          <Section id="journal" heading="Trade journal" caption="Your real trades. Add them to data/journal.json.">
            {journal.length === 0 ? (
              <EmptyNote text="Log your first trade: date, setup, side, size, entry and exit times and prices, and how well you followed the plan." />
            ) : (
              <>
                <p className="text-sm text-muted">{journalFeeText(journal)}</p>
                <details open>
                <summary className="mb-4 cursor-pointer font-bold">Trade list ({journal.length})</summary>
                <div className="max-h-[640px] overflow-auto">
                <DataTable
                  columns={["Date", "Setup", "Side", "Size", "Entry", "Exit", "Points", "Fees", journal.some((j) => j.fees !== undefined) ? "Net $" : "$", "R", "Plan"]}
                  align={["start", "start", "start", "end", "end", "end", "end", "end", "end", "end", "end"]}
                  rows={journal.map((j) => {
                    const p = jPoints(j);
                    const d = jDollars(j);
                    const r = jR(j);
                    return [
                      fmtDay(j.date),
                      j.setupType + (j.setupName ? " · " + j.setupName : ""),
                      <span key="side" className={j.side === "long" ? "text-up" : j.side === "short" ? "text-down" : "text-muted"}>
                        {j.side.toUpperCase()}
                      </span>,
                      jSize(j),
                      jEntryText(j),
                      jExitText(j),
                      p === null ? "–" : String(Math.round(p * 100) / 100),
                      j.fees === undefined || j.pnlOverride !== undefined ? "–" : "−$" + j.fees.toFixed(2),
                      d === null ? "–" : <span className={d > 0 ? "text-up" : d < 0 ? "text-down" : "text-muted"}>{signedPnl(j)}</span>,
                      r === null ? "–" : r.toFixed(2) + "R",
                      j.planRating === null ? "–" : j.planRating + "/5",
                    ];
                  })}
                />
                </div>
                </details>
                <details open={journal.length <= 4}>
                  <summary className="mb-4 cursor-pointer font-bold">Trade details and notes ({journal.length})</summary>
                <div className="grid gap-4 md:grid-cols-2">
                  {journal.map((j) => (
                    <TradeCard key={j.id} j={j} />
                  ))}
                </div>
                </details>
              </>
            )}
          </Section>

          <Section id="stats" heading="Journal stats">
            {jClosed.length === 0 ? (
              <EmptyNote text="Your stats, equity curve and daily P&L calendar will appear here once your first trade is logged." />
            ) : (
              <>
                <p className="text-sm text-muted">{journalFeeText(journal)}</p>
                <div className="grid gap-4 lg:grid-cols-3">
                  <div className="flex flex-col items-center gap-2.5">
                    <div className="tile-label">{jClosed.some((j) => jFees(j) !== 0) ? "Win rate after fees" : "Win rate"}</div>
                    <Donut wins={jWins.length} losses={jLosses.length} />
                    <div className="text-sm text-muted">{journalWinText(jClosed).main}</div>
                    {journalWinText(jClosed).gross ? <div className="text-sm text-muted">{journalWinText(jClosed).gross}</div> : null}
                  </div>
                  <div className="flex flex-col gap-3">
                    <div className="tile-label">{jClosed.some((j) => jFees(j) !== 0) ? "Average win vs loss after fees" : "Average win vs loss"}</div>
                    {[
                      ["Average win", avgWin, "var(--green)"] as const,
                      ["Average loss", avgLoss, "var(--red)"] as const,
                    ].map(([label, v, color]) => {
                      const max = Math.max(avgWin ?? 0, Math.abs(avgLoss ?? 0), 1);
                      return (
                        <div key={label} className="flex flex-col gap-1">
                          <div className="flex justify-between text-sm text-muted">
                            <span>{label}</span>
                            <span className="mono text-text">{v === null ? "–" : journalMoney(v)}</span>
                          </div>
                          <Meter pct={v === null ? 0 : (Math.abs(v) / max) * 100} color={color} />
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex flex-col gap-2">
                    <div className="tile-label">Totals</div>
                    {[
                      [journalMoney(jTotal), jClosed.some((j) => jFees(j) !== 0) ? "Net P&L after fees" : "Total P&L"],
                      ...(jClosed.some((j) => jFees(j) !== 0) ? [
                        [journalMoney(jClosed.reduce((s, j) => s + (jGross(j) ?? 0), 0)), "Gross P&L before fees"],
                        [journalMoney(-jClosed.reduce((s, j) => s + jFees(j), 0)), "Fees and adjustments"],
                      ] : []),
                      [avgR === null ? "–" : avgR.toFixed(2) + "R", "Average R before fees (" + rs.length + " trades with a stop)"],
                      [bestDay ? journalMoney(bestDay.pnl) : "–", bestDay ? (jClosed.some((j) => jFees(j) !== 0) ? "Best day (net), " : "Best day, ") + fmtDay(bestDay.date) : "Best day"],
                      [worstDay ? journalMoney(worstDay.pnl) : "–", worstDay ? (jClosed.some((j) => jFees(j) !== 0) ? "Worst day (net), " : "Worst day, ") + fmtDay(worstDay.date) : "Worst day"],
                      [rated.length ? Math.round((followed / rated.length) * 100) + "%" : "–", "Rated 4–5 for following the plan"],
                    ].map(([title, detail]) => (
                      <div key={detail}>
                        <div className="font-bold">{title}</div>
                        <div className="text-sm text-muted">{detail}</div>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="mb-2 font-bold">{jClosed.some((j) => jFees(j) !== 0) ? "Equity curve (net of fees)" : "Equity curve"}</h3>
                  <LineChart points={equity} ceiling={eqMax} floor={eqMin} />
                </div>
                {bySetup.length ? (
                  <div>
                    <h3 className="mb-2 font-bold">{jClosed.some((j) => jFees(j) !== 0) ? "Net P&L by setup" : "P&L by setup"}</h3>
                    <PnlBars bars={bySetup.map((x) => ({ label: x.t + " (" + x.n + ")", value: x.pnl, display: journalMoney(x.pnl) }))} />
                  </div>
                ) : null}
                <div>
                  <h3 className="mb-2 font-bold">{jClosed.some((j) => jFees(j) !== 0) ? "Daily P&L (net of fees)" : "Daily P&L"}</h3>
                  <PnlCalendar days={jDays} />
                </div>
              </>
            )}
          </Section>
        </>
      ) : null}

      <Section id="summary" heading="Summary" collapsible>
        <dl className="grid gap-3 sm:grid-cols-2">
          {[
            ["Date", day.date],
            ["Last updated", day.updatedAt],
            ["Status", isEndOfDay(day) ? "End-of-day review" : day.status === "post-open" ? "Post-open update" : "Pre-open plan"],
            ["NQ", px(day.price) + " at " + day.priceAsOf + " (QQQ ≈ " + qqq(day.price) + ")"],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="tile-label">{label}</dt>
              <dd className="mt-1">{value}</dd>
            </div>
          ))}
        </dl>
        <p>{day.statusLine}</p>
        <p>{day.bias}</p>
        {day.context ? <p className="text-muted">{day.context}</p> : null}
      </Section>

      <Section id="game-plan" heading="Today's game plan" collapsible defaultOpen>
        <DataTable columns={[a.name, "NQ", "Points, $ on " + setupContracts(a, riskCap) + " MNQ, R"]} rows={setupRows(a, riskCap)} align={["start", "end", "start"]} />
        <p>{a.trigger}</p>
        {a.note ? <p>{a.note}</p> : null}
        <p>Why this setup: {day.aPlusWhy}</p>
        <p>What invalidates it: {day.aPlusInvalid}</p>
        {day.aPlusOutcome ? <p>Outcome: {day.aPlusOutcome}</p> : null}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {allSetups(day).map((s, i) => (
            <RRBar key={i} s={s} cap={riskCap} />
          ))}
        </div>
        {day.others.length ? (
          <DataTable
            columns={["Setup", "Trigger", "Entry", "Stop", "T1", "T2"]}
            align={["start", "start", "end", "end", "end", "end"]}
            rows={day.others.map((s) => [compactSetup(s, riskCap)[0] + (s.note ? " · " + s.note : ""), ...compactSetup(s, riskCap).slice(1)])}
          />
        ) : null}
        {day.noTradeZone ? <p>{day.noTradeZone}</p> : null}
        {day.bestCall ? (
          <div className="rounded-xl border border-line bg-soft px-4 py-3">
            <div className="tile-label">Best call</div>
            <p className="mt-1">{day.bestCall}</p>
          </div>
        ) : null}
        {day.keyTimes.length ? (
          <DataTable columns={["Time", "Event"]} rows={day.keyTimes.map((k) => [k.time, k.event])} />
        ) : null}
        <p className="text-sm text-muted">{"Dollar figures for planned setups use 2 MNQ ($4 per point), or 1 MNQ ($2 per point) when 2 MNQ would exceed the current risk cap of about $" + riskCap + ". Fees are about $1.82 per MNQ round trip and are not included."}</p>
      </Section>

      <Section
        id="levels"
        heading="Support and resistance"
        caption="Red: resistance and stops. Green: support and targets. Blue: entries. Dashed: setup levels. Grey band: no-trade zone."
        collapsible
        defaultOpen
      >
        <PriceLadder day={day} marks={marks} />
        <DataTable
          columns={["Level", "NQ", "QQQ ≈", "Why it matters", "What to watch"]}
          align={["start", "end", "end", "start", "start"]}
          rows={[...day.levels]
            .sort((x, y) => (y.high ?? y.price) - (x.high ?? x.price))
            .map((l) => [
              l.label,
              l.high !== undefined ? px(l.price) + "–" + px(l.high) : px(l.price),
              l.high !== undefined ? qqq(l.price) + "–" + qqq(l.high) : qqq(l.price),
              l.why,
              l.watch,
            ])}
        />
      </Section>

      {day.trends.length ? (
        <Section id="trend" heading="Trend context" collapsible>
          <div className="space-y-3">
            {day.trends.map((t) => (
              <div key={t.frame} className="rounded-xl border border-line px-4 py-3">
                <div className="tile-label">{t.frame}</div>
                <div className="font-bold">{t.bias}</div>
                <p className="text-sm text-muted">{t.note}</p>
              </div>
            ))}
          </div>
        </Section>
      ) : null}

      {day.checklist.clues.length ? (
        <Section
          id="checklist"
          heading="Trend-or-chop checklist"
          caption='From an edgeful study of 2026 NQ regular sessions (255 sessions). The IB is the 8:30–9:30 AM CT initial balance.'
          collapsible
        >
          <div className="space-y-3">
            {day.checklist.clues.map((c) => (
              <div key={c.clue} className="rounded-xl border border-line px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold">{c.clue}</div>
                  <Badge
                    text={c.status === "met" ? "Met" : c.status === "not met" ? "Not met" : "Pending"}
                    tone={c.status === "not met" ? "warn" : c.status === "met" ? "up" : "muted"}
                  />
                </div>
                <p className="mt-1 text-sm text-muted">{c.reading}</p>
                <p className="mt-1 text-sm">{c.lean}</p>
              </div>
            ))}
          </div>
          <dl className="grid gap-3 sm:grid-cols-2">
            <div>
              <dt className="tile-label">Lean</dt>
              <dd>{day.checklist.lean}</dd>
            </div>
            {day.checklist.actual ? (
              <div>
                <dt className="tile-label">Actual</dt>
                <dd>{day.checklist.actual}</dd>
              </div>
            ) : null}
          </dl>
          <p>How to use it: this is a filter, not a signal. On a likely trend day, trade with the IB break and don&apos;t fade it. On a chop day, be pickier or sit out.</p>
          <p className="text-muted">
            Caveats: one year of data, some small buckets, and a loose definition of a &quot;trend day&quot; (a one-tick poke past one IB side counts). The
            &quot;never returns to VWAP&quot; clue is hindsight, so it is left out.
          </p>
        </Section>
      ) : null}

      {po ? (
        <Section id="post-open" heading="Post-open update" caption={"As of " + po.asOf} collapsible defaultOpen>
          <dl className="grid gap-3 sm:grid-cols-2">
            <div>
              <dt className="tile-label">A+ status</dt>
              <dd>
                <Badge
                  text={po.aPlusStatus}
                  tone={po.aPlusStatus === "dead" ? "down" : po.aPlusStatus === "triggered" ? "up" : "entry"}
                />
              </dd>
            </div>
            <div>
              <dt className="tile-label">Opening range</dt>
              <dd>
                {px(po.openingRange.low)}–{px(po.openingRange.high)}
              </dd>
            </div>
            {po.ibHigh !== null && po.ibLow !== null ? (
              <div>
                <dt className="tile-label">IB high / low</dt>
                <dd>
                  {px(po.ibHigh)} / {px(po.ibLow)}
                </dd>
              </div>
            ) : null}
            <div>
              <dt className="tile-label">Session high / low</dt>
              <dd>
                {px(po.sessionHigh)} / {px(po.sessionLow)}
              </dd>
            </div>
            {po.vwap !== null ? (
              <div>
                <dt className="tile-label">VWAP</dt>
                <dd>about {px(po.vwap)}</dd>
              </div>
            ) : null}
          </dl>
          <p>{po.aPlusNote}</p>
          {po.ibNote ? <p>{po.ibNote}</p> : null}
          {po.moved.length ? (
            <ul className="list-disc space-y-1 pl-5">
              {po.moved.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : null}
          {po.betterSetup ? (
            <>
              <p>{po.betterSetupNote}</p>
              <DataTable
                columns={["Setup", "Trigger", "Entry", "Stop", "T1", "T2"]}
                align={["start", "start", "end", "end", "end", "end"]}
                rows={[[compactSetup(po.betterSetup, riskCap)[0] + (po.betterSetup.note ? " · " + po.betterSetup.note : ""), ...compactSetup(po.betterSetup, riskCap).slice(1)]]}
              />
            </>
          ) : null}
          {po.bestCall ? <p>Best call: {po.bestCall}</p> : null}
        </Section>
      ) : null}

      {day.watch.length ? (
        <Section id="watch" heading="What to look for today" collapsible defaultOpen>
          <ol className="list-decimal space-y-2 pl-5">
            {day.watch.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
        </Section>
      ) : null}

      {day.chart.src ? (
        <Section id="chart" heading="Chart">
          <Image src={day.chart.src} alt={day.chart.alt} width={1920} height={1072} className="h-auto w-full rounded-xl border border-line" />
          <p className="text-sm text-muted">{day.chart.caption}</p>
        </Section>
      ) : null}

      {!archive && log.length ? (
        <Section id="log" heading="Setup log">
          <LogMarkers log={log} />
          {planCurve.length > 1 ? (
            <LineChart points={planCurve} ceiling={planMax} floor={planMin} caption="Plan setups, not real trades" />
          ) : null}
          <p>The curve shows the hypothetical cumulative result of the plan&apos;s setups on 2 MNQ. These are plan setups, not real trades.</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <div className="font-bold">{filled.length ? Math.round((wins / filled.length) * 100) + "%" : "–"}</div>
              <div className="text-sm text-muted">
                Win rate of filled setups ({wins} of {filled.length})
              </div>
            </div>
            <div>
              <div className="font-bold">{usd(net)}</div>
              <div className="text-sm text-muted">Net on 2 MNQ across filled setups</div>
            </div>
            <div>
              <div className="font-bold">{String(log.length - filled.length)}</div>
              <div className="text-sm text-muted">Setups that didn&apos;t fill</div>
            </div>
          </div>
          <DataTable
            columns={["Date", "Setup", "Entry", "Stop", "Result", "$ on 2 MNQ", "Lean vs actual"]}
            align={["start", "start", "end", "end", "start", "end", "start"]}
            rows={log.map((r) => {
              const d = dollarsOfLog(r);
              return [
                r.date,
                r.setup,
                px(r.entry),
                px(r.stop),
                r.result,
                d === null ? "No fill" : usd(d),
                r.lean || r.actual ? (r.lean || "–") + " vs " + (r.actual || "–") : "–",
              ];
            })}
          />
          <p className="text-sm text-muted">
            Conditional results are counted as recorded: the Dec 28 loss assumes a resting order, and the Dec 30 A+ loss assumes the entry after 8:50 AM CT.
          </p>
        </Section>
      ) : null}

      <Section id="rules" heading="Rules reminder" collapsible>
        <ul className="list-disc space-y-1 pl-5">
          {RULES.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
        <p className="text-muted">{DISCLAIMER}</p>
      </Section>
    </div>
  );
}
