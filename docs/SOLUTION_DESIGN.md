# Solution Design — ITSM KPI Dashboard

> Audience: engineers and architects who will maintain or extend this dashboard.
> For column-level data details see [DATA_DICTIONARY.md](DATA_DICTIONARY.md);
> for implementation specifics see [TECHNICAL_REFERENCE.md](TECHNICAL_REFERENCE.md).

---

## 1. Purpose

Provide Mastek's ServiceNow CSM operations team with a single, interactive view of
operational health — ticket volume, SLA compliance, efficiency, team performance,
trends, capacity planning, and data quality — generated directly from two ServiceNow
Excel exports, with AI-assisted executive narratives.

The dashboard is a **decision-support / reporting tool**, not a system of record. It is
read-only with respect to ServiceNow; it never writes back.

---

## 2. Context & key design driver: two data sources

ServiceNow exposes the relevant data in **two different tables**, and a given KPI is only
correct when computed from the right one. This is the central design constraint of the
whole application.

| Table | Grain | Drives |
|---|---|---|
| **Incident** | One row per incident | Volume, backlog, aging, status, priority mix, agent workload, accounts/regions, trends, forecasts |
| **Task SLA** | One row per *(incident × SLA target)* — i.e. each incident appears twice: once for its **Response** SLA, once for its **Resolution** SLA | All SLA compliance, breach counts/rates, business-elapsed resolution time |

The mapping of *every* chart to its source and fields is defined by the business
"Report vs Data Logic" specification and captured in [DATA_DICTIONARY.md](DATA_DICTIONARY.md).

**Why this matters:** before this design the app used a single file and inferred SLA
state heuristically, which produced wrong SLA numbers and an empty/identical breakdown.
The dual-source model makes each KPI traceable to an authoritative field.

---

## 3. High-level architecture

```
┌─────────────────────────────────────── Client (browser) ───────────────────────────────────────┐
│ index.html                                                                                       │
│   • Tailwind (CDN) + import map → ES modules from esm.sh (react, recharts, xlsx, docx, ...)      │
│ index.tsx → <ThemeProvider><App/>                                                                │
│ App.tsx                                                                                          │
│   • Fetches /api/incident-data + /api/sla-data once, normalizes into RawTicket[]                 │
│   • Holds global filters, active tab, compare mode, modals; syncs state ↔ URL                    │
│   • Computes globally-filtered incident + SLA sets, previous-period sets, risk watchlist         │
│   ├── ComparisonProvider (compare-mode + previous-period data via React context)                 │
│   └── Tabs (lazy) → MetricCards + ChartWrapper(processData, renderChart) → Recharts              │
│ services/                                                                                        │
│   dataProcessor (ETL + KPI math) · filterService · azureService · reportGenerator · urlState ·   │
│   toastBus · usageLogger                                                                          │
└───────────▲───────────────────────────▲────────────────────────────▲────────────────────────────┘
            │ GET /api/incident-data     │ GET /api/sla-data           │ POST /api/ai-proxy
            │ GET *.tsx (transpiled)     │                             │ POST /api/log-session
┌───────────┴───────────────────────────┴─────────────────────────────┴────────────────────────────┐
│ server.js (Express)                                                                                │
│   • On-the-fly Sucrase transpile of .ts/.tsx → JS (no bundler)                                     │
│   • Reads Data/Incident_Dump.xlsx (sheet "Page 1") and Data/SLA_Dump.xlsx (sheet "SLA Dump")       │
│   • /api/ai-proxy → Azure OpenAI chat completions (keeps the API key server-side)                  │
│   • /api/log-session → appends usage telemetry (+ IP geo) to Data/Volumelogs.xlsx                  │
│   • Serves static assets; SPA fallback to index.html                                               │
└─────────────────────────────────────────────────────────────────────────────────────────────────┘
                                          │ HTTPS
                                          ▼
                                  Azure OpenAI (chat deployment)
```

### Request lifecycle (cold load)
1. Browser requests `/` → `index.html` → import map resolves CDN deps and `./index.tsx`.
2. The server transpiles `index.tsx` (and every subsequent `.tsx` import) on request.
3. `App` fires `/api/incident-data` and `/api/sla-data` in parallel (`Promise.allSettled`).
4. Each JSON array is normalized to `RawTicket[]` (`normalizeIncidentData` / `normalizeSlaData`).
5. The active tab renders; charts pull pre-computed data from `dataProcessor` processors.
6. Executive summaries / chart insights call `/api/ai-proxy` asynchronously.

---

## 4. Component model

- **App.tsx** — orchestrator. Owns the datasets, global filters, search, active tab,
  compare mode, and the entity/watchlist/export modals. Derives:
  - `globalFilteredTickets` (incidents) and `globalFilteredSlaRows` (SLA) for the current scope,
  - previous-period equivalents (for deltas / comparison),
  - the risk watchlist and the selected-entity profile.
- **Tabs** (`components/tabs/*`) — one per module; lazy-loaded behind `<Suspense>`. Each
  receives the filtered datasets and composes MetricCards + `ChartWrapper`s.
- **ChartWrapper** — the reusable chart shell. Applies per-chart local filters, runs the
  supplied `processData(primary, secondary?)`, renders the chart, exports PNG, and — in
  compare mode — renders **Current vs Previous** side by side (using `source: 'incident' | 'sla'`
  to choose the matching previous-period dataset from `ComparisonContext`).
- **services/dataProcessor.ts** — the analytics core. Pure functions: normalization,
  deduplication, and every KPI/series computation. No React, no I/O.
- **services/filterService.ts** — time/region/account filtering and previous-period derivation.
- **services/azureService.ts** — thin client over `/api/ai-proxy`; cleans + caches responses.

---

## 5. Key design decisions

| # | Decision | Rationale | Trade-off |
|---|---|---|---|
| 1 | **Two sources normalized to one `RawTicket` shape** | Existing chart components keep working; only the *source* and *processor* differ | A `RawTicket` carries optional fields (`target`, `breach_time`, `business_elapsed_hours`) that are only meaningful for SLA rows |
| 2 | **"V2" processors added alongside originals** | Non-breaking migration; legacy uploads still work | Some duplication (`processOverallSLA` vs `processOverallSLAv2`, etc.) |
| 3 | **No build step; server-side Sucrase transpile** | Zero-config dev; matches the original app | Per-request transpile cost; no tree-shaking/minification; not ideal for high-traffic prod |
| 4 | **CDN ES modules via import map** | No `node_modules` needed in the browser; fast iteration | Requires internet at runtime; version pinned in `index.html` |
| 5 | **Server-side AI proxy** | The Azure key never reaches the browser | Server must hold the secret (`.env`) |
| 6 | **Canonical data filenames** (`Incident_Dump.xlsx`, `SLA_Dump.xlsx`) | Refreshing data needs no code change despite date-stamped exports | Files must be renamed to the convention |
| 7 | **React Context for compare mode** | Adds "Current vs Previous" to every chart without threading props through 7 tabs | Charts must be tagged `source="sla"` where applicable |
| 8 | **Business-elapsed hours for resolution time** | Excludes pauses/non-working hours → reflects true working effort, per business spec | Derived (`Duration × elapsed% / 100`), not a raw column |
| 9 | **SLA Met % = 100 − breaches ÷ incidents-closed** | Matches the business definition exactly (numerator from SLA table, denominator from Incident table) | Cross-source; both datasets must be in scope together |

---

## 6. Data-quality & business caveats (carried forward)

These are deliberately **not** "fixed" because the business owns the definition:

- **Projected Aging (Next 30 Days)** — forecasting heuristic; business has not confirmed the model.
- **Response/Resolution Breach Rate by Priority** — formula flagged "to be confirmed"; current
  behaviour retained (operating on SLA rows, no dedup).
- **Efficiency Score** uses the RAG thresholds the business provided (GREEN ≥85 %, AMBER 80–85 %, RED <80 %).

See [DATA_DICTIONARY.md](DATA_DICTIONARY.md) §"Business rules" for the authoritative formulas.

---

## 7. Security & privacy

- **Secrets** — the Azure key lives only in `.env` (gitignored). The browser calls
  `/api/ai-proxy`; it never sees the key.
- **Confidential data** — the Incident/SLA dumps contain customer accounts and agent
  names ("Mastek Confidential"). They are gitignored and never committed.
- **PII in logs** — `usageLogger` + `/api/log-session` write session metadata, including
  the caller's IP and an `ipapi.co` geo lookup, to `Data/Volumelogs.xlsx` (also gitignored,
  and blocked from direct HTTP access). Review against your data-handling policy before
  enabling in any shared deployment.

---

## 8. Deployment notes

- Single Node process (`node server.js`) serves both the API and the (transpiled) frontend.
- Stateless apart from the two Excel inputs and the `Volumelogs.xlsx` output.
- For production hardening, consider: pre-building the frontend (Vite), serving static
  assets via a CDN/reverse proxy, moving the AI key to a managed secret store, and disabling
  or anonymising session logging.

---

## 9. Future enhancements (backlog ideas)

- Auto-detect data files by content (so any filename works).
- Configurable thresholds (RAG bands, alert rules) via a settings file.
- Confirm and implement the flagged logic (Projected Aging; Breach Rate by Priority).
- Replace the on-the-fly transpiler with a real build for production.
- Persist user preferences (default tab/filters) per user.
