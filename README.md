# DOM Metadata Monitor

Checks a list of URLs once a day, compares the rendered `title`, meta tags, canonical, alternates and structured data (JSON-LD, microdata, RDFa) with a baseline, and shows every change in a dashboard. It exists to catch deploys that silently break SEO metadata.

## Technologies and services

- **Cloudflare Pages** (advanced mode, `public/_worker.js`): dashboard and HTTP API.
- **Cloudflare D1**: targets, snapshots, runs and alerts.
- **Cloudflare Browser Rendering** (REST API): renders each page in a real browser before reading the metadata.
- **Cloudflare Worker with a cron trigger** (`workers/scheduler.mjs`): the daily run, at 06:00 UTC.
- **Node + Playwright**: an alternative local mode that stores data in `data/db.json`.
- Security: HTTP Basic Auth on the dashboard and every API, strict CSP, rate limit on writes, and URL validation that blocks private and local addresses (SSRF).
- Written with Codex.

## How the code is organised

| Folder / file | Content |
|---|---|
| `public/` | Dashboard (HTML, CSS, JS) and `_worker.js`, the Pages entry point |
| `cloudflare/pages-worker.mjs` | HTTP API on Cloudflare (`/api/targets`, `/api/status`, `/api/alerts`, `/api/export`) |
| `cloudflare/shared/` | Logic shared by Pages and the scheduler: D1 storage, rendering, parsing and diff, security |
| `workers/scheduler.mjs` | Daily check of the active targets |
| `migrations/001_init.sql` | D1 schema |
| `wrangler.jsonc`, `wrangler.scheduler.jsonc` | Configuration of the Pages project and of the scheduler worker |
| `src/` | Local Node mode: server, Playwright monitor, JSON storage, security |
| `scripts/` | `check-syntax.mjs` (used by `npm run lint` and the CI) and `start-local.ps1` (Windows launcher for local mode) |
| `data/` | Runtime state of local mode (`db.json`, not committed) |

## Run locally

Requires Node 22.

```bash
npm ci
npm run lint
```

**Cloudflare mode** (closest to production):

1. Copy `.dev.vars.example` to `.dev.vars` and fill in the values (see below).
2. Create the local D1 tables: `npm run cf:db:apply-local`
3. Start the dashboard: `npm run cf:pages:dev`

**Local Node mode** (Playwright on your machine, data in `data/db.json`):

1. Copy `.local.env.example` to `.local.env` and set the dashboard credentials.
2. Install a browser for Playwright: `npx playwright install chromium`. On Windows the monitor can also use an installed Edge or Chrome.
3. Load the variables and start the server: on macOS or Linux run `set -a; . ./.local.env; set +a; npm start`, on Windows run `.\scripts\start-local.ps1`.
4. Open [http://localhost:4010](http://localhost:4010).

## Environment variables

They are listed in `.dev.vars.example` (Cloudflare) and `.local.env.example` (local mode), with a comment on where each value comes from. Never commit `.dev.vars` or `.local.env`.

| Variable | Where it is used |
|---|---|
| `CLOUDFLARE_ACCOUNT_ID` | Pages and scheduler: account that runs Browser Rendering |
| `BROWSER_RUN_API_TOKEN` | Pages and scheduler: API token with the `Browser Rendering - Edit` permission |
| `MONITOR_USERNAME`, `MONITOR_PASSWORD` | Dashboard login. Without them every request is rejected |

`wrangler.jsonc` also sets `BROWSER_RUN_API_BASE` and `MONITOR_CHECK_TIMEOUT_MS`, and the scheduler sets `MONITOR_BATCH_LIMIT` (targets per run, default 25).

## Deploy

**Dashboard (Pages).** The Pages project `structured-data` serves `public/` at https://structured-data.pages.dev. In the Pages settings it needs the D1 binding `DB` and the secrets `CLOUDFLARE_ACCOUNT_ID`, `BROWSER_RUN_API_TOKEN`, `MONITOR_USERNAME` and `MONITOR_PASSWORD`. If the project is connected to GitHub it deploys on every push to `main`; otherwise run `npm run cf:pages:deploy`.

**Daily scheduler.** `npm run cf:cron:deploy`, then set the same four secrets and the D1 binding `DB` on the `structured-data-scheduler` worker. The cron is in `wrangler.scheduler.jsonc` (`0 6 * * *`, 06:00 UTC).

**Database.** The schema is in `migrations/001_init.sql`: apply it with `npm run cf:db:apply-remote`. Every schema change is a new file in `migrations/`.

## Operations

- Rotate `MONITOR_USERNAME` and `MONITOR_PASSWORD` if they are still the bootstrap values:

  ```bash
  npx wrangler pages secret put MONITOR_USERNAME --project-name structured-data
  npx wrangler pages secret put MONITOR_PASSWORD --project-name structured-data
  npx wrangler secret put MONITOR_USERNAME --config wrangler.scheduler.jsonc
  npx wrangler secret put MONITOR_PASSWORD --config wrangler.scheduler.jsonc
  ```

- Download a backup from the dashboard (`Download backup`, or `/api/export`) before big changes and after adding or removing many targets, and keep a copy outside Cloudflare. The export contains targets, alerts, runs and the runtime status.
- The first valid check of a URL becomes its baseline. After an intentional change to a page, reset the baseline from the dashboard so the change stops showing as an alert.
