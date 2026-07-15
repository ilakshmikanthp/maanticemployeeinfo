# Maantic Employee Status Report

A Next.js (App Router, TypeScript) dashboard that aggregates vendor employee sprint status
from the analytics API and renders a filterable report with CSV / Excel / PDF export and
optional AI insights.

## Data sources (all joined on `email`)

| Endpoint | Provides |
| --- | --- |
| `GET /api/data/users` | Project, vendor, role, tech, employee type |
| `GET /api/data/team-activity` | Commits, lines added/deleted, MRs, active days |
| `GET /api/data/vendor-developers` | JIRA totals: total, open, in progress, done, blocked, delayed, effort; sprints |
| `GET /api/data/vendor-qa` | QA metrics: designed / executed / automated tests, bugs |
| `GET /api/data/leave-calendar` | Leave days |
| `POST /api/qmetry/cache/by-users` | Optional QMetry test cache |

### Field availability

11 of 14 requested fields are sourced directly. **Baseline Start Date**, **Baseline End Date**,
and **Release to UAT** are not exposed by any endpoint and render as `N/A (not in source)`.

## Setup

```bash
cd maanticemployeeinfo
npm install
cp .env.example .env.local   # already present; adjust if needed
npm run dev
```

Open http://localhost:3000

## Configuration (`.env.local`)

| Var | Purpose |
| --- | --- |
| `REPORT_API_BASE` | Base URL of the analytics API (default `https://10.107.102.170:3000`) |
| `ALLOW_INSECURE_TLS` | `1` to trust the API's self-signed certificate (server-side only) |
| `OPENAI_API_KEY` | Optional. If empty, AI Insights uses a built-in rule-based summary |
| `OPENAI_BASE_URL` / `OPENAI_MODEL` | OpenAI-compatible endpoint config |

## Architecture

```
src/
  app/
    page.tsx                # Report UI
    api/report/route.ts     # Aggregator (POST filters -> merged rows)
    api/filters/route.ts    # Dropdown options (projects, vendors, resources)
    api/insights/route.ts   # AI / rule-based insights
  lib/
    httpClient.ts           # Axios client with self-signed TLS handling
    dataSources.ts          # Typed calls to the 6 endpoints
    aggregate.ts            # Merge on email -> ReportRow[]
    reportFields.ts         # Column definitions
    exporters.ts            # CSV / XLSX / PDF (client-side)
    types.ts                # Domain + report types
  services/
    aiInsights.ts           # AI service with rule-based fallback
  components/               # FilterForm, ReportTable, ExportBar, InsightsPanel
```

## Notes

- The analytics server uses a self-signed TLS certificate; the server-side aggregator handles
  this via `ALLOW_INSECURE_TLS`. Do not enable insecure TLS in a public deployment — install
  the proper CA instead.
- QMetry returned empty data for the sampled contractor set/window; the QA columns fall back to
  the `vendor-qa` endpoint.
