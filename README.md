# ITSM KPI Dashboard

A **ServiceNow CSM Operational KPI Dashboard** for Mastek. It ingests ServiceNow
data from two Excel exports — an **Incident** dump and a **Task SLA** dump — computes
operational KPIs across seven modules, visualises them with interactive charts, and
uses **Azure OpenAI** to generate executive narratives, per-chart insights and a
downloadable Word report.

> **Confidential.** This application and its source data are Mastek-internal. Do not
> distribute externally. The real data files and the `.env` secret are **not** committed
> to this repository (see [Data files](#data-files) and [Environment](#environment-configuration)).

---

## Table of contents
- [Key features](#key-features)
- [Architecture at a glance](#architecture-at-a-glance)
- [Prerequisites](#prerequisites)
- [Setup & run](#setup--run)
- [Data files](#data-files)
- [Environment configuration](#environment-configuration)
- [Project structure](#project-structure)
- [The seven dashboard tabs](#the-seven-dashboard-tabs)
- [Documentation](#documentation)
- [Troubleshooting](#troubleshooting)

---

## Key features

- **Dual data sources** — Volume/aging/team metrics come from the **Incident** table;
  SLA performance comes from the **Task SLA** table. Each KPI reads the correct source
  per the business "Report vs Data Logic" specification.
- **Corrected operational logic** — SLA Met % (breaches ÷ incidents-closed), average
  resolution time using **business-elapsed hours**, account-level **RAG** scoring,
  Top Performer by *Closed date*, and unique active-agent counting.
- **Interactive analysis** — global + per-chart filters, drill-downs, custom date
  ranges, URL-synced state (shareable/refresh-safe), active-filter pills, and
  period-over-period deltas.
- **Early-warning tools** — an account/region/agent **Risk Watchlist**, an
  **Account RAG Scorecard**, and an **entity drill-down** modal (per-agent / per-account).
- **Side-by-side period comparison** — toggle any view into "Current vs Previous period".
- **AI (Azure OpenAI)** — executive summaries, per-chart insights, a comprehensive
  AI briefing modal, and an optional AI-narrated Word export.
- **No build step** — TypeScript/TSX is transpiled on the fly by the server (Sucrase);
  dependencies load as ES modules from a CDN via an import map.

---

## Architecture at a glance

```
                      ┌──────────────────────────── Browser (React 18 + TS) ───────────────────────────┐
                      │  index.html (import map → esm.sh)  →  index.tsx → App.tsx                        │
                      │  Tabs → ChartWrapper → Recharts │ services/* (data, filters, AI, report)         │
                      └───────────────▲───────────────────────────────▲───────────────────▲────────────┘
                                      │ /api/incident-data            │ /api/sla-data       │ /api/ai-proxy
                                      │ (+ .tsx transpiled on request)│                     │
                      ┌───────────────┴───────────────────────────────┴─────────────────────┴───────────┐
                      │                              server.js (Express)                                 │
                      │  • On-the-fly TS/TSX transpile (Sucrase)                                          │
                      │  • Reads Data/Incident_Dump.xlsx + Data/SLA_Dump.xlsx (xlsx)                      │
                      │  • Proxies Azure OpenAI  • Appends usage logs to Data/Volumelogs.xlsx             │
                      └──────────────────────────────────────────────────────────────────────────────────┘
```

Full detail in **[docs/SOLUTION_DESIGN.md](docs/SOLUTION_DESIGN.md)** and
**[docs/TECHNICAL_REFERENCE.md](docs/TECHNICAL_REFERENCE.md)**.

---

## Prerequisites

- **Node.js** 18+ (developed/verified on Node 24).
- The two ServiceNow Excel exports (Incident + Task SLA) — see [Data files](#data-files).
- An **Azure OpenAI** resource with a chat deployment (e.g. a GPT-5.x model) for the
  AI features. The dashboard's non-AI charts work without it.

---

## Setup & run

```bash
# 1. Install dependencies
npm install

# 2. Configure Azure OpenAI (AI features). Copy the template and fill in real values.
cp .env.example .env        # then edit .env

# 3. Put the two data files in Data/ (see below)
#    Data/Incident_Dump.xlsx
#    Data/SLA_Dump.xlsx

# 4. Start the server (transpiles + serves; default port 3000)
npm start
```

Then open **http://localhost:3000**.

There is **no separate build/bundler step** — `npm start` runs `node server.js`, which
transpiles each `.ts`/`.tsx` request on the fly. (A `vite.config.ts` exists but is not
used by `npm start`.)

---

## Data files

The app reads two fixed, canonical filenames from the **`Data/`** folder:

| Dataset | Required filename | Sheet used | Served by |
|---|---|---|---|
| Incident table | `Data/Incident_Dump.xlsx` | `Page 1` (falls back to first sheet) | `GET /api/incident-data` |
| Task SLA table  | `Data/SLA_Dump.xlsx`      | `SLA Dump` (falls back to first sheet) | `GET /api/sla-data` |

**To refresh data:** export the latest Incident and SLA dumps from ServiceNow and save
(or rename) them as exactly `Incident_Dump.xlsx` and `SLA_Dump.xlsx` in `Data/`. No code
changes are needed regardless of the date range in the original export name.

- The real `.xlsx` files are **gitignored** (confidential) — they are not in this repo.
- Column expectations and the chart→field mapping are documented in
  **[docs/DATA_DICTIONARY.md](docs/DATA_DICTIONARY.md)**.
- You can also upload a file ad-hoc from the header (Upload icon); manual uploads
  populate the Incident dataset only.

---

## Environment configuration

`.env` (gitignored) — copied from [`.env.example`](.env.example):

| Variable | Purpose |
|---|---|
| `AZURE_OPENAI_KEY` | Azure OpenAI API key (**secret**) |
| `AZURE_OPENAI_ENDPOINT` | e.g. `https://your-resource.openai.azure.com/` |
| `AZURE_OPENAI_DEPLOYMENT` | Your chat deployment name |
| `AZURE_OPENAI_VERSION` | API version (default `2024-12-01-preview`) |
| `PORT` | Server port (default `3000`) |

> The AI proxy sends `max_completion_tokens` (not `max_tokens`) — required by GPT-5.x /
> o-series deployments. Older `max_tokens`-only models would need that parameter changed
> in `services/azureService.ts`.

---

## Project structure

```
ITSM-KPI-DASHBOARD/
├── server.js                 # Express: transpiler, data APIs, AI proxy, usage logging
├── index.html                # Bootstrap + ES module import map (CDN deps)
├── index.tsx / App.tsx       # React entry + top-level state/orchestration
├── types.ts                  # Shared TypeScript interfaces
├── .env.example              # Template for the (gitignored) .env
├── context/                  # ThemeContext, ComparisonContext
├── services/
│   ├── dataProcessor.ts      # ETL + all KPI processors (the analytics core)
│   ├── filterService.ts      # Time/region/account filtering + previous-period logic
│   ├── azureService.ts       # Azure OpenAI client (via /api/ai-proxy)
│   ├── chartPrompts.ts       # Per-chart AI prompt overrides (chart_prompts.csv)
│   ├── reportGenerator.ts    # Word (.docx) export
│   ├── urlState.ts           # URL <-> {tab, filters} serialization
│   ├── toastBus.ts           # Decoupled toast event bus
│   └── usageLogger.ts        # Session telemetry
├── components/
│   ├── tabs/                 # VolumeTab, SlaTab, EfficiencyTab, TeamTab, TrendsTab, PlanningTab, QualityTab
│   ├── charts/               # ~27 Recharts chart components
│   └── *.tsx                 # Header, Sidebar, MetricCard, ChartWrapper, modals, panels, ...
├── Data/                     # Place Incident_Dump.xlsx + SLA_Dump.xlsx here (gitignored)
└── docs/                     # Solution design, technical reference, data dictionary, changelog
```

---

## The seven dashboard tabs

| Tab | Primary source | What it shows |
|---|---|---|
| **Volume & Workload** | Incident | Opened/closed/backlog, accounts, status, priority, aging |
| **SLA Performance** | Task SLA (+ Incident) | Response/Resolution Met %, breaches by group/region/priority, Account Scorecard |
| **Efficiency** | Task SLA + Incident | Avg resolution (business hours), RAG efficiency score, met-vs-breached, agent allocation |
| **Team Performance** | Incident + Task SLA | Agent matrix, SLA compliance, workload, Top Performer, active agents |
| **Trends** | Incident | Backlog trend, ticket-creation heatmap |
| **Planning & Forecast** | Incident | Scenario simulator + linear-regression forecasts |
| **Data Health** | Incident | Field-completeness audit |

---

## Documentation

| Document | Contents |
|---|---|
| [docs/SOLUTION_DESIGN.md](docs/SOLUTION_DESIGN.md) | Architecture, data-flow, dual-source model, design decisions, tech-stack rationale |
| [docs/TECHNICAL_REFERENCE.md](docs/TECHNICAL_REFERENCE.md) | Server endpoints, normalization, every KPI processor, build pipeline, "how to add a chart" |
| [docs/DATA_DICTIONARY.md](docs/DATA_DICTIONARY.md) | Source-file column schemas + chart→source→field mapping + corrected business rules |
| [docs/CHANGELOG.md](docs/CHANGELOG.md) | History of the dual-source migration and feature work |

---

## Troubleshooting

| Symptom | Likely cause / fix |
|---|---|
| "Data File Required" screen | `Data/Incident_Dump.xlsx` missing or empty. Add it (see [Data files](#data-files)). |
| SLA tab charts blank, others fine | `Data/SLA_Dump.xlsx` missing/empty. A warning banner appears on the SLA tab. |
| AI summaries say "temporarily unavailable" | Azure config missing/invalid in `.env`, or the model rejects a parameter. Check the server log line `[AI Proxy Error]`. GPT-5.x needs `max_completion_tokens`. |
| Startup log shows `✘ MISSING` for a file | The named file isn't in `Data/`. The server prints which file it expects at boot. |
| Port already in use | Another process holds `PORT`. Stop it or set a different `PORT` in `.env`. |

---

*Built with React 18, Recharts, Express, the SheetJS (`xlsx`) library, `docx`, and Azure OpenAI.*
