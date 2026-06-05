# Data Dictionary & Business Rules — ITSM KPI Dashboard

> The authoritative mapping of **which chart reads which source and field**, plus the
> exact **business formulas**. Derived from the business "Report vs Data Logic"
> specification. When a future requirement changes a definition, update it here first.

---

## 1. Source files

| Logical name | File (canonical) | Sheet | Grain | Approx. rows |
|---|---|---|---|---|
| **Incident table** | `Data/Incident_Dump.xlsx` | `Page 1` | One row per **incident** | ~28,000 |
| **Task SLA table** | `Data/SLA_Dump.xlsx` | `SLA Dump` | One row per **(incident × SLA target)** — each incident appears twice (Response + Resolution) | ~28,000 |

> Because the SLA table has two rows per incident, **SLA processors must not deduplicate
> by ticket number** — each row is a distinct SLA event. Incident processors *do* dedupe
> via `getUniqueTickets`.

---

## 2. Incident table — columns

| Column | Used as (`RawTicket`) | Used for |
|---|---|---|
| `Number` | `number` | identity / dedup |
| `Created` | `opened_at` | opened counts, aging, trends, heatmap |
| `Closed` | `closed_at` | closed counts, backlog, **Top Performer**, resolution time |
| `Account` | `account` | volume by account, accounts/region, scorecard |
| `Region` | `region` | regional breakdowns |
| `Priority` | `priority` (→ `P1 Critical`…`P5 Planning`) | priority mix, aging by priority |
| `State` / `Incident state` | `state` | open/closed classification, status chart |
| `Assignment group` | `assignment_group` (+ `_short`) | group workload (short name e.g. `FIN`) |
| `Assigned to` | `assigned_to` | **agent** identity (Team tab, active agents) |
| `Caller`, `Category`, `Active`, `Support Manager`, `Sold Product`, `Parent`, `Migrated` | passthrough | not currently charted |

> Per spec, agent attribution uses **`Assigned to`** — *not* "Resolved by"/"Closed by",
> which can be `System Admin` for auto-resolve/auto-close.

---

## 3. Task SLA table — columns

| Column | Used as (`RawTicket`) | Used for |
|---|---|---|
| `Task` | `number` | links to the incident's `Number` |
| `Target` | `target` (`Response`/`Resolution`) | splits Response vs Resolution SLAs |
| `Has breached` | `has_breached` (bool) | breach counts/rates, Met % |
| `Breach time` | `breach_time` | month-bucketing of breaches |
| `Duration` | `duration_seconds` | base for business-elapsed time |
| `Business elapsed percentage` | `business_elapsed_percentage` | base for business-elapsed time |
| `Priority` | `priority` | SLA status by priority, breach rate by priority |
| `Region` | `region` | breach count by region |
| `Account` | `account` | account scorecard, risk watchlist |
| `Assignment group` | `assignment_group` (+ `_short`) | top breaching groups |
| `Assigned to` | `assigned_to` | per-agent SLA compliance |
| `Closed` | `closed_at` | "finalized" detection |
| `SLA definition` | `sla_definition` | fallback Response/Resolution detection |
| `Created`, `Start time`, `Stop time`, `Stage`, `Contractual`, `Type`, `Contract`, `Business time left`, `Created by`, `Closed by`, `Resolved`, `Resolved by` | passthrough | not directly charted |

**Derived field:** `business_elapsed_hours = Duration × (Business elapsed percentage / 100) / 3600`.
Using the percentage (not `Duration − Business time left`) preserves overrun on breached
SLAs (where elapsed % > 100).

---

## 4. Chart → source → field mapping

### Volume & Workload — **Incident** table
| Chart / KPI | Field(s) | Rule |
|---|---|---|
| Total Unique Accounts | `Account` | distinct count |
| Opened Tickets | `Created` | count in scope |
| Closed Tickets | `Closed` | count where `Closed` present in scope |
| Open Backlog | `Created`, `Closed` | **Opened − Closed** in scope |
| Opened vs Closed Trend | `Created`, `Closed` | per-month |
| Ticket Volume by Account | `Account` | top-N |
| Open Ticket Status | `State` | open tickets only |
| Priority Distribution | `Priority` | normalized bands |
| Open Ticket Aging | `Created` vs today | age buckets for non-closed |
| Assignment Group Volume | `Assignment group` | **short name** (e.g. `FIN`) |
| Accounts per Region | `Region`, `Account` | distinct accounts per region |
| Aging >30d by Region/Priority/Account | `Created`, dimension | open + age > 30d |
| Projected Aging (30d) | — | ⚠ heuristic, business-unconfirmed |

### SLA Performance — **Task SLA** table (+ Incident for denominators)
| Chart / KPI | Field(s) | Rule |
|---|---|---|
| Overall Resolution Met % | SLA `Has breached`+`Target=Resolution`+`Breach time`; Incident `Closed` | **100 − (Resolution breaches ÷ incidents closed) × 100** |
| Overall Response Met % | same, `Target=Response` | **100 − (Response breaches ÷ incidents closed) × 100** |
| Breach Rate | SLA `Has breached` | breached SLA rows ÷ total SLA rows in scope |
| Total Breached | SLA `Has breached=True` | count |
| SLA Status by Priority | `Has breached`, `Priority` | met vs breached per priority |
| Top Breaching Groups | `Has breached`, `Assignment group` | short name |
| Response/Resolution SLA Performance (%) | per-month version of Met % | trend |
| Response/Resolution Breach Count by Region | `Has breached`, `Target`, `Region` | count |
| Response/Resolution Breach Rate by Priority | `Target`, `Priority` | ⚠ formula flagged "to confirm" |
| ~~Response/Resolution SLA Volume~~ | — | **Removed** per spec ("no use to business") |

### Efficiency — **Task SLA** (+ Incident)
| Chart / KPI | Field(s) | Rule |
|---|---|---|
| Avg Resolution Time | `business_elapsed_hours` (Resolution, finalized) | mean business hours |
| Avg Resolution by Region / Priority | same, grouped | mean per dimension |
| Fastest / Slowest Region | same | lowest / highest mean |
| Efficiency Score (RAG) | Resolution Met % | **GREEN ≥85 %, AMBER 80–85 %, RED <80 %** |
| Resolution Time: Met vs Breached | `business_elapsed_hours`, `Has breached` | mean per outcome |
| Agent Account Allocation | Incident `Assigned to`, `Account` | closed tickets, stacked |

### Team Performance — **Incident** (volume) + **Task SLA** (compliance)
| Chart / KPI | Field(s) | Rule |
|---|---|---|
| Top Performer | Incident `Assigned to`, `Closed` | agent with most incidents having a **Closed date** |
| Total Active Agents | Incident `Assigned to`, open state | **distinct agents with ≥1 open ticket** (each counts once) |
| Agents <80 % SLA | SLA `Assigned to`, Resolution compliance | count where compliance < 80 % |
| Avg Team SLA | SLA Resolution compliance | mean across agents with SLA data |
| Agent Performance Matrix | Incident resolved/active/time + SLA compliance | per agent |
| Agent SLA Compliance | SLA `Has breached`, `Assigned to` | met vs breached (finalized) |
| Current Active Workload | Incident open tickets by priority | per agent |

### Account Scorecard / Risk Watchlist — **both**
| Item | Rule |
|---|---|
| Account Scorecard | per account: closed incidents (Incident) + Resolution Met % (SLA) + RAG |
| Risk: Accounts | scorecard accounts that are AMBER/RED with ≥10 closed |
| Risk: Regions | regions whose monthly breach rate **rose** latest-vs-prior month |
| Risk: Agents | agents whose monthly Resolution compliance **dropped ≥10 pp** latest-vs-prior month |

---

## 5. Business rules (authoritative formulas)

**SLA Met %** (per target, per scope)
```
breaches  = SLA rows where Has breached = True AND Target = <type>   (bucketed by Breach time month)
closed    = unique incidents with a Closed date in the same scope/month   (Incident table)
Breach %  = breaches / closed * 100
Met %     = 100 − Breach %
```
*Example (business spec): Mar-26 UKEU, 13 Resolution breaches, 593 incidents closed →
13/593×100 = 2.19 % breach → 97.81 % met.*

**Average Resolution Time** = mean of `business_elapsed_hours` over **finalized**
(`Has breached` OR closed) Resolution-target SLA rows. Business hours only (excludes
pauses + non-working time).

**RAG (accounts & efficiency score)**: `GREEN ≥ 85 %`, `AMBER ≥ 80 % and < 85 %`, `RED < 80 %`
(Resolution SLA Met %).

**Open Backlog** = incidents opened in scope − incidents closed in scope.

**Top Performer** = agent (`Assigned to`) with the most incidents carrying a `Closed`
date in scope. Excludes Resolved-By/Closed-By (can be System Admin).

**Total Active Agents** = count of distinct `Assigned to` among **open** incidents; an
agent on 10 open tickets contributes **1**.

**Assignment group short name** = segment before a trailing numeric suffix
(`UK_GUD_FIN_1` → `FIN`; `UKEU_Service Desk` → `Service Desk`).

**Period-over-period delta** shown only for a single Year (vs previous year) or a Custom
range (vs the immediately-preceding equal window). SLA % cards show **percentage points**;
count cards show **% change**.

---

## 6. Flagged / unconfirmed (do not "fix" without business sign-off)

| Item | Status |
|---|---|
| Projected Aging (Next 30 Days) | Forecast heuristic; business has not defined the model. |
| Response/Resolution Breach Rate by Priority | Formula flagged "to be confirmed"; current behaviour retained. |
| Region/Agent risk thresholds | Heuristic (rising MoM / ≥10 pp drop) — tune with business input. |
