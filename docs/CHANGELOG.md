# Changelog — ITSM KPI Dashboard

Notable changes, newest first. This project doesn't use formal semver tags yet; entries
are grouped by the work phase that delivered them.

---

## Dual-source migration & logic correction

The dashboard moved from a single Excel input to **two authoritative sources** (Incident
table + Task SLA table), and the KPI logic was corrected to match the business
"Report vs Data Logic" specification.

**Data layer**
- Server now serves two endpoints: `GET /api/incident-data` (`Data/Incident_Dump.xlsx`,
  sheet `Page 1`) and `GET /api/sla-data` (`Data/SLA_Dump.xlsx`, sheet `SLA Dump`).
  `GET /api/ticket-data` kept as a legacy alias.
- Added `normalizeIncidentData` / `normalizeSlaData`. SLA rows now carry `target`,
  `breach_time`, `duration_seconds`, and derived `business_elapsed_hours`.
- `getShortAssignmentGroup` (e.g. `UK_GUD_FIN_1` → `FIN`); SLA processors no longer dedupe
  by ticket number.
- **Canonical data filenames** `Incident_Dump.xlsx` / `SLA_Dump.xlsx` — refreshing data
  needs no code change.

**Corrected KPIs**
- **SLA Met %** = `100 − (breaches ÷ incidents-closed) × 100` (`processOverallSLAv2`,
  `processSLAPerformanceTrendV2`), sourced from SLA rows with the Incident table as denominator.
- **Avg Resolution Time** now uses **business-elapsed hours** (`processAvgResolutionByDimensionV2`).
- **Efficiency Score** is a RAG status on Resolution SLA Met % (GREEN ≥85, AMBER 80–85, RED <80).
- **Top Performer** uses the Incident `Closed` date and `Assigned to` (excludes System-Admin
  auto-close noise).
- **Total Active Agents** counts **distinct agents with ≥1 open ticket** (an agent on N
  tickets counts once).
- **Team SLA** metrics (Agent SLA %, Agents <80 %, Avg Team SLA, Agent SLA chart) now come
  from the Task SLA table (`processAgentDetailedPerformanceV2`, `processAgentSlaStats`).
- Removed the "Response SLA Volume" and "Resolution SLA Volume" charts per spec.
- Assignment-group displays use the short name.

**Bug fix**
- Azure proxy requests now send `max_completion_tokens` (GPT-5.x rejects `max_tokens`) —
  this had been failing **all** AI features.

---

## Tier 1 — analysis & UX features

- **URL-synced state** — tab + filters serialize to the query string; views are shareable
  and refresh-safe (`services/urlState.ts`).
- **Custom date-range** — a 5th time dimension with from/to pickers.
- **Active-filter pills** — removable chips for every active filter.
- **Period-over-period deltas** — metric cards show "vs previous year" / "vs prior period"
  (points for SLA %, % change for counts).
- **Account RAG Scorecard** — per-account closed volume + Resolution SLA % + RAG (SLA tab).
- **Toasts + skeleton** — `toastBus`/`ToastContainer` surface AI/data errors; a
  dashboard-shaped skeleton replaces the bare initial spinner. Readable AI error logging.

---

## Tier 2 — advanced features

- **Dual-source Word report** — `reportGenerator` + `HiddenReportView` now take both
  datasets; exported SLA/efficiency charts match the live UI (V2 processors).
- **Entity drill-down modal** — click an agent (Team table) or account (Scorecard /
  Watchlist) for a 360° profile: volume trend, by-priority, related entities, SLA %,
  recent tickets (`processEntityProfile`, `EntityDetailModal`).
- **Risk Watchlist** — header slide-over (with count badge) flagging at-risk accounts,
  regions with rising breach rates, and agents with declining compliance (`processRiskWatch`,
  `RiskWatchlistPanel`).
- **Side-by-side period comparison** — a "Compare vs {period}" toggle renders every chart
  Current-vs-Previous (`context/ComparisonContext`, `ChartWrapper` `source` tagging).

---

## Documentation & repository hygiene

- Rewrote `README.md` for the Azure + dual-file setup.
- Added `docs/`: `SOLUTION_DESIGN.md`, `TECHNICAL_REFERENCE.md`, `DATA_DICTIONARY.md`,
  this changelog.
- Added `.env.example`; hardened `.gitignore` to exclude `.env`, `*.local`, `.claude/`,
  and all `Data/*.xlsx` (secrets and confidential data are never committed).

---

## Known open items (business sign-off needed)

- Projected Aging (Next 30 Days) forecast model.
- Response/Resolution Breach Rate by Priority formula.
- Risk-watchlist thresholds (rising-MoM / ≥10 pp drop) are heuristic.
