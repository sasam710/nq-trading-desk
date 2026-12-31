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
export const jDollars = (j: JournalEntry) => {
  if (j.pnlOverride !== undefined) return j.pnlOverride;
  const p = jPoints(j);
  return p === null ? null : p * perPoint(j);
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
export const signedPnl = (j: JournalEntry) => {
  const d = jDollars(j);
  return d === null ? "–" : j.pnlOverride !== undefined ? (d < 0 ? "−$" : "+$") + Math.abs(d).toFixed(2) : usd(d);
};

export type DayPnl = { date: string; pnl: number; trades: number };

export function journalDays(journal: JournalEntry[]): DayPnl[] {
  const map = new Map<string, DayPnl>();
  journal
    .filter((j) => jIsClosed(j))
    .forEach((j) => {
      const d = map.get(j.date) ?? { date: j.date, pnl: 0, trades: 0 };
      d.pnl += jDollars(j) ?? 0;
      d.trades += 1;
      map.set(j.date, d);
    });
  return [...map.values()].sort((x, y) => x.date.localeCompare(y.date));
}

export function evalStats(journal: JournalEntry[]) {
  const current = journal.filter((j) => j.date >= EVAL_SINCE);
  const days = journalDays(current);
  const closed = current.filter((j) => jIsClosed(j));
  // The gains from these two Dec 31 platform tests were given back by later
  // test trades whose details weren't logged. Both remain visible in the journal.
  const offsetTests = ["2026-12-31-1", "2026-12-31-2"];
  const total = closed.filter((j) => !offsetTests.includes(j.id)).reduce((s, j) => s + (jDollars(j) ?? 0), 0);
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
