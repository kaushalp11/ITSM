
import { RawTicket, AggregatedData, TrendData, HeatmapData, SlaTrendData, DataQualityMetric, AgentMetric, AccountScore, EntityProfile, EntityType, RiskItem, RiskWatch } from '../types';

// --- Helpers ---

export const parseDate = (d: any): Date | null => {
  if (!d) return null;
  if (d instanceof Date) return d;
  if (typeof d === 'number') {
    // Excel serial date handling
    return new Date((d - 25569) * 86400 * 1000);
  }
  
  // Fast path for ISO strings or standard date strings
  if (typeof d === 'string') {
      const trimmed = d.trim();
      // Try standard constructor first for ISO formats
      const directParse = new Date(trimmed);
      if (!isNaN(directParse.getTime()) && trimmed.includes('-')) {
          return directParse;
      }

      // Handle common ServiceNow/Excel formats: DD-MM-YY HH:mm, DD/MM/YYYY
      const ddmmyyRegex = /^(\d{1,2})[-/.](\d{1,2}|[a-zA-Z]+)[-/.](\d{2,4})(?:\s+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/;
      const match = trimmed.match(ddmmyyRegex);
      
      if (match) {
        const day = parseInt(match[1], 10);
        let month = 0;
        const monthStr = match[2];
        if (isNaN(parseInt(monthStr))) {
           // Handle text month like "Jan"
           month = new Date(`${monthStr} 1, 2000`).getMonth();
        } else {
           month = parseInt(monthStr, 10) - 1; 
        }

        let year = parseInt(match[3], 10);
        if (year < 100) year += 2000; 
        
        const hour = match[4] ? parseInt(match[4], 10) : 0;
        const min = match[5] ? parseInt(match[5], 10) : 0;
        const sec = match[6] ? parseInt(match[6], 10) : 0;
        
        const date = new Date(year, month, day, hour, min, sec);
        return isNaN(date.getTime()) ? null : date;
      }
  }

  return null;
};

// --- Assignment Group Short-Name Helper ---
// Business asked: show only the short segment (e.g. "UK_GUD_FIN_1" -> "FIN").
// Convention based on samples: segments are joined with "_"; the practice/function code
// is the segment immediately before the trailing numeric suffix.
//   "UK_GUD_FIN_1"      -> "FIN"
//   "ME_HLT_HCM_1"      -> "HCM"
//   "UKEU_Service Desk" -> "Service Desk" (last segment, no trailing number)
//   "Unassigned"        -> "Unassigned"
export const getShortAssignmentGroup = (raw: any): string => {
    if (raw === null || raw === undefined) return 'Unassigned';
    const s = String(raw).trim();
    if (!s) return 'Unassigned';
    const parts = s.split('_').map(p => p.trim()).filter(Boolean);
    if (parts.length === 0) return s;
    // If the last segment is purely numeric, the meaningful short name is the prior segment.
    const last = parts[parts.length - 1];
    if (/^\d+$/.test(last) && parts.length >= 2) return parts[parts.length - 2];
    return parts[parts.length - 1];
};

// --- Priority Normalization Helper ---
const normalizePriority = (raw: string): string => {
    if (!raw) return 'Unknown';
    const lower = raw.toLowerCase();
    
    if (lower.includes('critical') || lower.includes('p1') || lower.includes('1')) return 'P1 Critical';
    if (lower.includes('high') || lower.includes('p2') || lower.includes('2')) return 'P2 High';
    if (lower.includes('moderate') || lower.includes('medium') || lower.includes('p3') || lower.includes('3')) return 'P3 Moderate';
    if (lower.includes('low') || lower.includes('p4') || lower.includes('4')) return 'P4 Low';
    if (lower.includes('planning') || lower.includes('p5') || lower.includes('5')) return 'P5 Planning';
    
    return raw; 
};

// --- Data Deduplication Helper ---
export const getUniqueTickets = (tickets: RawTicket[]): RawTicket[] => {
    const seen = new Set<string>();
    return tickets.filter(t => {
        if (t.number && t.number !== 'UNK') {
            if (seen.has(t.number)) return false;
            seen.add(t.number);
        }
        return true;
    });
};

// --- ETL / Data Normalization Logic ---
// We now have TWO source files. Each is normalized into RawTicket[] so the existing
// chart components keep working. The differences:
//   - INCIDENT file: one row per incident. has_breached/target/breach_time are absent.
//   - TASK SLA file: one row per (incident, SLA target). has_breached/target/breach_time
//                    populated; sla_definition holds the SLA name; `number` is the linked
//                    incident number (the file's "Task" column).

type SourceType = 'incident' | 'sla';

const buildKeyMap = (rawData: any[]) => {
    const sampleRow = rawData[0];
    const keys = Object.keys(sampleRow);

    const findKey = (candidates: string[]): string | undefined => {
        for (const cand of candidates) {
            const match = keys.find(k => k.toLowerCase() === cand.toLowerCase());
            if (match) return match;
        }
        for (const cand of candidates) {
            const match = keys.find(k => k.toLowerCase().includes(cand.toLowerCase()));
            if (match) return match;
        }
        return undefined;
    };

    return {
        number:      findKey(['number', 'ticket', 'task', 'incident', 'case', 'reference', 'id']),
        state:       findKey(['state', 'incident state', 'status', 'stage']),
        account:     findKey(['account', 'company', 'customer', 'organization', 'partner']),
        region:      findKey(['region', 'location', 'geography', 'territory']),
        priority:    findKey(['priority', 'severity', 'urgency']),
        group:       findKey(['assignment group', 'group', 'assigned to group', 'support group']),
        agent:       findKey(['assigned to', 'assignee', 'engineer', 'owner', 'agent']),
        breached:    findKey(['has breached', 'breached', 'met sla', 'sla breached']),
        target:      findKey(['target', 'sla type']),
        breachTime:  findKey(['breach time', 'breach_time', 'breach']),
        elapsed:     findKey(['business elapsed percentage', 'elapsed percentage', 'elapsed']),
        duration:    findKey(['duration', 'sla duration', 'total duration']),
        opened:      findKey(['created', 'opened', 'start time', 'submitted', 'sys_created_on']),
        closed:      findKey(['closed', 'resolved', 'stop time', 'end time', 'completed', 'sys_updated_on']),
        sla:         findKey(['sla definition', 'sla definition/name', 'sla name', 'definition'])
    };
};

const normalizeRows = (rawData: any[], source: SourceType): RawTicket[] => {
    if (!rawData || rawData.length === 0) return [];
    const keyMap = buildKeyMap(rawData);

    return rawData.map((row: any) => {
        const getValue = (key: string | undefined) => key ? row[key] : undefined;

        const rawOpen = getValue(keyMap.opened);
        const rawClose = getValue(keyMap.closed);
        const rawPriority = getValue(keyMap.priority) || '4 - Low';
        const rawGroup = getValue(keyMap.group);

        // has_breached only meaningful for SLA rows. Excel boolean may arrive as
        // true/false, "TRUE"/"FALSE", or "Yes"/"No".
        let hasBreached = false;
        if (source === 'sla') {
            const raw = getValue(keyMap.breached);
            const s = String(raw).trim().toLowerCase();
            hasBreached = s === 'true' || s === 'yes' || s === '1';
        }

        // target / breach_time only on SLA rows
        const rawTarget = source === 'sla' ? getValue(keyMap.target) : undefined;
        const rawBreachTime = source === 'sla' ? getValue(keyMap.breachTime) : undefined;

        // Duration (seconds) + Business elapsed % are only on SLA rows. Derive
        // business_elapsed_hours = Duration * pct/100 / 3600. Using percentage rather
        // than (Duration - timeLeft) so breached SLAs (pct > 100) keep their overrun.
        let durationSeconds: number | undefined;
        let businessElapsedHours: number | undefined;
        const elapsedPctNum = parseFloat(getValue(keyMap.elapsed));
        if (source === 'sla') {
            const dRaw = parseFloat(getValue(keyMap.duration));
            if (Number.isFinite(dRaw)) durationSeconds = dRaw;
            if (Number.isFinite(dRaw) && Number.isFinite(elapsedPctNum)) {
                businessElapsedHours = (dRaw * (elapsedPctNum / 100)) / 3600;
            }
        }

        const groupStr = rawGroup ? String(rawGroup) : 'Unassigned';

        return {
            number: getValue(keyMap.number) || 'UNK',
            state: getValue(keyMap.state) || 'Open',
            account: getValue(keyMap.account) || 'Unknown',
            region: getValue(keyMap.region) || 'Unassigned',
            priority: normalizePriority(rawPriority),
            assignment_group: groupStr,
            assignment_group_short: getShortAssignmentGroup(groupStr),
            assigned_to: getValue(keyMap.agent) || 'Unassigned',
            has_breached: hasBreached,
            target: rawTarget ? String(rawTarget) : undefined,
            breach_time: rawBreachTime ? (parseDate(rawBreachTime) || undefined) : undefined,
            business_elapsed_percentage: Number.isFinite(elapsedPctNum) ? elapsedPctNum : 0,
            duration_seconds: durationSeconds,
            business_elapsed_hours: businessElapsedHours,
            opened_at: parseDate(rawOpen) || new Date(),
            closed_at: rawClose ? parseDate(rawClose) || undefined : undefined,
            sla_definition: getValue(keyMap.sla) || ''
        };
    });
};

export const normalizeIncidentData = (rawData: any[]): RawTicket[] => normalizeRows(rawData, 'incident');
export const normalizeSlaData = (rawData: any[]): RawTicket[] => normalizeRows(rawData, 'sla');

// Legacy entry point - manual file uploads still call this. Default to incident-style
// normalization since the Volume tab is the primary view for uploads.
export const normalizeTicketData = (rawData: any[]): RawTicket[] => normalizeRows(rawData, 'incident');

export const isOpen = (t: RawTicket) => {
    if (t.closed_at) return false;
    const s = (t.state || '').toLowerCase();
    const closedStates = ['closed', 'resolved', 'cancelled', 'completed'];
    return !closedStates.some(cs => s.includes(cs));
};

export const isClosed = (t: RawTicket) => {
    if (t.closed_at) return true;
    const s = (t.state || '').toLowerCase();
    const closedStates = ['closed', 'resolved', 'completed', 'cancelled'];
    return closedStates.some(cs => s.includes(cs));
};

// Prefer the explicit `target` field (from the Task SLA table). Fall back to the
// sla_definition string only if target is absent (legacy uploads).
const isResponseSLA = (t: RawTicket) => {
    if (t.target) return String(t.target).toLowerCase() === 'response';
    const def = (t.sla_definition || '').toLowerCase();
    return def.includes('response');
};

const isResolutionSLA = (t: RawTicket) => {
    if (t.target) return String(t.target).toLowerCase() === 'resolution';
    const def = (t.sla_definition || '').toLowerCase();
    // Legacy fallback: rows with NO SLA metadata (i.e. plain Incident rows) used to
    // pass this filter under the old "anything-not-response counts as resolution"
    // semantics. Preserve that so Efficiency-tab charts (Avg Resolution Time etc.)
    // keep working on incident data. SLA-tab rows always have `target` set so they
    // never hit this branch.
    if (!def) return true;
    return def.includes('resolution');
};

// --- Core Processors ---

export const processStatusData = (tickets: RawTicket[]): AggregatedData[] => {
  const statusCounts: Record<string, number> = {};
  const uniqueTickets = getUniqueTickets(tickets);
  
  uniqueTickets.forEach(t => {
    if (isOpen(t)) {
        let status = t.state || 'Unknown';
        statusCounts[status] = (statusCounts[status] || 0) + 1;
    }
  });
  return Object.entries(statusCounts).map(([name, value]) => ({ name, value }));
};

export const processTicketCounts = (tickets: RawTicket[]) => {
    const uniqueTickets = getUniqueTickets(tickets);
    
    const total = uniqueTickets.length;
    const closed = uniqueTickets.filter(t => isClosed(t)).length;
    
    return {
        total: total,
        closed: closed,
        opened: total
    };
};

// New logic per Report vs Data Logic spec:
//   "Incidents Opened in a particular month, LESS Incidents Closed in a particular month"
// Aggregated over the filtered set: opened-in-scope minus closed-in-scope.
// `tickets` is expected to be the already-filtered incident set.
export const processBacklogKPI = (tickets: RawTicket[]) => {
    const uniqueTickets = getUniqueTickets(tickets);
    const opened = uniqueTickets.filter(t => parseDate(t.opened_at)).length;
    const closed = uniqueTickets.filter(t => isClosed(t)).length;
    return Math.max(0, opened - closed);
};

export const processUniqueCount = (tickets: RawTicket[], field: keyof RawTicket): number => {
  const uniqueValues = new Set<string>();
  tickets.forEach(t => {
    const val = t[field];
    if (val && val !== 'Unassigned' && val !== 'Unknown') {
      uniqueValues.add(String(val));
    }
  });
  return uniqueValues.size;
};

// --- V2: Overall SLA Met% using new spec formula ---
// Met% = 100 - (Breached SLA rows of target / Incidents Closed) * 100
//
// Numerator: SLA rows where Target=type AND Has Breached=True, optionally bucketed by
//            month-of-Breach Time for the "Best Month" calculation.
// Denominator: count of Incidents (unique) closed in the same month.
//
// Returns the existing { overall, bestMonth, bestVal } shape so MetricCard can use it
// unchanged.
export const processOverallSLAv2 = (
    slaRows: RawTicket[],
    incidents: RawTicket[],
    type: 'Response' | 'Resolution'
): { overall: string; bestMonth: string; bestVal: string | number } => {
    const targetFn = type === 'Response' ? isResponseSLA : isResolutionSLA;
    const monthKey = (d: Date) => d.toLocaleString('default', { month: 'short', year: 'numeric' });

    // Closed incident count per month (denominator).
    const closedPerMonth: Record<string, number> = {};
    let closedTotal = 0;
    getUniqueTickets(incidents).filter(isClosed).forEach(t => {
        const d = parseDate(t.closed_at);
        if (!d) return;
        const key = monthKey(d);
        closedPerMonth[key] = (closedPerMonth[key] || 0) + 1;
        closedTotal++;
    });

    // Breach count per month (numerator).
    const breachPerMonth: Record<string, number> = {};
    let breachTotal = 0;
    slaRows.filter(t => targetFn(t) && t.has_breached).forEach(t => {
        // Prefer Breach Time, fall back to closed/opened so old rows still bucket somewhere.
        const d = parseDate(t.breach_time) || parseDate(t.closed_at) || parseDate(t.opened_at);
        if (!d) return;
        const key = monthKey(d);
        breachPerMonth[key] = (breachPerMonth[key] || 0) + 1;
        breachTotal++;
    });

    if (closedTotal === 0) return { overall: '0', bestMonth: 'N/A', bestVal: 0 };

    const overallBreachPct = (breachTotal / closedTotal) * 100;
    const overall = (100 - overallBreachPct).toFixed(1);

    // Best month = highest Met% (i.e. lowest breach ratio) among months that had any closed incidents.
    let bestMonth = 'N/A';
    let bestVal = -1;
    Object.entries(closedPerMonth).forEach(([m, closed]) => {
        const breached = breachPerMonth[m] || 0;
        const metPct = 100 - (breached / closed) * 100;
        if (metPct > bestVal) {
            bestVal = metPct;
            bestMonth = m;
        }
    });

    return { overall, bestMonth, bestVal: bestVal === -1 ? 0 : bestVal.toFixed(1) };
};

// --- V2: SLA Performance Trend using new spec formula ---
// Per-month series with: slaMetPct = 100 - (breach_in_month / closed_in_month) * 100
// `volume` = total incidents closed in that month (matches the spec's denominator).
export const processSLAPerformanceTrendV2 = (
    slaRows: RawTicket[],
    incidents: RawTicket[],
    type: 'Response' | 'Resolution'
): SlaTrendData[] => {
    const targetFn = type === 'Response' ? isResponseSLA : isResolutionSLA;
    const ymKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

    const closedPerMonth: Record<string, number> = {};
    getUniqueTickets(incidents).filter(isClosed).forEach(t => {
        const d = parseDate(t.closed_at);
        if (!d) return;
        const key = ymKey(d);
        closedPerMonth[key] = (closedPerMonth[key] || 0) + 1;
    });

    const breachPerMonth: Record<string, number> = {};
    slaRows.filter(t => targetFn(t) && t.has_breached).forEach(t => {
        const d = parseDate(t.breach_time) || parseDate(t.closed_at) || parseDate(t.opened_at);
        if (!d) return;
        const key = ymKey(d);
        breachPerMonth[key] = (breachPerMonth[key] || 0) + 1;
    });

    // Union of months that have either a closed incident or a breach.
    const months = new Set<string>([...Object.keys(closedPerMonth), ...Object.keys(breachPerMonth)]);

    return Array.from(months).map(m => {
        const closed = closedPerMonth[m] || 0;
        const breached = breachPerMonth[m] || 0;
        // If a month has breaches but zero closed incidents (data gap) treat met% as 0
        // rather than dividing by zero.
        const breachPct = closed > 0 ? (breached / closed) * 100 : (breached > 0 ? 100 : 0);
        return {
            date: m,
            slaMetPct: parseFloat((100 - breachPct).toFixed(1)),
            volume: closed,
        };
    }).sort((a, b) => a.date.localeCompare(b.date));
};

export const processOverallSLA = (tickets: RawTicket[], type: 'Response' | 'Resolution') => {
    // For Overall SLA metrics, we might want to consider all rows (Tasks)
    // But to match other charts, let's deduplicate based on ticket for consistency
    const uniqueTickets = getUniqueTickets(tickets); 
    const filterFn = type === 'Response' ? isResponseSLA : isResolutionSLA;
    const relevant = uniqueTickets.filter(filterFn);
    
    if (relevant.length === 0) return { overall: 0, bestMonth: 'N/A', bestVal: 0 };

    let met = 0;
    const monthStats: Record<string, {total: number, met: number}> = {};

    relevant.forEach(t => {
        if (!t.has_breached) met++;
        
        const d = parseDate(t.closed_at || t.opened_at);
        if (d) {
             const key = d.toLocaleString('default', { month: 'short', year: 'numeric' });
             if (!monthStats[key]) monthStats[key] = { total: 0, met: 0 };
             monthStats[key].total++;
             if (!t.has_breached) monthStats[key].met++;
        }
    });

    const overall = ((met / relevant.length) * 100).toFixed(1);

    let bestMonth = 'N/A';
    let bestVal = -1;

    Object.entries(monthStats).forEach(([m, stats]) => {
        const pct = (stats.met / stats.total) * 100;
        if (pct > bestVal) {
            bestVal = pct;
            bestMonth = m;
        }
    });

    return { overall, bestMonth, bestVal: bestVal === -1 ? 0 : bestVal.toFixed(1) };
};

export const processBreachData = (tickets: RawTicket[]): AggregatedData[] => {
  const uniqueTickets = getUniqueTickets(tickets);
  let breached = 0;
  let met = 0;
  uniqueTickets.forEach(t => {
    if (t.has_breached) breached++;
    else met++;
  });
  return [
    { name: 'SLA Met', value: met, color: '#10B981' },
    { name: 'SLA Breached', value: breached, color: '#EF4444' }
  ];
};

export const processPriorityData = (tickets: RawTicket[]): AggregatedData[] => {
  const counts: Record<string, number> = {};
  const uniqueTickets = getUniqueTickets(tickets);

  uniqueTickets.forEach(t => {
    const prio = t.priority || 'Unknown';
    counts[prio] = (counts[prio] || 0) + 1;
  });

  const order = ['P1 Critical', 'P2 High', 'P3 Moderate', 'P4 Low', 'P5 Planning'];
  
  return Object.entries(counts)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => {
       const idxA = order.indexOf(a.name);
       const idxB = order.indexOf(b.name);
       if (idxA !== -1 && idxB !== -1) return idxA - idxB;
       return a.name.localeCompare(b.name); 
    });
};

export const processRiskProfile = (tickets: RawTicket[]): AggregatedData[] => {
  const uniqueTickets = getUniqueTickets(tickets);
  const buckets = { 'Safe (<75%)': 0, 'At Risk (75-100%)': 0, 'Breached (>100%)': 0 };
  uniqueTickets.forEach(t => {
    const pct = t.business_elapsed_percentage || 0;
    if (pct > 100) buckets['Breached (>100%)']++;
    else if (pct >= 75) buckets['At Risk (75-100%)']++;
    else buckets['Safe (<75%)']++;
  });
  return [
    { name: 'Safe (<75%)', value: buckets['Safe (<75%)'], color: '#10B981' },
    { name: 'At Risk (75-100%)', value: buckets['At Risk (75-100%)'], color: '#F59E0B' },
    { name: 'Breached (>100%)', value: buckets['Breached (>100%)'], color: '#EF4444' },
  ];
};

export const groupTicketsByField = (
    tickets: RawTicket[],
    field: keyof RawTicket,
    topN: number = 15,
    nameMapper?: (raw: any) => string
): AggregatedData[] => {
    const counts: Record<string, number> = {};
    const uniqueTickets = getUniqueTickets(tickets);

    // Auto-use the short-name helper when grouping by assignment_group, unless the
    // caller passed their own mapper. Keeps display consistent with the spec.
    const mapName = nameMapper ?? (
        field === 'assignment_group'
            ? (raw: any) => getShortAssignmentGroup(raw)
            : (raw: any) => String(raw || 'Unknown')
    );

    uniqueTickets.forEach(t => {
        const key = mapName(t[field]);
        counts[key] = (counts[key] || 0) + 1;
    });
    return Object.entries(counts)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, topN);
};

export const processSLAVolumeTrend = (tickets: RawTicket[], type: 'Response' | 'Resolution'): TrendData[] => {
    const months: Record<string, number> = {};
    const uniqueTickets = getUniqueTickets(tickets);
    const filterFn = type === 'Response' ? isResponseSLA : isResolutionSLA;

    uniqueTickets.filter(filterFn).forEach(t => {
        const d = parseDate(t.opened_at); 
        if(d) {
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            months[key] = (months[key] || 0) + 1;
        }
    });
    return Object.entries(months)
        .map(([date, opened]) => ({ date, opened, closed: 0, breached: 0 }))
        .sort((a, b) => a.date.localeCompare(b.date));
};

export const processSLAPerformanceTrend = (tickets: RawTicket[], type: 'Response' | 'Resolution'): SlaTrendData[] => {
    const months: Record<string, { total: number, met: number }> = {};
    const uniqueTickets = getUniqueTickets(tickets);
    const filterFn = type === 'Response' ? isResponseSLA : isResolutionSLA;

    uniqueTickets.filter(filterFn).forEach(t => {
        const d = parseDate(t.closed_at) || parseDate(t.opened_at); 
        if(d) {
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            if(!months[key]) months[key] = { total: 0, met: 0 };
            months[key].total++;
            if(!t.has_breached) months[key].met++;
        }
    });

    return Object.entries(months)
        .map(([date, data]) => ({
            date,
            slaMetPct: parseFloat(((data.met / data.total) * 100).toFixed(1)),
            volume: data.total
        }))
        .sort((a, b) => a.date.localeCompare(b.date));
};

// Breach count per region for a given SLA target. Expects Task SLA rows.
// Filter: Has Breached = True AND Target = type. Group: Region.
// No dedup-by-number because each SLA row is a discrete breach event.
export const processBreachCountByRegion = (slaRows: RawTicket[], type: 'Response' | 'Resolution'): AggregatedData[] => {
    const counts: Record<string, number> = {};
    const filterFn = type === 'Response' ? isResponseSLA : isResolutionSLA;

    slaRows.filter(t => filterFn(t) && t.has_breached).forEach(t => {
        const region = t.region || 'Unknown';
        counts[region] = (counts[region] || 0) + 1;
    });

    return Object.entries(counts)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value);
};

// NOTE: business spec flags the priority-rate formula as "to be confirmed".
// Until they clarify, we keep the existing formula but call it on SLA rows
// without dedup-by-number (each SLA row is a distinct event).
export const processBreachRateByPriority = (slaRows: RawTicket[], type: 'Response' | 'Resolution'): AggregatedData[] => {
    const stats: Record<string, { total: number, breached: number }> = {};
    const filterFn = type === 'Response' ? isResponseSLA : isResolutionSLA;

    slaRows.filter(filterFn).forEach(t => {
        const prio = t.priority || 'Unknown';

        if(!stats[prio]) stats[prio] = { total: 0, breached: 0 };
        stats[prio].total++;
        if(t.has_breached) stats[prio].breached++;
    });

    return Object.entries(stats)
        .map(([name, d]) => ({
            name,
            value: parseFloat(((d.breached / d.total) * 100).toFixed(1))
        }))
        .sort((a, b) => b.value - a.value);
};

// SLA Status by Priority - each SLA row is an independent met/breached event,
// so we operate on raw rows (no number-level dedup).
export const processSlaStatusByPriority = (slaRows: RawTicket[]): any[] => {
    const stats: Record<string, { met: number, breached: number }> = {};

    slaRows.forEach(t => {
        const prio = t.priority || 'Unknown';

        if (!stats[prio]) stats[prio] = { met: 0, breached: 0 };

        if (t.has_breached) {
            stats[prio].breached++;
        } else {
            stats[prio].met++;
        }
    });

    const order = ['P1 Critical', 'P2 High', 'P3 Moderate', 'P4 Low', 'P5 Planning'];

    return Object.entries(stats).map(([name, counts]) => ({
        name,
        met: counts.met,
        breached: counts.breached,
        total: counts.met + counts.breached
    })).sort((a, b) => {
       const idxA = order.indexOf(a.name);
       const idxB = order.indexOf(b.name);
       if (idxA !== -1 && idxB !== -1) return idxA - idxB;
       return a.name.localeCompare(b.name);
    });
};

// Top Breaching Groups: Task SLA rows with Has Breached = True, grouped by Assignment Group.
// Display uses the short name (e.g. "UK_GUD_FIN_1" -> "FIN") per business spec.
// Note: we do NOT dedup by `number` here because each SLA row is a distinct event
// (one incident may have both a Response breach and a Resolution breach).
export const processBreachByAssignmentGroup = (slaRows: RawTicket[]): AggregatedData[] => {
    const counts: Record<string, number> = {};
    slaRows.filter(t => t.has_breached).forEach(t => {
        const short = t.assignment_group_short || getShortAssignmentGroup(t.assignment_group);
        counts[short] = (counts[short] || 0) + 1;
    });

    return Object.entries(counts)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 10);
};

// V2 per Report vs Data Logic: uses Task SLA "Business Elapsed Time" (business hours,
// excludes pauses + non-working hours), filtered to Target=Resolution.
// Counts only finalized SLA records (Has Breached || isClosed) so in-progress SLAs
// don't drag the average down with partial elapsed time.
export const processAvgResolutionByDimensionV2 = (
    slaRows: RawTicket[],
    dimension: keyof RawTicket
): AggregatedData[] => {
    const stats: Record<string, { totalHrs: number; count: number }> = {};

    slaRows
        .filter(r => isResolutionSLA(r) && (r.has_breached || isClosed(r)))
        .forEach(r => {
            const hrs = r.business_elapsed_hours;
            if (!Number.isFinite(hrs as number) || (hrs as number) <= 0) return;
            const key = String(r[dimension] || 'Unknown');
            if (!stats[key]) stats[key] = { totalHrs: 0, count: 0 };
            stats[key].totalHrs += hrs as number;
            stats[key].count++;
        });

    const order = ['P1 Critical', 'P2 High', 'P3 Moderate', 'P4 Low', 'P5 Planning'];

    return Object.entries(stats)
        .map(([name, d]) => ({
            name,
            value: parseFloat((d.totalHrs / d.count).toFixed(1)),
        }))
        .sort((a, b) => {
            if (dimension === 'priority') {
                const idxA = order.indexOf(a.name);
                const idxB = order.indexOf(b.name);
                if (idxA !== -1 && idxB !== -1) return idxA - idxB;
                return a.name.localeCompare(b.name);
            }
            return a.value - b.value;
        });
};

export const processAvgResolutionByDimension = (tickets: RawTicket[], dimension: keyof RawTicket): AggregatedData[] => {
    const stats: Record<string, { totalTime: number; count: number }> = {};
    const uniqueTickets = getUniqueTickets(tickets);
    
    uniqueTickets.filter(isResolutionSLA).forEach(t => {
        const start = parseDate(t.opened_at);
        const end = parseDate(t.closed_at);
        
        if (start && end && end.getTime() > start.getTime()) {
             const hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
             let key = String(t[dimension] || 'Unknown');
             
             if (!stats[key]) stats[key] = { totalTime: 0, count: 0 };
             stats[key].totalTime += hours;
             stats[key].count++;
        }
    });

    const order = ['P1 Critical', 'P2 High', 'P3 Moderate', 'P4 Low', 'P5 Planning'];

    return Object.entries(stats)
        .map(([name, d]) => ({
            name,
            value: parseFloat((d.totalTime / d.count).toFixed(1))
        }))
        .sort((a, b) => {
            if (dimension === 'priority') {
                const idxA = order.indexOf(a.name);
                const idxB = order.indexOf(b.name);
                if (idxA !== -1 && idxB !== -1) return idxA - idxB;
                return a.name.localeCompare(b.name);
            }
            return a.value - b.value;
        });
};

// Avg resolution time split by SLA outcome (Met vs Breached).
// Expects Task SLA rows; filters to Target=Resolution and uses Has Breached
// to bucket. Each SLA row is a discrete event, so no dedup-by-number.
export const processResolutionTimeBySLAStatus = (slaRows: RawTicket[]): AggregatedData[] => {
    const stats = {
        'Met': { totalTime: 0, count: 0 },
        'Breached': { totalTime: 0, count: 0 }
    };

    slaRows.filter(isResolutionSLA).forEach(t => {
        const start = parseDate(t.opened_at);
        const end = parseDate(t.closed_at);
        if (start && end && end.getTime() > start.getTime()) {
            const hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
            const key = t.has_breached ? 'Breached' : 'Met';
            stats[key].totalTime += hours;
            stats[key].count++;
        }
    });

    return Object.entries(stats).map(([name, d]) => ({
        name,
        value: d.count > 0 ? parseFloat((d.totalTime / d.count).toFixed(1)) : 0,
        color: name === 'Met' ? '#10B981' : '#EF4444'
    }));
};

export const processMonthlyTrend = (tickets: RawTicket[]): TrendData[] => {
  const months: Record<string, { opened: number; closed: number; breached: number }> = {};
  const uniqueTickets = getUniqueTickets(tickets);
  
  uniqueTickets.forEach(t => {
    const openDate = parseDate(t.opened_at);
    if (openDate) {
      const key = `${openDate.getFullYear()}-${String(openDate.getMonth() + 1).padStart(2, '0')}`;
      if (!months[key]) months[key] = { opened: 0, closed: 0, breached: 0 };
      months[key].opened++;
    }
    
    const closeDate = parseDate(t.closed_at);
    if (closeDate) {
      const key = `${closeDate.getFullYear()}-${String(closeDate.getMonth() + 1).padStart(2, '0')}`;
      if (!months[key]) months[key] = { opened: 0, closed: 0, breached: 0 };
      months[key].closed++;
    }
  });

  return Object.entries(months)
    .map(([date, data]) => ({ date, ...data }))
    .sort((a, b) => a.date.localeCompare(b.date));
};

export const processBacklogTrend = (tickets: RawTicket[]): TrendData[] => {
    const monthSet = new Set<string>();
    tickets.forEach(t => {
        const d1 = parseDate(t.opened_at);
        if(d1) monthSet.add(`${d1.getFullYear()}-${String(d1.getMonth() + 1).padStart(2, '0')}`);
        const d2 = parseDate(t.closed_at);
        if(d2) monthSet.add(`${d2.getFullYear()}-${String(d2.getMonth() + 1).padStart(2, '0')}`);
    });
    
    const sortedMonths = Array.from(monthSet).sort();
    const result: TrendData[] = [];

    sortedMonths.forEach(monthStr => {
        const [y, m] = monthStr.split('-').map(Number);
        const monthEnd = new Date(y, m, 0, 23, 59, 59);

        let backlogCount = 0;
        const seen = new Set<string>();
        
        tickets.forEach(t => {
            if(t.number && !seen.has(t.number)) {
                seen.add(t.number);
                const open = parseDate(t.opened_at);
                const close = parseDate(t.closed_at);
                
                if (open && open <= monthEnd) {
                    if (!close || close > monthEnd) {
                        backlogCount++;
                    }
                }
            }
        });
        result.push({ date: monthStr, opened: 0, closed: 0, breached: 0, backlog: backlogCount });
    });
    
    return result;
};

export const processTicketHeatmap = (tickets: RawTicket[]): HeatmapData[] => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const dataMap: Record<string, number> = {};
    days.forEach(day => { for(let h=0; h<24; h++) dataMap[`${day}-${h}`] = 0; });
    
    const uniqueTickets = getUniqueTickets(tickets);

    uniqueTickets.forEach(t => {
        const d = parseDate(t.opened_at);
        if (d) {
            const dayStr = days[d.getDay()];
            const hour = d.getHours();
            const key = `${dayStr}-${hour}`;
            dataMap[key] = (dataMap[key] || 0) + 1;
        }
    });

    return Object.entries(dataMap).map(([key, value]) => {
        const [day, hourStr] = key.split('-');
        return { day, hour: parseInt(hourStr, 10), value };
    });
};

export const processAgingData = (tickets: RawTicket[], field?: keyof RawTicket): AggregatedData[] => {
    const now = new Date();
    const uniqueTickets = getUniqueTickets(tickets);
    const openTickets = uniqueTickets.filter(isOpen);

    if (!field) {
        const buckets: Record<string, number> = {
            '< 5 Days': 0,
            '5-15 Days': 0,
            '15-30 Days': 0,
            '30+ Days': 0
        };

        openTickets.forEach(t => {
            const d = parseDate(t.opened_at);
            if (d) {
                const ageDays = (now.getTime() - d.getTime()) / (1000 * 3600 * 24);
                if (ageDays < 5) buckets['< 5 Days']++;
                else if (ageDays < 15) buckets['5-15 Days']++;
                else if (ageDays < 30) buckets['15-30 Days']++;
                else buckets['30+ Days']++;
            }
        });

        return [
            { name: '< 5 Days', value: buckets['< 5 Days'] },
            { name: '5-15 Days', value: buckets['5-15 Days'] },
            { name: '15-30 Days', value: buckets['15-30 Days'] },
            { name: '30+ Days', value: buckets['30+ Days'] }
        ];
    } else {
        const counts: Record<string, number> = {};
        openTickets.forEach(t => {
            const d = parseDate(t.opened_at);
            if (d) {
                const ageDays = (now.getTime() - d.getTime()) / (1000 * 3600 * 24);
                if (ageDays >= 30) {
                    let key = String(t[field] || 'Unknown');
                    counts[key] = (counts[key] || 0) + 1;
                }
            }
        });

        return Object.entries(counts)
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value)
            .slice(0, 10);
    }
};

export const processAgingForecast = (tickets: RawTicket[]): any[] => {
    // 1. Calculate Current State (Deduplicated inside processAgingData)
    const currentBuckets = processAgingData(tickets); 
    
    // 2. Calculate Recent Velocity (Last 30 days) - Need to dedup here too
    const uniqueTickets = getUniqueTickets(tickets);
    const now = new Date();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(now.getDate() - 30);
    
    let openedCount = 0;
    let closedCount = 0;
    
    uniqueTickets.forEach(t => {
        const dOpen = parseDate(t.opened_at);
        if (dOpen && dOpen >= thirtyDaysAgo) openedCount++;
        
        if (isClosed(t)) {
            const dClose = parseDate(t.closed_at);
            if (dClose && dClose >= thirtyDaysAgo) closedCount++;
        }
    });

    const netGrowth = openedCount - closedCount;
    
    const distribution = {
        '< 5 Days': 0.1,  
        '5-15 Days': 0.2, 
        '15-30 Days': 0.3,
        '30+ Days': 0.4   
    };

    const projectedBuckets = currentBuckets.map(b => {
        let change = 0;
        if (netGrowth > 0) {
             change = Math.round(netGrowth * (distribution[b.name as keyof typeof distribution] || 0.25));
        } else {
             change = Math.round(netGrowth * (distribution[b.name as keyof typeof distribution] || 0.25));
        }
        
        return {
            name: b.name,
            current: b.value,
            projected: Math.max(0, b.value + change)
        };
    });

    return projectedBuckets;
};


export const processAdvancedKPIs = (tickets: RawTicket[]) => {
    const dayCounts: Record<string, Set<string>> = {};
    const hourCounts: Record<string, Set<string>> = {};
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    let minDate = new Date().getTime();
    let maxDateTs = 0;

    // Use raw tickets but with Set logic ensuring uniqueness
    tickets.forEach(t => {
        if (t.number && t.number !== 'UNK') {
            const d = parseDate(t.opened_at);
            if (d) {
                const ts = d.getTime();
                if (ts < minDate) minDate = ts;
                if (ts > maxDateTs) maxDateTs = ts;

                const day = days[d.getDay()];
                const hour = d.getHours();
                const hourStr = `${hour}:00`;

                if(!dayCounts[day]) dayCounts[day] = new Set();
                dayCounts[day].add(t.number);

                if(!hourCounts[hourStr]) hourCounts[hourStr] = new Set();
                hourCounts[hourStr].add(t.number);
            }
        }
    });

    const busiestDay = Object.entries(dayCounts).sort((a,b) => b[1].size - a[1].size)[0]?.[0] || 'N/A';
    const busiestHour = Object.entries(hourCounts).sort((a,b) => b[1].size - a[1].size)[0]?.[0] || 'N/A';

    let avgDailyInflow = '0';
    const allUniqueIds = new Set<string>();
    tickets.forEach(t => { if(t.number && t.number !== 'UNK') allUniqueIds.add(t.number); });
    
    if (allUniqueIds.size > 0 && maxDateTs > 0) {
        const dayDiff = Math.max(1, Math.ceil((maxDateTs - minDate) / (1000 * 60 * 60 * 24)));
        avgDailyInflow = (allUniqueIds.size / dayDiff).toFixed(1);
    }

    const backlogTrend = processBacklogTrend(tickets);
    const peakBacklog = backlogTrend.length > 0 ? Math.max(...backlogTrend.map(t => t.backlog || 0)) : 0;

    return {
        peakBacklog,
        busiestDay,
        busiestHour,
        avgDailyInflow
    };
};

export const processForecast = (tickets: RawTicket[]): TrendData[] => {
    // processMonthlyTrend already deduplicates
    const monthlyData = processMonthlyTrend(tickets);
    if (monthlyData.length < 3) return monthlyData;

    const n = monthlyData.length;
    let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
    monthlyData.forEach((point, index) => {
        sumX += index;
        sumY += point.opened;
        sumXY += index * point.opened;
        sumXX += index * index;
    });

    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;

    const lastDate = new Date(monthlyData[monthlyData.length - 1].date + "-01");
    const forecastData: TrendData[] = [];

    for (let i = 1; i <= 3; i++) {
        const nextIndex = n - 1 + i;
        const prediction = Math.max(0, Math.round(slope * nextIndex + intercept));
        const nextDate = new Date(lastDate);
        nextDate.setMonth(lastDate.getMonth() + i);
        const key = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}`;
        
        forecastData.push({
            date: key,
            opened: 0, closed: 0, breached: 0, 
            forecast: prediction 
        });
    }
    return [...monthlyData, ...forecastData];
};

export const processDataQuality = (tickets: RawTicket[]): DataQualityMetric[] => {
    const uniqueTickets = getUniqueTickets(tickets);
    const total = uniqueTickets.length;
    if (total === 0) return [];

    const checkField = (field: keyof RawTicket, label: string): DataQualityMetric => {
        const missing = uniqueTickets.filter(t => !t[field] || t[field] === 'UNK' || t[field] === 'Unknown' || t[field] === 'Unassigned').length;
        const completeness = ((total - missing) / total) * 100;
        return {
            field: label,
            missingCount: missing,
            completeness: Math.round(completeness),
            status: completeness > 95 ? 'Good' : completeness > 80 ? 'Warning' : 'Critical'
        };
    };

    return [
        checkField('region', 'Region'),
        checkField('account', 'Account'),
        checkField('priority', 'Priority'),
        checkField('assignment_group', 'Assignment Group'),
        checkField('sla_definition', 'SLA Definition')
    ];
};

export const processAgentPerformance = (tickets: RawTicket[]): AggregatedData[] => {
    const stats: Record<string, { resolved: number; timeSum: number }> = {};
    const uniqueTickets = getUniqueTickets(tickets);

    uniqueTickets.filter(isResolutionSLA).forEach(t => {
        const agent = t.assigned_to || 'Unassigned';
        if (agent === 'Unassigned') return;
        const start = parseDate(t.opened_at);
        const end = parseDate(t.closed_at);
        if (!stats[agent]) stats[agent] = { resolved: 0, timeSum: 0 };
        if (isClosed(t)) {
            stats[agent].resolved++;
            if (start && end) {
                stats[agent].timeSum += (end.getTime() - start.getTime()) / (1000 * 3600);
            }
        }
    });
    return Object.entries(stats)
        .map(([name, d]) => ({
            name,
            value: d.resolved, 
            avgTime: d.resolved > 0 ? (d.timeSum / d.resolved).toFixed(1) : 0
        }))
        .sort((a, b) => b.value - a.value) 
        .slice(0, 15);
};

// V2: split volume metrics (Incident table) from SLA compliance (Task SLA table).
// Per spec:
//   - resolved / active / avgTime / contribution come from Incident.assigned_to
//   - slaCompliance comes from Task SLA rows with Target=Resolution, joined by
//     Assigned to. Compliance = (met / finalized) * 100, where "finalized" means
//     either Has Breached = True, or the SLA record is itself closed.
// Agents that have incident activity but no Resolution-SLA rows default to 100%
// compliance (avoids false-flagging on the "Agents <80% SLA" card).
export const processAgentDetailedPerformanceV2 = (
    incidents: RawTicket[],
    slaRows: RawTicket[]
): AgentMetric[] => {
    const incStats: Record<string, { resolved: number; timeSum: number; active: number }> = {};
    const uniqueIncidents = getUniqueTickets(incidents);
    let globalResolved = 0;

    uniqueIncidents.forEach(t => {
        const agent = t.assigned_to;
        if (!agent || agent === 'Unassigned' || agent === 'UNK') return;
        if (!incStats[agent]) incStats[agent] = { resolved: 0, timeSum: 0, active: 0 };

        // Strict check on the Incident "Closed" date per business spec for Top Performer.
        // We deliberately ignore Resolved-state-without-Closed-date edge cases and DO NOT
        // use Resolved By / Closed By (those can be "System Admin" for auto-closures).
        const closed = parseDate(t.closed_at);
        if (closed) {
            incStats[agent].resolved++;
            globalResolved++;
            const start = parseDate(t.opened_at);
            if (start) {
                const hours = (closed.getTime() - start.getTime()) / (1000 * 3600);
                if (hours > 0) incStats[agent].timeSum += hours;
            }
        } else {
            incStats[agent].active++;
        }
    });

    const slaStats: Record<string, { resTotal: number; resMet: number }> = {};
    slaRows.filter(r => isResolutionSLA(r) && (r.has_breached || isClosed(r))).forEach(r => {
        const agent = r.assigned_to;
        if (!agent || agent === 'Unassigned' || agent === 'UNK') return;
        if (!slaStats[agent]) slaStats[agent] = { resTotal: 0, resMet: 0 };
        slaStats[agent].resTotal++;
        if (!r.has_breached) slaStats[agent].resMet++;
    });

    const allAgents = new Set<string>([...Object.keys(incStats), ...Object.keys(slaStats)]);

    return Array.from(allAgents).map(name => {
        const inc = incStats[name] || { resolved: 0, timeSum: 0, active: 0 };
        const sla = slaStats[name];
        return {
            name,
            resolved: inc.resolved,
            active: inc.active,
            avgTime: inc.resolved > 0 ? parseFloat((inc.timeSum / inc.resolved).toFixed(1)) : 0,
            slaCompliance: sla && sla.resTotal > 0
                ? parseFloat(((sla.resMet / sla.resTotal) * 100).toFixed(1))
                : 100,
            contribution: globalResolved > 0
                ? parseFloat(((inc.resolved / globalResolved) * 100).toFixed(1))
                : 0,
        };
    }).sort((a, b) => b.resolved - a.resolved);
};

// Count of DISTINCT agents currently assigned to at least one ACTIVE (non-closed)
// incident. Each agent is counted once no matter how many tickets they hold
// (an agent working on 10 open tickets counts as 1). Unassigned/UNK are excluded.
export const processActiveAgentCount = (incidents: RawTicket[]): number => {
    const agents = new Set<string>();
    getUniqueTickets(incidents).forEach(t => {
        if (isClosed(t)) return; // only agents with open/active work
        const a = t.assigned_to;
        if (!a || a === 'Unassigned' || a === 'UNK') return;
        agents.add(a);
    });
    return agents.size;
};

export const processAgentDetailedPerformance = (tickets: RawTicket[]): AgentMetric[] => {
    const stats: Record<string, { resolved: number; timeSum: number; resSlaMet: number; resSlaTotal: number; active: number }> = {};
    const uniqueTickets = getUniqueTickets(tickets);
    let globalResolved = 0;

    uniqueTickets.forEach(t => {
        const agent = t.assigned_to;
        if (!agent || agent === 'Unassigned' || agent === 'UNK') return;
        
        if (!stats[agent]) stats[agent] = { resolved: 0, timeSum: 0, resSlaMet: 0, resSlaTotal: 0, active: 0 };
        
        if (isClosed(t)) {
            stats[agent].resolved++;
            globalResolved++;
            
            // Logic Update: Calculate SLA Compliance based ONLY on Resolution tickets
            if (isResolutionSLA(t)) {
                stats[agent].resSlaTotal++;
                if (!t.has_breached) {
                    stats[agent].resSlaMet++;
                }
            }

            // Calc resolution time (Resolution SLA preferred, or simple Open-Close)
            if (isResolutionSLA(t) || t.closed_at) {
                const start = parseDate(t.opened_at);
                const end = parseDate(t.closed_at);
                if (start && end) {
                    const hours = (end.getTime() - start.getTime()) / (1000 * 3600);
                    if (hours > 0) stats[agent].timeSum += hours;
                }
            }
        } else {
            stats[agent].active++;
        }
    });

    return Object.entries(stats).map(([name, s]) => ({
        name,
        resolved: s.resolved,
        active: s.active,
        avgTime: s.resolved > 0 ? parseFloat((s.timeSum / s.resolved).toFixed(1)) : 0,
        // SLA Compliance is now (Resolution Met / Total Resolution Tickets) * 100
        slaCompliance: s.resSlaTotal > 0 ? parseFloat(((s.resSlaMet / s.resSlaTotal) * 100).toFixed(1)) : 100,
        contribution: globalResolved > 0 ? parseFloat(((s.resolved / globalResolved) * 100).toFixed(1)) : 0
    })).sort((a,b) => b.resolved - a.resolved);
};

// New Processor: Agent Account Allocation (Stacked Bar)
export const processAgentAccountAllocation = (tickets: RawTicket[]): { data: any[], keys: string[] } => {
    // Filter solved tickets with a valid agent
    const uniqueTickets = getUniqueTickets(tickets);
    const solved = uniqueTickets.filter(t => isClosed(t) && t.assigned_to && t.assigned_to !== 'Unassigned' && t.assigned_to !== 'UNK');

    // 1. Identify Top Agents by Total Volume
    const agentCounts: Record<string, number> = {};
    solved.forEach(t => { agentCounts[t.assigned_to] = (agentCounts[t.assigned_to] || 0) + 1; });

    const topAgents = Object.entries(agentCounts)
        .sort((a,b) => b[1] - a[1])
        .slice(0, 15) // Top 15 agents
        .map(x => x[0]);

    // 2. Aggregate counts per Agent per Account
    const result: Record<string, Record<string, number>> = {};
    const globalAccountCounts: Record<string, number> = {};

    solved.filter(t => topAgents.includes(t.assigned_to)).forEach(t => {
        const agent = t.assigned_to;
        const account = t.account || 'Unknown';

        if (!result[agent]) result[agent] = { total: 0 };
        result[agent][account] = (result[agent][account] || 0) + 1;
        result[agent].total += 1; // track total for verifying logic

        globalAccountCounts[account] = (globalAccountCounts[account] || 0) + 1;
    });

    // 3. Determine Major Accounts vs Others
    const majorAccounts = Object.entries(globalAccountCounts)
        .sort((a,b) => b[1] - a[1])
        .slice(0, 8)
        .map(x => x[0]);

    // 4. Transform to Recharts Data format
    const chartData = topAgents.map(agent => {
        const agentData: any = { name: agent, total: result[agent].total };
        let othersCount = 0;

        Object.entries(result[agent]).forEach(([acc, count]) => {
            if (acc === 'total') return;
            
            if (majorAccounts.includes(acc)) {
                agentData[acc] = count;
            } else {
                othersCount += (count as number);
            }
        });

        if (othersCount > 0) {
            agentData['Others'] = othersCount;
        }
        return agentData;
    });

    const keys = [...majorAccounts];
    if (chartData.some(d => d['Others'] && d['Others'] > 0)) {
        keys.push('Others');
    }

    return { data: chartData, keys };
};


export const processCapacityRisk = (tickets: RawTicket[]): TrendData[] => {
    const trend = processForecast(tickets); // Forecast uses deduped monthly data
    
    const closedCounts = trend.filter(d => d.closed > 0).map(d => d.closed);
    const avgCapacity = closedCounts.length > 0 
        ? Math.round(closedCounts.reduce((a,b) => a+b, 0) / closedCounts.length)
        : 0;
        
    return trend.map(d => ({
        ...d,
        capacity: avgCapacity,
        risk: (d.forecast && d.forecast > avgCapacity * 1.1) ? d.forecast : 0 
    }));
};

export const processBurnDownForecast = (tickets: RawTicket[]): any[] => {
    const now = new Date();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(now.getDate() - 30);
    const uniqueTickets = getUniqueTickets(tickets);
    
    let recentOpened = 0;
    let recentClosed = 0;
    
    uniqueTickets.forEach(t => {
        const dOpen = parseDate(t.opened_at);
        if(dOpen && dOpen >= thirtyDaysAgo) recentOpened++;
        
        if(isClosed(t)) {
            const dClose = parseDate(t.closed_at);
            if(dClose && dClose >= thirtyDaysAgo) recentClosed++;
        }
    });

    const avgDailyOpen = recentOpened / 30;
    const avgDailyClose = recentClosed / 30;
    const netVelocity = avgDailyClose - avgDailyOpen;
    
    const currentBacklog = processBacklogKPI(tickets);
    
    const projection = [];
    let runningBacklog = currentBacklog;
    
    for(let i = 0; i <= 21; i++) {
        const d = new Date();
        d.setDate(now.getDate() + i);
        
        projection.push({
            date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            backlog: Math.max(0, Math.round(runningBacklog)),
            trend: netVelocity > 0 ? 'Improving' : 'Worsening'
        });
        
        runningBacklog = runningBacklog - netVelocity;
    }
    
    return projection;
};

export const processEfficiencyTrend = (tickets: RawTicket[]): any[] => {
  const months: Record<string, { totalTime: number; count: number }> = {};
  const uniqueTickets = getUniqueTickets(tickets);
  
  uniqueTickets.forEach(t => {
    if (isClosed(t)) {
        const end = parseDate(t.closed_at);
        const start = parseDate(t.opened_at);
        if (end && start && end.getTime() > start.getTime()) {
             const key = `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}`;
             if (!months[key]) months[key] = { totalTime: 0, count: 0 };
             months[key].totalTime += (end.getTime() - start.getTime()) / (1000 * 60 * 60);
             months[key].count++;
        }
    }
  });

  const trendData = Object.entries(months)
      .map(([date, data]) => ({
          date,
          value: data.count > 0 ? parseFloat((data.totalTime / data.count).toFixed(1)) : 0
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

  if (trendData.length < 2) return trendData;

  const n = trendData.length;
  let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
  
  trendData.forEach((point, i) => {
      sumX += i;
      sumY += point.value;
      sumXY += i * point.value;
      sumXX += i * i;
  });

  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumY);
  const intercept = (sumY - slope * sumX) / n;

  const lastDate = new Date(trendData[n - 1].date + "-01");
  const forecast = [];

  for (let i = 1; i <= 3; i++) {
      const nextIndex = n - 1 + i;
      const pred = Math.max(0, parseFloat((slope * nextIndex + intercept).toFixed(1)));
      const nextDate = new Date(lastDate);
      nextDate.setMonth(lastDate.getMonth() + i);
      const key = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}`;
      
      forecast.push({ date: key, forecast: pred });
  }

  return [...trendData, ...forecast];
};

export const processPriorityForecast = (tickets: RawTicket[]): TrendData[] => {
    // ProcessForecast calls processMonthlyTrend, which deduplicates
    const highPrio = tickets.filter(t => {
        const p = (t.priority || '').toLowerCase();
        return p.includes('1') || p.includes('critical') || p.includes('2') || p.includes('high');
    });
    return processForecast(highPrio);
};

export const processSlaRiskForecast = (tickets: RawTicket[]): any[] => {
    const months: Record<string, { opened: number; closed: number }> = {};
    const uniqueTickets = getUniqueTickets(tickets);
  
    uniqueTickets.forEach(t => {
        const dOpen = parseDate(t.opened_at);
        if(dOpen) {
            const key = `${dOpen.getFullYear()}-${String(dOpen.getMonth()+1).padStart(2,'0')}`;
            if(!months[key]) months[key] = {opened:0, closed:0};
            months[key].opened++;
        }
        if(isClosed(t)) {
            const dClose = parseDate(t.closed_at);
             if(dClose) {
                const key = `${dClose.getFullYear()}-${String(dClose.getMonth()+1).padStart(2,'0')}`;
                if(!months[key]) months[key] = {opened:0, closed:0};
                months[key].closed++;
            }
        }
    });
    
    return Object.entries(months)
        .map(([date, data]) => {
            const ratio = data.closed > 0 ? data.opened / data.closed : data.opened > 0 ? 2 : 0;
            return {
                date,
                riskIndex: parseFloat(ratio.toFixed(2)),
                opened: data.opened,
                closed: data.closed
            };
        })
        .sort((a, b) => a.date.localeCompare(b.date));
};

export const generateDataSummary = (tickets: RawTicket[]): string => {
    if (!tickets || tickets.length === 0) return "No data available.";
    const counts = processTicketCounts(tickets);
    const backlog = processBacklogKPI(tickets);
    return `Total: ${counts.total}, Backlog: ${backlog}`;
};

export const generateMockData = (): RawTicket[] => [];

// --- New: Unique Accounts per Region ---
export const processAccountsPerRegion = (tickets: RawTicket[]): AggregatedData[] => {
    const regionMap: Record<string, Set<string>> = {};
    
    tickets.forEach(t => {
        const region = t.region || 'Unknown';
        const account = t.account || 'Unknown';
        if (!regionMap[region]) {
            regionMap[region] = new Set();
        }
        regionMap[region].add(account);
    });
    
    return Object.entries(regionMap)
        .map(([region, accounts]) => ({
            name: region,
            value: accounts.size
        }))
        .sort((a, b) => b.value - a.value);
};

// Agent SLA outcomes - expects Task SLA rows. Counts only finalized SLA records:
// either explicitly breached, or closed without breaching. In-progress SLAs are
// excluded since they haven't reached a definitive outcome yet.
// Each SLA row is independent (one Response and one Resolution per incident), so
// no dedup-by-number.
export const processAgentSlaStats = (slaRows: RawTicket[]): any[] => {
    const stats: Record<string, { met: number, breached: number }> = {};

    slaRows.filter(t => t.has_breached || isClosed(t)).forEach(t => {
        const agent = t.assigned_to;
        if (!agent || agent === 'Unassigned' || agent === 'UNK') return;

        if (!stats[agent]) stats[agent] = { met: 0, breached: 0 };

        if (t.has_breached) {
            stats[agent].breached++;
        } else {
            stats[agent].met++;
        }
    });

    return Object.entries(stats)
        .map(([name, counts]) => ({
            name,
            met: counts.met,
            breached: counts.breached,
            total: counts.met + counts.breached
        }))
        .sort((a, b) => b.total - a.total)
        .slice(0, 15);
};

// --- New: Agent Active Load by Priority ---
export const processAgentActiveLoad = (tickets: RawTicket[]): any[] => {
    const stats: Record<string, { critical: number, normal: number }> = {};
    const uniqueTickets = getUniqueTickets(tickets);
    
    uniqueTickets.filter(t => !isClosed(t)).forEach(t => {
        const agent = t.assigned_to;
        if (!agent || agent === 'Unassigned' || agent === 'UNK') return;
        
        if (!stats[agent]) stats[agent] = { critical: 0, normal: 0 };
        
        const priority = (t.priority || '').toLowerCase();
        if (priority.includes('1') || priority.includes('critical') || priority.includes('2') || priority.includes('high')) {
            stats[agent].critical++;
        } else {
            stats[agent].normal++;
        }
    });

    return Object.entries(stats)
        .map(([name, counts]) => ({
            name,
            Critical: counts.critical,
            Normal: counts.normal,
            total: counts.critical + counts.normal
        }))
        .sort((a, b) => b.total - a.total)
        .slice(0, 15);
};

// --- NEW: Report Context Preparation ---
export const prepareReportContext = (tickets: RawTicket[]) => {
    // Aggregates for Volume
    const counts = processTicketCounts(tickets);
    const status = processStatusData(tickets);
    const priority = processPriorityData(tickets);
    const aging = processAgingData(tickets);
    
    // Aggregates for SLA
    const slaRes = processOverallSLA(tickets, 'Resolution');
    const slaResp = processOverallSLA(tickets, 'Response');
    const breachGroup = processBreachByAssignmentGroup(tickets);

    // Aggregates for Team
    const agents = processAgentDetailedPerformance(tickets).slice(0, 5); // Top 5 agents summary
    
    // Aggregates for Trends/Planning
    const forecast = processForecast(tickets);
    const advanced = processAdvancedKPIs(tickets);

    return {
        volume: { counts, status, priority, aging },
        sla: { slaRes, slaResp, topBreachingGroups: breachGroup.slice(0,5) },
        team: { topAgents: agents.map(a => ({ name: a.name, solved: a.resolved, sla: a.slaCompliance })) },
        trends: { peakBacklog: advanced.peakBacklog, avgInflow: advanced.avgDailyInflow },
        forecast: { nextMonthForecast: forecast.length > 0 ? forecast[forecast.length - 1].forecast : 'N/A' }
    };
};

// --- Period-over-period delta helper ---
// Signed percentage change from prev -> curr. Returns null when prev is 0 or
// either input is non-finite (so callers can hide the chip cleanly).
export const pctChange = (curr: number, prev: number): number | null => {
    if (!Number.isFinite(curr) || !Number.isFinite(prev) || prev === 0) return null;
    return ((curr - prev) / prev) * 100;
};

// --- Account-level RAG Scorecard ---
// Per account: closed-incident count (Incident table, strict Closed date) plus
// Resolution SLA Met % (Task SLA table). RAG thresholds per business spec:
//   GREEN >= 85%, AMBER 80-84.99%, RED < 80%.
// Met% = 100 - (Resolution breaches / closed incidents) * 100, clamped to [0,100].
export const processAccountScorecard = (slaRows: RawTicket[], incidents: RawTicket[]): AccountScore[] => {
    const closedByAcct: Record<string, number> = {};
    getUniqueTickets(incidents).forEach(t => {
        if (parseDate(t.closed_at)) {
            const a = t.account || 'Unknown';
            closedByAcct[a] = (closedByAcct[a] || 0) + 1;
        }
    });

    const breachByAcct: Record<string, number> = {};
    slaRows.filter(r => isResolutionSLA(r) && r.has_breached).forEach(r => {
        const a = r.account || 'Unknown';
        breachByAcct[a] = (breachByAcct[a] || 0) + 1;
    });

    const accounts = new Set<string>([...Object.keys(closedByAcct), ...Object.keys(breachByAcct)]);

    return Array.from(accounts)
        .map(account => {
            const closed = closedByAcct[account] || 0;
            const breaches = breachByAcct[account] || 0;
            const metPct = closed > 0 ? Math.max(0, 100 - (breaches / closed) * 100) : 100;
            const rag: AccountScore['rag'] = metPct >= 85 ? 'GREEN' : metPct >= 80 ? 'AMBER' : 'RED';
            return {
                account,
                closedIncidents: closed,
                resolutionBreaches: breaches,
                slaMetPct: parseFloat(metPct.toFixed(1)),
                rag,
            };
        })
        .filter(a => a.closedIncidents > 0) // only accounts with real closed volume
        .sort((a, b) => b.closedIncidents - a.closedIncidents);
};

// --- Entity Drill-down Profile (agent / account / group) ---
// Builds a focused 360-degree view of a single entity from both data sources.
export const processEntityProfile = (
    name: string,
    type: EntityType,
    incidents: RawTicket[],
    slaRows: RawTicket[]
): EntityProfile => {
    // Match an incident row to the entity.
    const matchInc = (t: RawTicket): boolean => {
        if (type === 'agent') return t.assigned_to === name;
        if (type === 'account') return t.account === name;
        // group: match either full or short assignment-group name
        return t.assignment_group === name || (t.assignment_group_short || getShortAssignmentGroup(t.assignment_group)) === name;
    };
    const matchSla = (r: RawTicket): boolean => {
        if (type === 'agent') return r.assigned_to === name;
        if (type === 'account') return r.account === name;
        return r.assignment_group === name || (r.assignment_group_short || getShortAssignmentGroup(r.assignment_group)) === name;
    };

    const entityIncidents = getUniqueTickets(incidents).filter(matchInc);
    const entitySla = slaRows.filter(matchSla);

    const total = entityIncidents.length;
    const closed = entityIncidents.filter(t => parseDate(t.closed_at)).length;
    const active = total - closed;

    // Resolution SLA compliance (finalized rows).
    const finalizedRes = entitySla.filter(r => isResolutionSLA(r) && (r.has_breached || isClosed(r)));
    const resMet = finalizedRes.filter(r => !r.has_breached).length;
    const slaCompliance = finalizedRes.length > 0
        ? parseFloat(((resMet / finalizedRes.length) * 100).toFixed(1))
        : null;

    // Average business-elapsed resolution hours.
    const resHours = finalizedRes
        .map(r => r.business_elapsed_hours)
        .filter((h): h is number => Number.isFinite(h as number) && (h as number) > 0);
    const avgResolutionHours = resHours.length
        ? parseFloat((resHours.reduce((a, b) => a + b, 0) / resHours.length).toFixed(1))
        : null;

    const monthly = processMonthlyTrend(entityIncidents).map(m => ({ date: m.date, opened: m.opened, closed: m.closed }));
    const byPriority = processPriorityData(entityIncidents);

    // Related-entity breakdown.
    const breakdownField: keyof RawTicket = type === 'account' ? 'assigned_to' : 'account';
    const breakdownLabel = type === 'account' ? 'Top Agents' : 'Top Accounts';
    const breakdown = groupTicketsByField(entityIncidents, breakdownField, 8);

    // Recent tickets (latest opened first).
    const recent = [...entityIncidents]
        .sort((a, b) => {
            const da = parseDate(a.opened_at)?.getTime() || 0;
            const db = parseDate(b.opened_at)?.getTime() || 0;
            return db - da;
        })
        .slice(0, 10)
        .map(t => {
            const d = parseDate(t.opened_at);
            return {
                number: t.number,
                state: t.state || '-',
                priority: t.priority || '-',
                opened: d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : '-',
                account: t.account || '-',
                region: t.region || '-',
            };
        });

    return { name, type, total, closed, active, slaCompliance, avgResolutionHours, monthly, byPriority, breakdown, breakdownLabel, recent };
};

// --- Risk Watchlist (early-warning) ---
// Surfaces three categories of emerging risk from the current scope:
//   1. Accounts currently AMBER/RED on Resolution SLA (>=10 closed for signal)
//   2. Regions whose monthly breach rate ROSE latest-vs-prior month
//   3. Agents whose monthly Resolution compliance DROPPED >=10pp latest-vs-prior month
export const processRiskWatch = (incidents: RawTicket[], slaRows: RawTicket[]): RiskWatch => {
    const ymOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const slaMonth = (r: RawTicket) => parseDate(r.breach_time) || parseDate(r.closed_at) || parseDate(r.opened_at);

    const monthSet = new Set<string>();
    slaRows.forEach(r => { const d = slaMonth(r); if (d) monthSet.add(ymOf(d)); });
    const months = Array.from(monthSet).sort();
    const latest = months.length ? months[months.length - 1] : null;
    const prior = months.length >= 2 ? months[months.length - 2] : null;

    // 1. Accounts at risk (reuse the scorecard's tested RAG logic on current scope).
    const accounts: RiskItem[] = processAccountScorecard(slaRows, incidents)
        .filter(s => s.rag !== 'GREEN' && s.closedIncidents >= 10)
        .sort((a, b) => a.slaMetPct - b.slaMetPct)
        .slice(0, 12)
        .map(s => ({
            name: s.account,
            severity: s.rag as 'RED' | 'AMBER',
            current: s.slaMetPct,
            previous: null,
            note: `${s.slaMetPct}% Resolution SLA over ${s.closedIncidents} closed`,
            entityType: 'account' as const,
        }));

    // 2. Regions with rising breach rate (latest vs prior month).
    const regions: RiskItem[] = [];
    if (latest && prior) {
        const byRegionMonth: Record<string, Record<string, { breached: number; total: number }>> = {};
        slaRows.forEach(r => {
            const d = slaMonth(r); if (!d) return;
            const m = ymOf(d); const reg = r.region || 'Unknown';
            (byRegionMonth[reg] ||= {});
            (byRegionMonth[reg][m] ||= { breached: 0, total: 0 });
            byRegionMonth[reg][m].total++;
            if (r.has_breached) byRegionMonth[reg][m].breached++;
        });
        Object.entries(byRegionMonth).forEach(([reg, byM]) => {
            const cur = byM[latest]; const pre = byM[prior];
            if (!cur || cur.total < 20 || !pre || pre.total === 0) return;
            const curRate = (cur.breached / cur.total) * 100;
            const preRate = (pre.breached / pre.total) * 100;
            if (curRate > preRate && curRate >= 3) {
                regions.push({
                    name: reg,
                    severity: curRate >= 10 ? 'RED' : 'AMBER',
                    current: parseFloat(curRate.toFixed(1)),
                    previous: parseFloat(preRate.toFixed(1)),
                    note: `Breach rate ${preRate.toFixed(1)}% → ${curRate.toFixed(1)}% (${latest})`,
                });
            }
        });
        regions.sort((a, b) => (b.current - (b.previous || 0)) - (a.current - (a.previous || 0)));
    }

    // 3. Agents with compliance drop (latest vs prior month, min 5 finalized each).
    const agents: RiskItem[] = [];
    if (latest && prior) {
        const byAgentMonth: Record<string, Record<string, { met: number; total: number }>> = {};
        slaRows.filter(r => isResolutionSLA(r) && (r.has_breached || isClosed(r))).forEach(r => {
            const ag = r.assigned_to; if (!ag || ag === 'Unassigned' || ag === 'UNK') return;
            const d = slaMonth(r); if (!d) return;
            const m = ymOf(d);
            (byAgentMonth[ag] ||= {});
            (byAgentMonth[ag][m] ||= { met: 0, total: 0 });
            byAgentMonth[ag][m].total++;
            if (!r.has_breached) byAgentMonth[ag][m].met++;
        });
        Object.entries(byAgentMonth).forEach(([ag, byM]) => {
            const cur = byM[latest]; const pre = byM[prior];
            if (!cur || !pre || cur.total < 5 || pre.total < 5) return;
            const curPct = (cur.met / cur.total) * 100;
            const prePct = (pre.met / pre.total) * 100;
            const drop = prePct - curPct;
            if (drop >= 10) {
                agents.push({
                    name: ag,
                    severity: drop >= 20 ? 'RED' : 'AMBER',
                    current: parseFloat(curPct.toFixed(1)),
                    previous: parseFloat(prePct.toFixed(1)),
                    note: `SLA ${prePct.toFixed(1)}% → ${curPct.toFixed(1)}% (-${drop.toFixed(1)}pp)`,
                    entityType: 'agent' as const,
                });
            }
        });
        agents.sort((a, b) => ((b.previous! - b.current)) - ((a.previous! - a.current)));
        agents.splice(12);
    }

    return { accounts, regions, agents, total: accounts.length + regions.length + agents.length };
};
