# Technical Reference — ITSM KPI Dashboard

> Implementation-level reference for maintainers. Pair with
> [SOLUTION_DESIGN.md](SOLUTION_DESIGN.md) (architecture) and
> [DATA_DICTIONARY.md](DATA_DICTIONARY.md) (data + business rules).

---

## 1. Tech stack

| Layer | Choice |
|---|---|
| UI | React 18 + TypeScript (`.tsx`), function components + hooks |
| Charts | Recharts |
| Styling | Tailwind CSS (CDN build) + dark/light via `ThemeContext` |
| Icons | `lucide-react` |
| Excel I/O | SheetJS `xlsx` (client for uploads/exports, server for reads) |
| Word export | `docx` + `html2canvas` + `file-saver` |
| HTTP | `axios` (client → proxy), `express` (server) |
| Transpile | `sucrase` (server-side, per request) |
| AI | Azure OpenAI Chat Completions via server proxy |
| Runtime deps | see `package.json`: `axios`, `dotenv`, `express`, `sucrase`, `xlsx` |

Browser dependencies are **not** bundled — they load as ES modules from `esm.sh` through
the import map in `index.html`. `npm install` is only needed for the **server**.

---

## 2. Server (`server.js`)

A single Express app that does four jobs.

### 2.1 On-the-fly transpiler
A catch-all `GET` handler intercepts `.ts`/`.tsx` requests, runs Sucrase
(`transforms: ['typescript','jsx']`, automatic JSX runtime) and returns JavaScript with
`Cache-Control: no-store`. This is why there's no build step. Transpile failures return a
`console.error(...)` stub so the browser surfaces the message.

### 2.2 Data APIs
`readSheet(filePath, preferredSheetName)` reads an `.xlsx` with `cellDates: true`, picks
the preferred sheet (or the first), and returns `sheet_to_json(..., { defval: '' })`.

| Route | File | Sheet | Notes |
|---|---|---|---|
| `GET /api/incident-data` | `Data/Incident_Dump.xlsx` | `Page 1` → first | 404 if missing |
| `GET /api/sla-data` | `Data/SLA_Dump.xlsx` | `SLA Dump` → first | 404 if missing |
| `GET /api/ticket-data` | `Data/Incident_Dump.xlsx` | `Page 1` → first | Legacy alias (incident data) |

File paths are the constants `INCIDENT_FILE` / `SLA_FILE` near the top of `server.js`.
Startup diagnostics print whether each file is present.

### 2.3 AI proxy — `POST /api/ai-proxy`
Forwards the request body to
`{endpoint}/openai/deployments/{deployment}/chat/completions?api-version={version}` with
the `api-key` header. Cleans the endpoint (strips any trailing `/openai/deployments...`),
defaults the version to `2024-12-01-preview`, 60s timeout. Returns Azure's JSON or a
structured error. **The API key stays server-side.**

### 2.4 Usage logging — `POST /api/log-session`
Appends/updates a row in `Data/Volumelogs.xlsx` keyed by session id, enriched with an
`ipapi.co` geo lookup for non-localhost IPs. `GET /Data/Volumelogs.xlsx` is explicitly
**403**'d so the log can't be downloaded over HTTP.

---

## 3. Data normalization (`services/dataProcessor.ts`)

Both sources are normalized into one `RawTicket` (see `types.ts`).

- `normalizeIncidentData(rows)` → `normalizeRows(rows, 'incident')`
- `normalizeSlaData(rows)` → `normalizeRows(rows, 'sla')`
- `normalizeTicketData(rows)` → incident-style (used by manual uploads)

`normalizeRows` resolves columns once via `buildKeyMap` (fuzzy `findKey`: exact then
partial, case-insensitive), then maps each row. Source-specific behaviour:

| Field | Incident | SLA |
|---|---|---|
| `has_breached` | always `false` | from **Has breached** (`true/yes/1`) |
| `target` | `undefined` | from **Target** (`Response`/`Resolution`) |
| `breach_time` | `undefined` | parsed **Breach time** |
| `duration_seconds` | `undefined` | from **Duration** |
| `business_elapsed_hours` | `undefined` | `Duration × (Business elapsed percentage / 100) / 3600` |
| `assignment_group_short` | `getShortAssignmentGroup(group)` | same |
| `priority` | normalized to `P1 Critical`…`P5 Planning` | same |

Helpers:
- `getShortAssignmentGroup('UK_GUD_FIN_1') → 'FIN'` (segment before a trailing numeric suffix).
- `parseDate` handles Excel serials, ISO, and `DD-MM-YY`/`DD/MM/YYYY` forms.
- `getUniqueTickets` dedupes incident rows by `number`. **SLA processors must NOT dedupe** —
  each SLA row is a distinct event (an incident has both a Response and a Resolution row).
- `isClosed` / `isOpen` — closed if `closed_at` present or `state` ∈ {closed, resolved,
  completed, cancelled}.
- `isResponseSLA` / `isResolutionSLA` — prefer the explicit `target`; fall back to the
  `sla_definition` string (legacy). For incident rows with neither, `isResolutionSLA`
  returns `true` (so Incident-based efficiency charts still work).

---

## 4. Processor catalogue

All in `dataProcessor.ts`. "Source" = which normalized set to pass in.

### Volume (Incident)
| Function | Output |
|---|---|
| `processTicketCounts` | `{ total, opened, closed }` (unique) |
| `processBacklogKPI` | opened − closed in scope (per spec) |
| `processUniqueCount(t,'account')` | distinct accounts |
| `processMonthlyTrend` | per-month `{opened, closed}` |
| `groupTicketsByField(t, field, topN)` | top-N counts; auto-shortens `assignment_group` |
| `processStatusData` / `processPriorityData` | status / priority breakdown |
| `processAgingData(t, field?)` | open-ticket age buckets (overall or >30d by dimension) |
| `processAgingForecast` | projected aging (⚠ business-unconfirmed) |
| `processAccountsPerRegion` | unique accounts per region |

### SLA (Task SLA; `*V2` also take Incident for the denominator)
| Function | Output |
|---|---|
| `processOverallSLAv2(sla, inc, type)` | `{ overall, bestMonth, bestVal }`; **Met% = 100 − breaches(type) ÷ incidents-closed × 100** |
| `processSLAPerformanceTrendV2(sla, inc, type)` | per-month Met% + closed volume |
| `processSlaStatusByPriority(sla)` | met/breached by priority (no dedup) |
| `processBreachByAssignmentGroup(sla)` | breached rows by short group name |
| `processBreachCountByRegion(sla, type)` | breached rows by region |
| `processBreachRateByPriority(sla, type)` | breach % by priority (⚠ formula flagged) |

### Efficiency
| Function | Output |
|---|---|
| `processAvgResolutionByDimensionV2(sla, dim)` | avg **business-elapsed hours** of finalized Resolution SLAs, by region/priority |
| `processResolutionTimeBySLAStatus(sla)` | avg hours, Met vs Breached |
| `processAgentAccountAllocation(inc)` | stacked agent × account (closed) |

### Team
| Function | Output |
|---|---|
| `processAgentDetailedPerformanceV2(inc, sla)` | per-agent resolved/active/avgTime/contribution (Incident) + slaCompliance (SLA) |
| `processActiveAgentCount(inc)` | **distinct agents with ≥1 open ticket** (each counts once) |
| `processAgentSlaStats(sla)` | per-agent met/breached (finalized SLA rows) |
| `processAgentActiveLoad(inc)` | per-agent open load by priority band |

### Trends / Planning (Incident)
`processBacklogTrend`, `processTicketHeatmap`, `processAdvancedKPIs`, `processForecast`,
`processEfficiencyTrend`, `processPriorityForecast`, `processSlaRiskForecast`,
`processBurnDownForecast` (linear-regression / velocity heuristics).

### Cross-cutting
| Function | Output |
|---|---|
| `processAccountScorecard(sla, inc)` | per-account `{ closedIncidents, resolutionBreaches, slaMetPct, rag }` |
| `processEntityProfile(name, type, inc, sla)` | 360° profile for an agent/account/group (drill-down modal) |
| `processRiskWatch(inc, sla)` | `{ accounts, regions, agents }` early-warning lists |
| `pctChange(curr, prev)` | signed % delta (null-safe) |
| `prepareReportContext(t)` | aggregated metrics object for the AI briefing |

> **Legacy `*` (non-V2) variants** (`processOverallSLA`, `processSLAPerformanceTrend`,
> `processAgentDetailedPerformance`, `processAvgResolutionByDimension`) remain for backward
> compatibility but are **not** used by the live tabs. Prefer the V2 functions.

---

## 5. Filtering (`services/filterService.ts`)

- `extractFilterOptions(tickets)` → years/months/quarters/weeks/regions/accounts.
- `filterTickets(tickets, filters)` → applies region + account + time. Time dimension is
  one of `Year | Quarter | Month | Week | Custom`. `Custom` filters by absolute
  `dateFrom`/`dateTo`; the others match on `opened_at`.
- `getPreviousPeriodFilters(filters)` → the comparable prior period (previous year for a
  single Year; the immediately-preceding equal window for Custom; otherwise `null`).
- `describePreviousPeriod(filters)` → label like `"vs 2025"`.

These power both the metric-card **deltas** and the **compare mode**.

---

## 6. App state & cross-cutting UI

- **URL sync** (`services/urlState.ts`) — `{tab, filters}` ↔ query string
  (`?tab=sla&tv=2026&rg=...&from=...&to=...`). `App` seeds initial state from the URL and
  rewrites it via `history.replaceState` on change → views are shareable & refresh-safe.
- **Compare mode** (`context/ComparisonContext.tsx`) — provides
  `{ compareMode, prevTickets, prevSlaRows, label }`. `ChartWrapper` consumes it; tag a
  wrapper `source="sla"` so it pairs with `prevSlaRows` (not `prevTickets`).
  ⚠ Import the context with the **`.tsx`** extension everywhere (mismatched specifiers
  create two module instances and break context).
- **Deltas** — `MetricCard` accepts `delta`, `deltaLabel`, `deltaUnit ('%'|'pts')`,
  `deltaGoodWhen ('up'|'down'|'neutral')` and renders a colored trend chip.
- **Toasts** (`services/toastBus.ts` + `components/ToastContainer.tsx`) — module-level
  pub/sub so non-React code (e.g. `azureService`) can raise toasts; deduped within 5s.
- **Entity drill-down** (`EntityDetailModal`) — opened from agent names (Team table) and
  account names (Account Scorecard, Risk Watchlist).
- **Risk Watchlist** (`RiskWatchlistPanel`) — slide-over from the header bell; badge shows
  the alert count for the current scope.

---

## 7. AI integration (`services/azureService.ts`)

- `generateChartInsight`, `generateExecutiveSummary`, `generateComprehensiveReport` all
  call `callAzureAI(messages)` → `POST /api/ai-proxy`.
- Request body uses **`max_completion_tokens`** (GPT-5.x / o-series reject `max_tokens`),
  plus `temperature` and `top_p`.
- Responses are cleaned (`cleanAIResponse`) to strip markdown/encoding artifacts; summaries
  are cached in-memory by `tab + metrics`. Failures log a readable message and raise a toast.
- Per-chart prompt overrides come from `services/chart_prompts.csv` via `chartPrompts.ts`.

---

## 8. Word export (`services/reportGenerator.ts` + `HiddenReportView`)

`generateWordReport(incidents, slaRows, withAI, onProgress)` iterates `REPORT_CONFIG`
(`{ id, title, processor(incidents, slaRows) }`), screenshots the corresponding offscreen
chart in `HiddenReportView` via `html2canvas`, and assembles a `.docx`. SLA/efficiency
charts use the V2 processors so the report matches the live UI. With `withAI`, each chart
gets an AI "Strategic Narrative".

---

## 9. How to add a new chart

1. **Data**: add a pure processor to `dataProcessor.ts` — `(tickets, secondary?) => data`.
   Use the Incident set for volume/aging/team; the SLA set (+ Incident denominator) for SLA.
   Don't dedupe SLA rows.
2. **View**: create a Recharts component in `components/charts/` taking `{ data, onDrillDown? }`.
3. **Place** it in the relevant tab via `ChartWrapper`:
   ```tsx
   <ChartWrapper
     rawTickets={slaRows} source="sla"        // omit source for incident charts
     secondaryTickets={tickets}                // only if the processor needs a denominator
     filterOptions={filterOptions}
     processData={myProcessor}
     renderChart={(d) => <MyChart data={d} onDrillDown={onDrillDown} />}
     title="My Chart"
   />
   ```
4. **(Optional) report**: add a `REPORT_CONFIG` entry + a matching node in `HiddenReportView`.
5. **(Optional) AI prompt**: add a row to `services/chart_prompts.csv` keyed by the title.

---

## 10. Environment, scripts, gotchas

- **Run**: `npm install` then `npm start` (`node server.js`). No build/test scripts are defined.
- **Env**: `.env` from `.env.example` (Azure creds + `PORT`).
- **Dead/parked code** (safe to ignore or remove): `services/geminiService.ts` (deprecated),
  `components/ChatBot.tsx` (stub), `components/tabs/AdminTab.tsx` (deactivated),
  `components/StaffingSimulator.tsx` (unused; the live simulator is `ScenarioPlayground`),
  `vite.config.ts` (not used by `npm start`).
- **Line endings**: repo is authored LF; on Windows git may convert to CRLF on checkout
  (harmless warnings).
- **Charts in inactive/background tabs**: the count-up animation in `MetricCard` falls back
  to the final value if `requestAnimationFrame` is throttled (backgrounded tab) — by design.
