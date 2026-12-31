import type { Setup } from "./schema";

export const DOLLARS_PER_POINT = 4; // 2 MNQ at $2 per point each; historical log baseline
export const QQQ_DIVISOR = 41.4;
export const EVAL_START = 25000;
export const EVAL_TARGET = 1500;
export const EVAL_DD = 1000;
export const EVAL_FLOOR = EVAL_START - EVAL_DD; // static $24,000; never moves up
export const EVAL_COST = 297;
export const EVAL_STEP_UP = 500;
export const EVAL_SINCE = "2026-12-31";

export function currentRiskCap(total: number) {
  return Math.min(250, total >= EVAL_STEP_UP ? 200 : 150);
}

export function setupContracts(s: Setup, cap: number) {
  return Math.abs(s.entry - s.stop) * 4 <= Math.min(cap, 250) ? 2 : 1;
}

export function setupSizeText(s: Setup, cap: number) {
  const n = setupContracts(s, cap);
  return n + " MNQ" + (Math.abs(s.entry - s.stop) * n * 2 > cap ? ", over cap — skip" : "");
}

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const px = (n: number) =>
  n.toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  });

export const usd = (n: number) => (n < 0 ? "−$" : "+$") + Math.abs(Math.round(n)).toLocaleString("en-US");

export const money0 = (n: number) => (n < 0 ? "−$" : "$") + Math.abs(Math.round(n)).toLocaleString("en-US");

export const qqq = (n: number) => (n / QQQ_DIVISOR).toFixed(1);

export const riskPts = (s: Setup) => Math.abs(s.entry - s.stop);

export const rewardPts = (s: Setup, t: number) => Math.abs(t - s.entry);

export const rMult = (s: Setup, t: number) => rewardPts(s, t) / riskPts(s);

export function rText(s: Setup, t: number) {
  const r = rMult(s, t);
  const rounded = Math.round(r * 10) / 10;
  if (Math.abs(r - rounded) < 0.005) return rounded.toFixed(1) + "R";
  const two = Math.round(r * 100) / 100;
  return (Math.abs(r - two) < 0.0005 ? "" : "about ") + two.toFixed(2).replace(/0$/, "") + "R";
}

export const ptsText = (n: number) => (Math.round(n * 100) / 100).toString() + " pts";

export function shortDate(date: string) {
  const m = date.match(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+(\d{1,2})/);
  if (!m) return "";
  return MONTHS.indexOf(m[1]) + 1 + "/" + m[2];
}

export function logDate(date: string) {
  const m = date.match(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+(\d{1,2})/);
  return m ? m[1] + " " + Number(m[2]) : "";
}

export function fmtDay(d: string) {
  const m = d.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? MONTHS[Number(m[2]) - 1] + " " + Number(m[3]) : d;
}

export function firstSentence(s: string) {
  const m = s.match(/^.*?[.!?](?=\s|$)/);
  return m ? m[0] : s;
}
