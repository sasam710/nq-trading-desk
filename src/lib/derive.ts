import {
  DOLLARS_PER_POINT,
  EVAL_FLOOR,
  EVAL_SINCE,
  EVAL_START,
  firstSentence,
  logDate,
  px,
  usd,
} from "./format";
import type { Day, JournalEntry, LogRow, Setup } from "./schema";

export type BiasDir = "up" | "down" | "sideways";
export type APlusState = "pending" | "triggered" | "dead" | "won" | "lost";
export type LeanKind = "up" | "chop" | "down" | "pending";
export type LineTone = "resistance" | "support" | "entry" | "stop" | "target" | "now" | "neutral";

export function biasDir(day: Day): { dir: BiasDir; word: string } {
  let w: string = day.biasWord ?? "";
  if (!w) {
    const last = day.trends.length ? day.trends[day.trends.length - 1] : null;
    const src = (day.postOpen && last ? last.bias + " " + last.note + " " : "") + day.bias;
    const bear = src.search(/bearish/i);
    const bull = src.search(/bullish/i);
    if (day.postOpen && last && /bearish|bullish/i.test(last.bias + " " + last.note)) {
      w = /bearish/i.test(last.bias + " " + last.note) ? "bearish" : "bullish";
    } else if (bear >= 0 && (bull < 0 || bear < bull)) w = "bearish";
    else if (bull >= 0) w = "bullish";
    else w = "neutral";
  }
  if (w === "bearish") return { dir: "down", word: "Bearish" };
  if (w === "bullish") return { dir: "up", word: "Bullish" };
  return { dir: "sideways", word: "Neutral" };
}

export function prevClose(day: Day): { value: number; label: string } | null {
  if (day.prevClose !== undefined) return { value: day.prevClose, label: "prior close" };
  const level = day.levels.find((x) => /close/i.test(x.label));
  return level ? { value: level.price, label: level.label } : null;
}

export function aPlusState(day: Day, log: LogRow[]): APlusState {
  if (day.aPlusResult) return day.aPlusResult;
  const d = logDate(day.date);
  const row = log.find((r) => r.date === d && /a\+/i.test(r.setup) && r.entry === day.aPlus.entry);
  if (row && row.outcome === "win") return "won";
  if (row && row.outcome === "loss") return "lost";
  const po = day.postOpen;
  if (po) {
    if (po.aPlusStatus === "dead") return "dead";
    if (po.aPlusStatus === "triggered") return "triggered";
  }
  return "pending";
}

export function leanKind(day: Day): LeanKind {
  const l = day.checklist.lean.toLowerCase();
  if (!l || /pending/.test(l)) return "pending";
  if (/chop|range/.test(l)) return "chop";
  if (/down|bear/.test(l)) return "down";
  if (/up|bull/.test(l)) return "up";
  return "chop";
}

export function bestCallLine(day: Day) {
  if (day.bestCallShort) return day.bestCallShort;
  const po = day.postOpen;
  if (po && po.bestCall) return firstSentence(po.bestCall);
  return day.bestCall ? firstSentence(day.bestCall) : "";
}

export function nextKeyTime(day: Day) {
  if (day.nextKeyTime) return day.nextKeyTime;
  const k = day.keyTimes.find((x) => /fomc|flat/i.test(x.event)) ?? day.keyTimes[day.keyTimes.length - 1];
  return k ? k.time + " · " + k.event : "";
}

export function noTradeBounds(day: Day): { low: number; high: number } | null {
  const m = day.noTradeZone.match(/(\d{2},\d{3}(?:\.\d+)?)\s*[–-]\s*(\d{2},\d{3}(?:\.\d+)?)/);
  if (!m) return null;
  const a = Number(m[1].replace(/,/g, ""));
  const b = Number(m[2].replace(/,/g, ""));
  return { low: Math.min(a, b), high: Math.max(a, b) };
}

export const dollarsOfLog = (r: LogRow) =>
  r.exit === null ? null : (r.side === "long" ? r.exit - r.entry : r.entry - r.exit) * DOLLARS_PER_POINT;

export const perPoint = (j: JournalEntry) => (j.instrument === "NQ" ? 20 : 2) * j.contracts;

export const jPoints = (j: JournalEntry) =>
  j.pnlOverride !== undefined || j.exit === null || j.entry === null ? null : j.side === "long" ? j.exit - j.entry : j.entry - j.exit;
export const jGross = (j: JournalEntry) => {
  if (j.pnlOverride !== undefined) return j.pnlOverride;
  const p = jPoints(j);
  return p === null ? null : p * perPoint(j);
};
export const jDollars = (j: JournalEntry) => {
  if (j.pnlOverride !== undefined) return j.pnlOverride;
  const g = jGross(j);
  return g === null ? null : Math.round((g - (j.fees ?? 0)) * 100) / 100;
};
export const jR = (j: JournalEntry) => {
  const p = jPoints(j);
  if (p === null || j.entry === null || j.stop === null) return null;
  const risk = Math.abs(j.entry - j.stop);
  return risk === 0 ? null : p / risk;
};
export const jIsClosed = (j: JournalEntry) => j.exit !== null || j.pnlOverride !== undefined;
export const jSize = (j: JournalEntry) => j.pnlOverride !== undefined ? j.contracts + " " + j.instrument + " total" : j.contracts + " " + j.instrument;
export const jPrice = (n: number, time: string) => px(n) + (time ? " · " + time : "");
export const jEntryText = (j: JournalEntry) => j.entry === null ? "–" + (j.entryTime ? " · " + j.entryTime : "") : jPrice(j.entry, j.entryTime);
export const jExitText = (j: JournalEntry) => j.exit !== null ? jPrice(j.exit, j.exitTime) : j.pnlOverride !== undefined ? "–" + (j.exitTime ? " · " + j.exitTime : "") : "Open";
export const signedMoney = (n: number) => (n < 0 ? "−$" : "$") + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(Math.round(n * 100) / 100) ? 0 : 2, maximumFractionDigits: 2 });
export const journalMoney = (n: number) => (Math.abs(n) < 0.005 ? "$0" : (n < 0 ? "−$" : "+$") + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(Math.round(n * 100) / 100) ? 0 : 2, maximumFractionDigits: 2 }));
export const signedPnl = (j: JournalEntry) => {
  const d = jDollars(j);
  return d === null ? "–" : journalMoney(d);
};
export const jFees = (j: JournalEntry) => j.pnlOverride === undefined ? j.fees ?? 0 : 0;
export const journalFeeText = (js: JournalEntry[]) => {
  const closed = js.filter((j) => jIsClosed(j));
  const fees = closed.reduce((s, j) => s + jFees(j), 0);
  const net = closed.reduce((s, j) => s + (jDollars(j) ?? 0), 0);
  const missing = closed.filter((j) => j.pnlOverride === undefined && j.fees === undefined).length;
  const dec31 = closed.some((j) => j.date === "2026-12-31" && j.fees !== undefined);
  const fmt = (n: number) => (n < 0 ? "−$" : "+$") + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const abs = (n: number) => "$" + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return "All journal P&L is net where fees are recorded. Gross " + fmt(net + fees) + " · fees and adjustments " + (fees < 0 ? "+" : "−") + abs(fees) + " · net " + fmt(net) + "." +
    (dec31 ? " Dec 31: the Tradovate fills give +$205.50 gross; the $131.60 difference from the account's +$73.90 is allocated evenly at $1.88 per contract (70 contracts)." : "") +
    (missing ? " " + missing + (missing === 1 ? " trade has" : " trades have") + " no recorded fees." : "");
};
export const journalGroups = (js: JournalEntry[]) => {
  const types = ["A+", "B", "C", "other"] as const;
  const keys: { key: string; type: string }[] = [];
  const keyOf = (j: JournalEntry) => j.setupType === "other" && j.setupName ? "other · " + j.setupName : j.setupType;
  for (const t of types) for (const j of js) {
    if (j.setupType === t && !keys.some((k) => k.key === keyOf(j))) keys.push({ key: keyOf(j), type: t });
  }
  return keys.map(({ key }) => {
    const xs = js.filter((j) => keyOf(j) === key);
    return { t: key, n: xs.length, pnl: xs.reduce((s, j) => s + (jDollars(j) ?? 0), 0) };
  });
};
export const journalWinText = (js: JournalEntry[]) => {
  let wins = 0, losses = 0, flat = 0, gw = 0, gl = 0, gf = 0;
  for (const j of js) {
    const d = jDollars(j) ?? 0;
    if (d > 0) wins++; else if (d < 0) losses++; else flat++;
    const g = jGross(j) ?? 0;
    if (g > 1e-8) gw++; else if (g < -1e-8) gl++; else gf++;
  }
  const count = (w: number, l: number, f: number) => w + (w === 1 ? " win · " : " wins · ") + l + (l === 1 ? " loss" : " losses") + (f ? " · " + f + (f === 1 ? " scratch" : " scratches") : "");
  return { main: count(wins, losses, flat), gross: js.some((j) => jFees(j) !== 0) ? "Before fees: " + count(gw, gl, gf) : "" };
};

export type DayPnl = { date: string; pnl: number; trades: number; fees?: number };

export function journalDays(journal: JournalEntry[]): DayPnl[] {
  const map = new Map<string, DayPnl>();
  journal
    .filter((j) => jIsClosed(j))
    .forEach((j) => {
      const d = map.get(j.date) ?? { date: j.date, pnl: 0, trades: 0 };
      d.pnl = Math.round((d.pnl + (jDollars(j) ?? 0)) * 100) / 100;
      d.fees = Math.round(((d.fees ?? 0) + jFees(j)) * 100) / 100;
      d.trades += 1;
      map.set(j.date, d);
    });
  return [...map.values()].sort((x, y) => x.date.localeCompare(y.date));
}

export function evalStats(journal: JournalEntry[]) {
  const current = journal.filter((j) => j.date >= EVAL_SINCE);
  const days = journalDays(current);
  const closed = current.filter((j) => jIsClosed(j));
  const total = Math.round(closed.reduce((s, j) => s + (jDollars(j) ?? 0), 0) * 100) / 100;
  // Static drawdown: the floor stays at $24,000.
  const bal = EVAL_START + total;
  const floor = EVAL_FLOOR;
  const buffer = bal - floor;
  return { days, closed, total, bal, floor, buffer };
}

export type LadderMark = {
  price: number;
  high?: number;
  label: string;
  group: "level" | "setup" | "now";
  tone?: LineTone;
};

export type SnapLine = {
  price: number;
  high?: number;
  label: string;
  tone: LineTone;
  strong?: boolean;
};

export function ladderMarks(day: Day): LadderMark[] {
  const po = day.postOpen;
  const marks: LadderMark[] = day.levels.map((l) => ({
    price: l.price,
    high: l.high,
    label: l.label,
    group: "level",
    tone: l.kind === "pivot" ? "neutral" : l.kind,
  }));
  const a = day.aPlus;
  const aTag = po ? " (morning)" : "";
  marks.push(
    { price: a.entry, label: "A+ " + a.side + " entry" + aTag, group: "setup", tone: "entry" },
    { price: a.stop, label: "A+ stop" + aTag, group: "setup", tone: "stop" },
    { price: a.t1, label: "A+ T1" + aTag, group: "setup", tone: "target" },
    { price: a.t2, label: "A+ T2" + aTag, group: "setup", tone: "target" },
  );
  if (po && po.betterSetup) {
    const b = po.betterSetup;
    marks.push(
      { price: b.entry, label: b.name + " entry", group: "setup", tone: "entry" },
      { price: b.stop, label: b.name + " stop", group: "setup", tone: "stop" },
      { price: b.t1, label: b.name + " T1", group: "setup", tone: "target" },
      { price: b.t2, label: b.name + " T2", group: "setup", tone: "target" },
    );
  }
  marks.push({ price: day.price, label: "NQ now, " + day.priceAsOf, group: "now", tone: "now" });
  return marks;
}

export function snapshotLines(day: Day, tag: string): SnapLine[] {
  const a = day.aPlus;
  const po = day.postOpen;
  const snap: SnapLine[] = [
    { price: a.t2, label: tag + " A+ T2", tone: "target" },
    { price: a.t1, label: tag + " A+ T1", tone: "target" },
    { price: a.entry, label: tag + " A+ entry", tone: "entry" },
    { price: a.stop, label: tag + " A+ stop", tone: "stop" },
  ];
  if (po && po.ibHigh !== null) snap.push({ price: po.ibHigh, label: tag + " IB high", tone: "resistance" });
  if (po && po.ibLow !== null) snap.push({ price: po.ibLow, label: tag + " IB low", tone: "support" });
  const res = day.levels
    .filter((l) => l.kind === "resistance" && l.price > day.price)
    .sort((x, y) => x.price - y.price)[0];
  const sup = day.levels
    .filter((l) => l.kind === "support" && (l.high ?? l.price) < day.price)
    .sort((x, y) => (y.high ?? y.price) - (x.high ?? x.price))[0];
  if (res) snap.push({ price: res.price, high: res.high, label: res.label, tone: "resistance" });
  if (sup) snap.push({ price: sup.price, high: sup.high, label: sup.label, tone: "support" });
  snap.push({ price: day.price, label: "NQ now", tone: "now", strong: true });
  return snap;
}

export function allSetups(day: Day): Setup[] {
  const po = day.postOpen;
  return [day.aPlus, ...day.others, ...(po && po.betterSetup ? [po.betterSetup] : [])];
}

export function isEndOfDay(day: Day): boolean {
  if (day.status === "pre-open") return false;
  return day.status === "end-of-day" || /^(end[- ]of[- ]day|day review|daily review|wrap[- ]up)\b/i.test(day.statusLine.trim());
}

export function glanceSetup(day: Day, log: LogRow[]) {
  const po = day.postOpen;
  const a = day.aPlus;
  const today = log.filter((r) => r.date === logDate(day.date));
  const findRow = (s: Setup) =>
    today.find((r) => r.side === s.side && r.entry === s.entry && r.stop === s.stop) ??
    today.find((r) => r.side === s.side && r.entry === s.entry);
  const short = (text: string, max: number = 140) => {
    const t = text.trim();
    if (t.length <= max) return t;
    const cut = t.slice(0, max);
    const space = cut.lastIndexOf(" ");
    return (space > 0 ? cut.slice(0, space) : cut).replace(/[,;:\s]+$/, "") + "…";
  };
  const summarize = (s: Setup, text: string, fallback: string) => {
    const row = findRow(s);
    const source = text.trim();
    const clauses = source.split(/;|\.\s+/);
    if (row) {
      if (row.outcome === "no fill") return "no fill";
      if (row.outcome === "loss") {
        const clause = clauses.find((c) => /\bstop(?:ped)?\b/i.test(c) && /\b\d{1,2}:\d{2}\b/.test(c));
        const time = clause?.match(/\b\d{1,2}:\d{2}\b/)?.[0];
        const amount = source.match(/[−-]\$\d[\d,]*(?:\.\d+)?/)?.[0];
        const d = row.exit === null ? null : (row.side === "long" ? row.exit - row.entry : row.entry - row.exit) * DOLLARS_PER_POINT;
        const value = amount ? amount + (/on 2 MNQ/i.test(source) ? " on 2 MNQ" : "") : d === null ? "" : usd(d) + " on 2 MNQ";
        return "stopped" + (time ? " at " + time : "") + (value ? " (" + value + ")" : "");
      }
      const d = row.exit === null ? null : (row.side === "long" ? row.exit - row.entry : row.entry - row.exit) * DOLLARS_PER_POINT;
      return "won" + (d === null ? "" : " (" + usd(d) + " on 2 MNQ)");
    }
    if (source) return short(source);
    return fallback;
  };
  const state = aPlusState(day, log);
  const morning = "Morning A+ " + px(a.entry) + ": " + summarize(a, day.aPlusOutcome, po?.aPlusStatus ?? state);

  let mode: "morning" | "live" | "none" | "review" = "morning";
  const latest = (po?.bestCall || day.bestCall || "").trim();
  const finished = state === "dead" || state === "lost" || state === "won" || po?.aPlusStatus === "dead";
  if (day.status !== "pre-open") {
    if (isEndOfDay(day)) mode = "review";
    else if (po?.betterSetup) mode = "live";
    else if (finished || /^(best call is\s*)?no[ -]trade\b/i.test(latest)) mode = "none";
  }

  const cleanTime = (t: string) => t.replace(/\s*(AM|PM)\b/ig, "").replace(/\s*CT\b/ig, "").trim();
  let given = "";
  if (po?.betterSetup) {
    if (po.betterSetupAsOf) given = cleanTime(po.betterSetupAsOf);
    else {
      const run = (po.betterSetup.name + " | " + day.statusLine).toLowerCase();
      if (/^midday|^11:00/.test(run) || /\|\s*11:00\s*(am)?\s*(ct)?\s*(midday|check)/.test(run)) given = "11:00";
      else if (/^post-open|^9:30/.test(run)) given = "9:30";
      else {
        const m = po.asOf.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
        if (m) {
          let h = Number(m[1]);
          if ((m[3] ?? "").toUpperCase() === "PM" && h < 12) h += 12;
          given = h >= 11 ? "11:00" : "9:30";
        } else given = cleanTime(po.asOf);
      }
    }
  }

  const review: { name: string; entry: number; outcome: string }[] = [];
  if (mode === "review") {
    const used = new Set<LogRow>();
    const setups = [a, ...day.others, ...(po?.betterSetup ? [po.betterSetup] : [])];
    setups.forEach((s, i) => {
      const row = findRow(s);
      if (row) used.add(row);
      let outcome = "";
      if (row) outcome = summarize(s, row.result, row.outcome);
      else if (i === 0) outcome = summarize(s, day.aPlusOutcome, po?.aPlusStatus ?? state);
      else outcome = "outcome not recorded in the setup log";
      review.push({ name: (i === 0 ? "Morning " : "") + s.name, entry: s.entry, outcome: outcome });
    });
    today.filter((r) => !used.has(r)).forEach((r) => {
      const fake: Setup = { name: r.setup, side: r.side, trigger: "", entry: r.entry, stop: r.stop, t1: r.entry, t2: r.entry, note: "" };
      review.push({ name: r.setup, entry: r.entry, outcome: summarize(fake, r.result, r.outcome) });
    });
  }
  return {
    mode,
    live: po?.betterSetup ?? null,
    label: "Live setup" + (given ? ", from the " + given + " check" : ""),
    morning,
    bestCall: latest || day.bestCall,
    review,
  };
}
