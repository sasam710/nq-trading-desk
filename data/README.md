# Data files

The desk is generated from JSON at build time. An automated assistant can update one file per commit; Vercel then rebuilds the site.

Do not put secrets in these files. Never invent placeholder numbers: leave optional strings empty, set `postOpen` to `null` before the open, set `chart.src` to `""` when there is no screenshot, and leave arrays empty to hide a block.

Dollar values, points, R multiples, and QQQ equivalents are computed in the app. Enter NQ prices only.

- 2 MNQ = $4 per point
- Current account: Tradeify Miami $25K evaluation (bought Dec 31, 2026, cost $297). Starting balance $25,000; profit target $1,500 (pass at $26,500); max drawdown $1,000 static (fail at $24,000; floor never moves up). No daily loss limit, no consistency rule, no minimum trading days. Max 20 micros; no minis.
- Platform: Tradovate, traded from TradingView (free Tradovate add-on). Fees about $1.82 per MNQ round trip ($3.64 on 2 MNQ).
- Planned setups use 2 MNQ unless that would exceed the current risk cap: about $150 per trade until the eval is $500 up, then about $200, never over $250. If 2 MNQ would exceed the cap, use 1 MNQ.
- Dec 31, 2026 contains 45 individual MNQH7 round trips from the complete Tradovate export (3 overnight platform tests and 42 practice scalps). All count toward eval P&L. Gross P&L is +$205.50; the $131.60 difference from the account's +$73.90 (equity $25,073.90) is allocated at $1.88 per contract across 70 contracts.
- The eval panel is derived from closed journal trades dated on or after 2026-12-31. Rule values live in `src/lib/format.ts`; displayed rules live in `src/lib/constants.ts`.
- MNQ = $2 per point, NQ = $20 per point, times `contracts`
- QQQ ≈ NQ ÷ 41.4

A file that fails JSON parsing or schema validation shows a clear error on the site instead of crashing.

## `data/day.json`

Self-contained plan for the current session. Archive copies use the same schema.

| Field | Type | Meaning |
| --- | --- | --- |
| `date` | string | Display date, e.g. `"Wednesday, Dec 30, 2026"` |
| `updatedAt` | string | Last update time, CT, e.g. `"9:50 AM CT"` |
| `status` | `"pre-open"` \| `"post-open"` \| `"end-of-day"` | Session status. The 3:15 PM wrap-up sets `"end-of-day"`. Fallback: a `statusLine` starting with "End-of-day", "Day review" or "Wrap-up" is also treated as end-of-day. |
| `statusLine` | string | One line describing the status |
| `price` | number | NQ price at the update |
| `priceAsOf` | string | Time of that price, CT |
| `bias` | string | One-sentence bias |
| `context` | string | Overnight/news line; `""` hides it |
| `aPlus` | Setup | The day's A+ setup |
| `aPlusWhy` | string | Why this setup |
| `aPlusInvalid` | string | What invalidates it |
| `aPlusOutcome` | string | What happened; `""` before the open |
| `others` | Setup[] | B/C setups |
| `noTradeZone` | string | No-trade zone and time filters. A range like `28,130–28,195` shades the snapshot ladder |
| `bestCall` | string | Current recommendation; `""` hides it |
| `keyTimes` | `{ time, event }[]` | Session clock |
| `levels` | Level[] | Support/resistance ladder and table |
| `trends` | `{ frame, bias, note }[]` | Higher-timeframe context |
| `checklist` | `{ clues, lean, actual }` | Trend-or-chop checklist |
| `postOpen` | PostOpen \| `null` | `null` before 9:30 / before the update |
| `watch` | string[] | Numbered "what to look for" list |
| `chart.src` | string | Public path, e.g. `"/charts/nq-2026-12-30.png"`; `""` hides the chart |
| `chart.alt` | string | Image alt text |
| `chart.caption` | string | Caption under the full chart |
| `prevClose` | number, optional | Prior regular-session close. Fallback: a level whose label contains `"close"` |
| `biasWord` | `"bullish"` \| `"bearish"` \| `"neutral"`, optional | Bias-tile arrow. Fallback: last trend row after the open, else the bias sentence |
| `aPlusResult` | `"pending"` \| `"triggered"` \| `"dead"` \| `"won"` \| `"lost"`, optional | A+ badge. Fallback: today's A+ row in `log.json`, else `postOpen.aPlusStatus` |
| `bestCallShort` | string, optional | Bold line on the Best call strip. Fallback: first sentence of `postOpen.bestCall`, else `bestCall` |
| `nextKeyTime` | string, optional | Next key time on the Best call strip. Fallback: the `keyTimes` entry mentioning FOMC or `"flat"`, else the last entry |

### Setup

```json
{
  "name": "A+ long: pullback to support",
  "side": "long",
  "trigger": "After 8:50 AM CT, buy a dip into the 1-hour EMAs and 4-hour low that holds.",
  "entry": 28105,
  "stop": 28050,
  "t1": 28160,
  "t2": 28210,
  "note": "The full 2R target would be 28,215, just above Tuesday's high."
}
```

| Field | Type | Meaning |
| --- | --- | --- |
| `name` | string | Setup name |
| `side` | `"long"` \| `"short"` | Direction |
| `trigger` | string | Entry condition |
| `entry` | number | NQ entry |
| `stop` | number | NQ stop |
| `t1` | number | First target |
| `t2` | number | Second target |
| `note` | string | Extra note; may be `""` |

### Level

```json
{
  "price": 28087,
  "high": 28128,
  "label": "1-hour EMAs and 4-hour low",
  "kind": "resistance",
  "why": "Morning support for the A+ long.",
  "watch": "Now overhead. Watch for rejection if price rallies back."
}
```

| Field | Type | Meaning |
| --- | --- | --- |
| `price` | number | NQ price, or the low of a zone |
| `high` | number, optional | Zone high. Omit for a single price |
| `label` | string | Level name |
| `kind` | `"resistance"` \| `"support"` \| `"pivot"` | Relative to the current price |
| `why` | string | Why it matters |
| `watch` | string | What to watch |

A+ and post-open setup prices are added to the full ladder automatically.

### Clue

| Field | Type | Meaning |
| --- | --- | --- |
| `clue` | string | Checklist item |
| `reading` | string | What the tape showed, including the edgeful stat |
| `status` | `"met"` \| `"not met"` \| `"pending"` | Whether the clue is in |
| `lean` | string | What the clue leans toward |

`checklist.lean` is the day's lean, e.g. `"Trend day down"`. `checklist.actual` is what the day did; `""` if unknown.

### PostOpen

| Field | Type | Meaning |
| --- | --- | --- |
| `asOf` | string | Update time, CT |
| `aPlusStatus` | `"triggered"` \| `"valid"` \| `"dead"` | Morning A+ status |
| `aPlusNote` | string | What happened to the A+ |
| `openingRange.low` / `.high` | number | 8:30–8:45 AM CT range |
| `ibHigh` / `ibLow` | number \| `null` | Initial balance; `null` if not recorded |
| `ibNote` | string | IB note |
| `sessionHigh` / `sessionLow` | number | Session extremes so far |
| `vwap` | number \| `null` | Session VWAP |
| `moved` | string[] | What changed after the open |
| `betterSetup` | Setup \| `null` | Later setup, if any |
| `betterSetupAsOf` | string, optional | Check that gave `betterSetup`, e.g. `"9:30"` or `"11:00"`; keep the original time if carrying the setup forward. Fallback: derived from the setup name and current update. |
| `betterSetupNote` | string | Note on that setup |
| `bestCall` | string | Post-open recommendation |

### Example (truncated)

```json
{
  "date": "Wednesday, Dec 30, 2026",
  "updatedAt": "9:50 AM CT",
  "status": "post-open",
  "statusLine": "Post-open update: the morning A+ long is dead and the lean has turned bearish.",
  "price": 27953,
  "priceAsOf": "9:50 AM CT",
  "bias": "Bearish intraday: price is well below VWAP.",
  "context": "",
  "aPlus": { "name": "A+ long: pullback to support", "side": "long", "trigger": "...", "entry": 28105, "stop": 28050, "t1": 28160, "t2": 28210, "note": "" },
  "aPlusWhy": "...",
  "aPlusInvalid": "...",
  "aPlusOutcome": "",
  "others": [],
  "noTradeZone": "Morning no-trade zone: 28,130–28,195.",
  "bestCall": "No trade.",
  "keyTimes": [{ "time": "1:00 PM CT", "event": "FOMC minutes; be flat before this" }],
  "levels": [{ "price": 28021, "label": "Tuesday close", "kind": "resistance", "why": "...", "watch": "..." }],
  "trends": [{ "frame": "Daily", "bias": "Mixed", "note": "..." }],
  "checklist": { "clues": [], "lean": "", "actual": "" },
  "postOpen": null,
  "watch": [],
  "chart": { "src": "/charts/nq-2026-12-30.png", "alt": "...", "caption": "..." }
}
```

## `data/log.json`

Array of plan setups. These are hypothetical plan results, not real trades. Dollar P&L is computed on 2 MNQ.

```json
[
  {
    "date": "Dec 30",
    "setup": "A+ long",
    "side": "long",
    "entry": 28105,
    "stop": 28050,
    "outcome": "loss",
    "exit": 28050,
    "result": "Lost if taken after 8:50 AM CT.",
    "lean": "Trend day down",
    "actual": "Trend day down to 27,717.50 by 1:00 PM CT"
  }
]
```

| Field | Type | Meaning |
| --- | --- | --- |
| `date` | string | Short date, e.g. `"Dec 30"` |
| `setup` | string | Setup name |
| `side` | `"long"` \| `"short"` | Direction |
| `entry` | number | NQ entry |
| `stop` | number | NQ stop |
| `outcome` | `"win"` \| `"loss"` \| `"no fill"` | Result |
| `exit` | number \| `null` | Exit price if filled; `null` if no fill |
| `result` | string | Plain description |
| `lean` | string | Trend/chop lean that day; `""` if none |
| `actual` | string | What the day actually did; `""` if none |

## `data/journal.json`

Real trades only. Routines that refresh `day.json` or `log.json` must leave this file untouched. Start empty; never add sample trades.

```json
[
  {
    "id": "2026-12-31-1",
    "date": "2026-12-31",
    "setupType": "A+",
    "setupName": "A+ long pullback",
    "side": "long",
    "contracts": 2,
    "instrument": "MNQ",
    "entryTime": "9:05 AM",
    "entry": 28105,
    "stop": 28050,
    "target": 28160,
    "exitTime": "9:22 AM",
    "exit": 28160,
    "notes": "Followed the plan.",
    "planRating": 5
  }
]
```

| Field | Type | Meaning |
| --- | --- | --- |
| `id` | string | Unique id, e.g. `"2026-12-31-1"` |
| `date` | string | Trading day, `"YYYY-MM-DD"`, CT |
| `setupType` | `"A+"` \| `"B"` \| `"C"` \| `"other"` | Setup bucket |
| `setupName` | string | Free-text name; `""` if none |
| `side` | `"long"` \| `"short"` | Direction |
| `contracts` | number | Contract count, e.g. `2` |
| `instrument` | `"MNQ"` \| `"NQ"` | MNQ = $2/pt, NQ = $20/pt, times `contracts` |
| `entryTime` | string | CT, e.g. `"9:05 AM"` |
| `entry` | number | Entry price |
| `stop` | number | Stop price |
| `target` | number \| `null` | Target, if set |
| `exitTime` | string | CT; `""` if still open |
| `exit` | number \| `null` | `null` if still open (excluded from P&L) |
| `notes` | string | Plan adherence, mistakes, context |
| `planRating` | `1` \| `2` \| `3` \| `4` \| `5` \| `null` | How well the plan was followed |
| `fees` | number | Optional dollar fees and adjustments, deducted from price-based P&L |

Aggregate session only: add `pnlOverride` (a number, net dollar P&L), set `side` to `"mixed"`, and set `entry`, `stop` and `exit` to `null`. The override is used directly as the closed entry's P&L; set `contracts` to the total number of contracts traded. Ordinary entries omit `pnlOverride`. Optional `fees` is the dollar amount deducted from an ordinary trade's price-based P&L. Omit it if unknown. `pnlOverride` is already net and ignores `fees`.

Points, dollars, and R are computed from these fields unless `pnlOverride` is set. An empty array `[]` shows the empty journal and stats states.

## Top setup card

The "At a glance" top card shows the morning A+ before the open. After the open it shows `postOpen.betterSetup` when set. If that is `null` and the morning A+ is finished, it shows no live setup and the best call. At end of day it lists each setup's outcome, using `log.json` where available.

## Update snapshots (`day.json` `snapshots`)

```text
SNAPSHOT TABS (optional DAY.snapshots)
Each update stores a frozen snapshot. The tabs are morning, postOpen, midday
and wrap, in that order. Omit a key (or set it to null) until that update has
run; that tab is disabled. The newest available tab opens by default.
Never update an earlier snapshot with later outcomes.

snapshots: { morning?, postOpen?, midday?, wrap? }
Each snapshot:
  asOf             string   time of this update, CT, e.g. "11:22 AM CT"
  statusLine       string   this update's status line
  bias             string   bias at this update
  lean             string   trend-or-chop lean at this update; "" hides it
  setups           array    setups given or highlighted by this update; [] if none
    { name: string, side: "long" | "short", trigger: string,
      entry: number, stop: number, t1: number, t2: number,
      status: string,       status at this update, e.g. "pending", "conditional"
      contracts: number,    MNQ count planned at this update (1 or 2 normally)
      note?: string }       optional condition or note
  earlierOutcomes  array    earlier setups as known at this update; [] in morning
    { name: string, status: string, outcome: string }
  levels           array    key levels highlighted by this update
    { price: number, high?: number, label: string,
      kind: "resistance" | "support" | "pivot" }
  bestCall         string   this update's best call, or the wrap-up review
  chart            object   this update's own chart
    Page:    { asset: string, alt: string, caption: string }
    website: { src: string, alt: string, caption: string }
    Set asset/src to "" if there is no matching chart for this update.

Per run (keep updating the existing DAY fields as before):
  7:00   Write a new DAY whose snapshots contain only morning; remove postOpen,
         midday and wrap (or set them to null). Page asset: nq-0700.png.
         Website: public/charts/nq-YYYY-MM-DD-0700.png.
  9:30   Keep today's snapshots, add postOpen. Page asset: nq-0930.png.
         Website: public/charts/nq-YYYY-MM-DD-0930.png.
  11:00  Keep today's snapshots, add midday. Page asset: nq-1100.png.
         Website: public/charts/nq-YYYY-MM-DD-1100.png.
  3:15   Keep today's snapshots, add wrap. Page asset: nq-1515.png.
         Website: public/charts/nq-YYYY-MM-DD-1515.png.
  Every run also overwrites the existing Page asset nq-today.png and website
  public/charts/nq-YYYY-MM-DD.png for the current DAY.chart.
  Website day.json uses the public path, e.g. /charts/nq-YYYY-MM-DD-0700.png.
  On market holidays, write nothing, as before.
```

## `data/archive/YYYY-MM-DD.json`

Optional. Same schema as `day.json`. The `/archive` page lists every matching file and renders it. Chart images still live in `public/charts/` and are referenced by `chart.src`.
