export interface RawTicket {
  number: string;
  state: string;
  account?: string;
  region?: string;
  opened_at: string | Date;
  closed_at?: string | Date;
  priority?: string;
  has_breached?: boolean;
  assignment_group?: string;
  // Short-display version of assignment_group (e.g. "UK_GUD_FIN_1" -> "FIN").
  // Populated by the normalizers so chart components can render it directly.
  assignment_group_short?: string;
  assigned_to?: string;
  business_elapsed_percentage?: number;
  // From Task SLA - Duration column in seconds (the full SLA window, e.g. 64800s = 18h).
  duration_seconds?: number;
  // Derived: Business-hour elapsed time in HOURS, computed by the SLA normalizer as
  // duration_seconds * business_elapsed_percentage / 100 / 3600. This is the
  // business-hours measure (excludes pauses + non-working hours) used by the
  // Avg Resolution Time chart per business spec.
  business_elapsed_hours?: number;
  sla_definition?: string;
  // From the Task SLA table - 'Response' or 'Resolution'. Empty on Incident rows.
  target?: 'Response' | 'Resolution' | string;
  // From the Task SLA table - when the SLA is/was due to breach. Empty on Incident rows.
  breach_time?: string | Date;
  stage?: string;
  [key: string]: any;
}

// Source-tagged ticket arrays used by App and tabs after fetch.
// Both arrays are normalized into RawTicket[] for compatibility with existing chart code.
export interface DualSourceData {
  incidents: RawTicket[];
  slaRows: RawTicket[];
}

export interface AggregatedData {
  name: string;
  value: number;
  color?: string; 
  payload?: any;
  [key: string]: any;
}

export interface TrendData {
  date: string;
  opened: number;
  closed: number;
  breached: number;
  backlog?: number;
  forecast?: number;
  [key: string]: any;
}

export interface SlaTrendData {
  date: string;
  slaMetPct: number;
  volume: number;
}

export interface HeatmapData {
  day: string;
  hour: number;
  value: number;
}

export interface DataQualityMetric {
  field: string;
  missingCount: number;
  completeness: number;
  status: 'Good' | 'Warning' | 'Critical';
}

export interface AgentMetric {
    name: string;
    resolved: number;
    active: number;
    avgTime: number; // hours
    slaCompliance: number; // percentage
    contribution: number; // percentage of total resolved
}

export interface AccountScore {
    account: string;
    closedIncidents: number;
    resolutionBreaches: number;
    slaMetPct: number;
    rag: 'GREEN' | 'AMBER' | 'RED';
}

export interface RiskItem {
    name: string;
    severity: 'RED' | 'AMBER';
    current: number;          // current metric value (Met % or breach rate)
    previous: number | null;  // prior-period value, null if not applicable
    note: string;             // human-readable explanation
    entityType?: 'account' | 'agent'; // set when the item can open a drill-down profile
}

export interface RiskWatch {
    accounts: RiskItem[];
    regions: RiskItem[];
    agents: RiskItem[];
    total: number;
}

export type EntityType = 'agent' | 'account' | 'group';

export interface EntityProfile {
    name: string;
    type: EntityType;
    total: number;
    closed: number;
    active: number;
    slaCompliance: number | null;      // Resolution SLA Met %, null if no SLA data
    avgResolutionHours: number | null; // business-hours avg, null if none
    monthly: { date: string; opened: number; closed: number }[];
    byPriority: AggregatedData[];
    breakdown: AggregatedData[];        // top related entities (accounts for an agent, agents for an account)
    breakdownLabel: string;
    recent: { number: string; state: string; priority: string; opened: string; account: string; region: string }[];
}

export enum LoadingState {
  IDLE = 'IDLE',
  LOADING = 'LOADING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR',
}

export type DrillDownHandler = (filterKey: string, filterValue: any) => void;

export interface ChartProps {
  data: any[];
  onDrillDown?: DrillDownHandler;
  title?: string;
  subTitle?: string;
}

export interface FilterOptions {
  years: string[];
  months: string[];
  quarters: string[];
  weeks: string[];
  regions: string[];
  accounts: string[];
}

export type TimeDimension = 'Year' | 'Quarter' | 'Month' | 'Week' | 'Custom';

export interface FilterState {
  timeDimension: TimeDimension;
  timeValues: string[];
  // Used only when timeDimension === 'Custom'. ISO 'YYYY-MM-DD' strings.
  dateFrom?: string;
  dateTo?: string;
  regions: string[];
  accounts: string[];
}

export const INITIAL_FILTER_STATE: FilterState = {
  timeDimension: 'Year',
  timeValues: [],
  dateFrom: undefined,
  dateTo: undefined,
  regions: [],
  accounts: [],
};

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}

export interface ReportChartConfig {
  id: string;
  title: string;
  // Receives both sources; incident-based charts use the first arg, SLA-based the second.
  processor: (incidents: RawTicket[], slaRows: RawTicket[]) => any;
}