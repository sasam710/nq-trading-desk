import { z } from "zod";

export const sideSchema = z.enum(["long", "short"]);

export const setupSchema = z.object({
  name: z.string(),
  side: sideSchema,
  trigger: z.string(),
  entry: z.number(),
  stop: z.number(),
  t1: z.number(),
  t2: z.number(),
  note: z.string(),
});

export const levelSchema = z.object({
  price: z.number(),
  high: z.number().optional(),
  label: z.string(),
  kind: z.enum(["resistance", "support", "pivot"]),
  why: z.string(),
  watch: z.string(),
});

export const clueSchema = z.object({
  clue: z.string(),
  reading: z.string(),
  status: z.enum(["met", "not met", "pending"]),
  lean: z.string(),
});

export const postOpenSchema = z.object({
  asOf: z.string(),
  aPlusStatus: z.enum(["triggered", "valid", "dead"]),
  aPlusNote: z.string(),
  openingRange: z.object({
    low: z.number(),
    high: z.number(),
  }),
  ibHigh: z.number().nullable(),
  ibLow: z.number().nullable(),
  ibNote: z.string(),
  sessionHigh: z.number(),
  sessionLow: z.number(),
  vwap: z.number().nullable(),
  moved: z.array(z.string()),
  betterSetup: setupSchema.nullable(),
  betterSetupAsOf: z.string().optional(),
  betterSetupNote: z.string(),
  bestCall: z.string(),
});

export const snapshotSetupSchema = z.object({
  name: z.string(),
  side: sideSchema,
  trigger: z.string(),
  entry: z.number(),
  stop: z.number(),
  t1: z.number(),
  t2: z.number(),
  status: z.string(),
  contracts: z.number().positive(),
  note: z.string().optional(),
});

export const daySnapshotSchema = z.object({
  asOf: z.string(),
  statusLine: z.string(),
  bias: z.string(),
  lean: z.string(),
  setups: z.array(snapshotSetupSchema),
  earlierOutcomes: z.array(z.object({
    name: z.string(),
    status: z.string(),
    outcome: z.string(),
  })),
  levels: z.array(z.object({
    price: z.number(),
    high: z.number().optional(),
    label: z.string(),
    kind: z.enum(["resistance", "support", "pivot"]),
  })),
  bestCall: z.string(),
  chart: z.object({
    src: z.string(),
    alt: z.string(),
    caption: z.string(),
  }),
});

export type SnapshotSetup = z.infer<typeof snapshotSetupSchema>;

export const daySchema = z.object({
  snapshots: z.object({
    morning: daySnapshotSchema.nullish(),
    postOpen: daySnapshotSchema.nullish(),
    midday: daySnapshotSchema.nullish(),
    wrap: daySnapshotSchema.nullish(),
  }).optional(),
  date: z.string(),
  updatedAt: z.string(),
  status: z.enum(["pre-open", "post-open", "end-of-day"]),
  statusLine: z.string(),
  price: z.number(),
  priceAsOf: z.string(),
  bias: z.string(),
  context: z.string(),
  aPlus: setupSchema,
  aPlusWhy: z.string(),
  aPlusInvalid: z.string(),
  aPlusOutcome: z.string(),
  others: z.array(setupSchema),
  noTradeZone: z.string(),
  bestCall: z.string(),
  keyTimes: z.array(
    z.object({
      time: z.string(),
      event: z.string(),
    }),
  ),
  levels: z.array(levelSchema),
  trends: z.array(
    z.object({
      frame: z.string(),
      bias: z.string(),
      note: z.string(),
    }),
  ),
  checklist: z.object({
    clues: z.array(clueSchema),
    lean: z.string(),
    actual: z.string(),
  }),
  postOpen: postOpenSchema.nullable(),
  watch: z.array(z.string()),
  chart: z.object({
    src: z.string(),
    alt: z.string(),
    caption: z.string(),
  }),
  prevClose: z.number().optional(),
  biasWord: z.enum(["bullish", "bearish", "neutral"]).optional(),
  aPlusResult: z.enum(["pending", "triggered", "dead", "won", "lost"]).optional(),
  bestCallShort: z.string().optional(),
  nextKeyTime: z.string().optional(),
});

export const logRowSchema = z.object({
  date: z.string(),
  setup: z.string(),
  side: sideSchema,
  entry: z.number(),
  stop: z.number(),
  outcome: z.enum(["win", "loss", "no fill"]),
  exit: z.number().nullable(),
  result: z.string(),
  lean: z.string(),
  actual: z.string(),
});

export const logSchema = z.array(logRowSchema);

const journalEntryBaseSchema = z.object({
  id: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date must be YYYY-MM-DD"),
  setupType: z.enum(["A+", "B", "C", "other"]),
  setupName: z.string(),
  side: sideSchema,
  contracts: z.number().positive(),
  instrument: z.enum(["MNQ", "NQ"]),
  entryTime: z.string(),
  entry: z.number(),
  stop: z.number(),
  target: z.number().nullable(),
  exitTime: z.string(),
  exit: z.number().nullable(),
  notes: z.string(),
  planRating: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5), z.null()]),
});

const journalAggregateSchema = journalEntryBaseSchema.extend({
  side: z.literal("mixed"),
  entry: z.null(),
  stop: z.null(),
  exit: z.null(),
  pnlOverride: z.number(),
  fees: z.number().optional(),
});

export const journalEntrySchema = z.union([
  journalEntryBaseSchema.extend({ pnlOverride: z.never().optional(), fees: z.number().optional() }),
  journalAggregateSchema,
]);

export const journalSchema = z.array(journalEntrySchema);

export type Side = z.infer<typeof sideSchema>;
export type Setup = z.infer<typeof setupSchema>;
export type Level = z.infer<typeof levelSchema>;
export type Clue = z.infer<typeof clueSchema>;
export type PostOpen = z.infer<typeof postOpenSchema>;
export type Day = z.infer<typeof daySchema>;
export type LogRow = z.infer<typeof logRowSchema>;
export type JournalEntry = z.infer<typeof journalEntrySchema>;

export type DataIssue = {
  file: string;
  message: string;
};

export function formatZodError(file: string, error: z.ZodError): DataIssue {
  const details = error.issues
    .map((issue) => {
      const path = issue.path.length ? issue.path.join(".") : "(root)";
      return `${path}: ${issue.message}`;
    })
    .join("; ");
  return { file, message: details || error.message };
}
