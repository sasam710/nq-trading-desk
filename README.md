# NQ daily trading desk

A personal NQ futures day-trading desk: the morning plan, key levels, Tradeify evaluation progress, setup log, and trade journal, laid out so the day can be read at a glance on a wide monitor or a phone.

This repository is a portfolio piece and a private working tool. The analysis on the site is for the owner's own decisions, not financial advice.

## Screenshots

Screenshots of the running app live in [`docs/screenshots/`](docs/screenshots/):

- [`glance-desktop.png`](docs/screenshots/glance-desktop.png) — at-a-glance band on a wide monitor
- [`full-desktop.png`](docs/screenshots/full-desktop.png) — full desk page
- [`journal-sample.png`](docs/screenshots/journal-sample.png) — journal with temporary local sample entries (not committed to `data/journal.json`)
- [`mobile-glance.png`](docs/screenshots/mobile-glance.png) and [`mobile.png`](docs/screenshots/mobile.png) — phone layout

## Stack

- Next.js App Router, TypeScript, Tailwind CSS
- Zod runtime validation for the JSON data files
- Hand-rolled SVG for ladders, gauges, the win-rate donut, equity curves, and journal trade bars
- Static generation from `data/*.json` at build time

## Data flow

1. An automated assistant writes one JSON file (`data/day.json`, `data/log.json`, or `data/journal.json`) and commits it through the GitHub API.
2. Chart screenshots are committed under `public/charts/` and referenced from `day.json` by path, for example `/charts/nq-2026-12-30.png`.
3. Vercel rebuilds the site from those files. Pages are statically generated; a bad file shows a clear error instead of crashing.

`data/day.json` is fully self-contained for one session. Past days can be copied to `data/archive/YYYY-MM-DD.json` and appear on `/archive`.

The schema for every field is in [`data/README.md`](data/README.md).

## Local development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). With `SITE_PASSWORD` unset, local development is open. Production stays locked until the password is set.

```bash
npm run lint
npm run typecheck
npm run build
```

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `SITE_PASSWORD` | Yes on Vercel | Shared password for the private desk. If unset, access is allowed in local development only. |
| `SITE_SECRET` | Recommended | HMAC key for the httpOnly session cookie. If unset, a key is derived from `SITE_PASSWORD`. |

Copy [`.env.example`](.env.example) to `.env.local` for local testing. Do not commit secrets.

Next.js 16 runs the password gate in `src/proxy.ts` (the current name for middleware). A successful login sets an httpOnly signed cookie.

## Deploy on Vercel

1. Import this repository in Vercel. Framework preset: Next.js. Build command: `npm run build`. Output: default.
2. Set `SITE_PASSWORD` and `SITE_SECRET` for Production (and Preview, if those URLs should stay private).
3. Deploy. Each later commit to the data files triggers a new build.

## License

[MIT](LICENSE)
