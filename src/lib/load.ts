import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import {
  daySchema,
  formatZodError,
  journalSchema,
  logSchema,
  type DataIssue,
  type Day,
  type JournalEntry,
  type LogRow,
} from "./schema";

const DATA_DIR = path.join(process.cwd(), "data");
const ARCHIVE_DIR = path.join(DATA_DIR, "archive");

export type LoadResult<T> = { ok: true; data: T } | { ok: false; issues: DataIssue[] };

async function readJsonFile(filePath: string, fileLabel: string): Promise<LoadResult<unknown>> {
  try {
    const raw = await readFile(filePath, "utf8");
    try {
      return { ok: true, data: JSON.parse(raw) as unknown };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Invalid JSON";
      return { ok: false, issues: [{ file: fileLabel, message: `Could not parse JSON: ${message}` }] };
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not read file";
    return { ok: false, issues: [{ file: fileLabel, message }] };
  }
}

function validate<T>(file: string, schema: { safeParse: (data: unknown) => { success: true; data: T } | { success: false; error: import("zod").ZodError } }, data: unknown): LoadResult<T> {
  const parsed = schema.safeParse(data);
  if (!parsed.success) return { ok: false, issues: [formatZodError(file, parsed.error)] };
  return { ok: true, data: parsed.data };
}

export async function loadDayFile(filePath: string, fileLabel: string): Promise<LoadResult<Day>> {
  const json = await readJsonFile(filePath, fileLabel);
  if (!json.ok) return json;
  return validate(fileLabel, daySchema, json.data);
}

export async function loadDay(): Promise<LoadResult<Day>> {
  return loadDayFile(path.join(DATA_DIR, "day.json"), "data/day.json");
}

export async function loadLog(): Promise<LoadResult<LogRow[]>> {
  const json = await readJsonFile(path.join(DATA_DIR, "log.json"), "data/log.json");
  if (!json.ok) return json;
  return validate("data/log.json", logSchema, json.data);
}

export async function loadJournal(): Promise<LoadResult<JournalEntry[]>> {
  const json = await readJsonFile(path.join(DATA_DIR, "journal.json"), "data/journal.json");
  if (!json.ok) return json;
  return validate("data/journal.json", journalSchema, json.data);
}

export async function listArchiveDates(): Promise<string[]> {
  try {
    const names = await readdir(ARCHIVE_DIR);
    return names
      .filter((name) => /^\d{4}-\d{2}-\d{2}\.json$/.test(name))
      .map((name) => name.replace(/\.json$/, ""))
      .sort()
      .reverse();
  } catch {
    return [];
  }
}

export async function loadArchiveDay(date: string): Promise<LoadResult<Day>> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { ok: false, issues: [{ file: `data/archive/${date}.json`, message: "Archive dates must be YYYY-MM-DD." }] };
  }
  return loadDayFile(path.join(ARCHIVE_DIR, `${date}.json`), `data/archive/${date}.json`);
}

export type DeskData = {
  day: Day;
  log: LogRow[];
  journal: JournalEntry[];
};

export async function loadDesk(): Promise<LoadResult<DeskData>> {
  const [day, log, journal] = await Promise.all([loadDay(), loadLog(), loadJournal()]);
  const issues = [
    ...(day.ok ? [] : day.issues),
    ...(log.ok ? [] : log.issues),
    ...(journal.ok ? [] : journal.issues),
  ];
  if (issues.length || !day.ok || !log.ok || !journal.ok) {
    return { ok: false, issues };
  }
  return { ok: true, data: { day: day.data, log: log.data, journal: journal.data } };
}
