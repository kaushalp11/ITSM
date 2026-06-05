
import { RawTicket, FilterOptions, FilterState } from '../types';
import { parseDate } from './dataProcessor';

// Helper to format date as DD-MMM-YYYY
const formatDate = (date: Date): string => {
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).replace(/ /g, '-');
};

export const getWeekLabel = (date: Date): string => {
    const d = new Date(date);
    // Adjust to get Monday of the week
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1); 
    
    const monday = new Date(d);
    monday.setDate(diff);
    
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);

    return `${formatDate(monday)} to ${formatDate(sunday)}`;
};

export const extractFilterOptions = (tickets: RawTicket[]): FilterOptions => {
  const years = new Set<string>();
  const months = new Set<string>();
  const regions = new Set<string>();
  const accounts = new Set<string>();
  const weeks = new Set<string>();

  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  tickets.forEach(t => {
    const d = parseDate(t.opened_at);
    if (d) {
      years.add(d.getFullYear().toString());
      months.add(monthNames[d.getMonth()]);
      weeks.add(getWeekLabel(d));
    }
    if (t.region) regions.add(t.region);
    if (t.account) accounts.add(t.account);
  });

  const quarters = ["Q1", "Q2", "Q3", "Q4"];
  
  // Sort weeks descending by date
  const sortedWeeks = Array.from(weeks).sort((a, b) => {
      const dateAStr = a.split(' to ')[0];
      const dateBStr = b.split(' to ')[0];
      // Use our specific format parsing if standard fails or trust basic new Date
      const dateA = new Date(dateAStr);
      const dateB = new Date(dateBStr);
      return dateB.getTime() - dateA.getTime(); 
  });

  return {
    years: Array.from(years).sort((a, b) => b.localeCompare(a)), 
    months: monthNames, 
    quarters: quarters,
    weeks: sortedWeeks,
    regions: Array.from(regions).sort(),
    accounts: Array.from(accounts).sort(),
  };
};

export const filterTickets = (tickets: RawTicket[], filters: FilterState): RawTicket[] => {
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  return tickets.filter(t => {
    // Region Filter (OR logic)
    if (filters.regions.length > 0) {
        if (!t.region || !filters.regions.includes(t.region)) return false;
    }

    // Account Filter (OR logic)
    if (filters.accounts.length > 0) {
        if (!t.account || !filters.accounts.includes(t.account)) return false;
    }

    // Custom absolute date range — handled before the timeValues short-circuit
    // because Custom uses dateFrom/dateTo rather than timeValues.
    if (filters.timeDimension === 'Custom') {
        if (!filters.dateFrom && !filters.dateTo) return true;
        const dc = parseDate(t.opened_at);
        if (!dc) return false;
        if (filters.dateFrom) {
            const from = new Date(filters.dateFrom + 'T00:00:00');
            if (dc < from) return false;
        }
        if (filters.dateTo) {
            const to = new Date(filters.dateTo + 'T23:59:59');
            if (dc > to) return false;
        }
        return true;
    }

    // Time Filters
    // If no time values selected, we don't filter by time
    if (filters.timeValues.length === 0) return true;

    const d = parseDate(t.opened_at);
    if (!d) return false;

    switch (filters.timeDimension) {
        case 'Year':
            return filters.timeValues.includes(d.getFullYear().toString());
        
        case 'Month':
            return filters.timeValues.includes(monthNames[d.getMonth()]);
        
        case 'Quarter':
            const m = d.getMonth();
            let q = '';
            if (m < 3) q = 'Q1';
            else if (m < 6) q = 'Q2';
            else if (m < 9) q = 'Q3';
            else q = 'Q4';
            return filters.timeValues.includes(q);

        case 'Week':
            const w = getWeekLabel(d);
            return filters.timeValues.includes(w);
            
        default:
            return true;
    }
  });
};

// --- Period-over-period helpers ---

const toISODate = (d: Date): string =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Derives the FilterState representing the period immediately BEFORE the current
// selection, for delta computation. Returns null when there is no unambiguous
// comparable prior period (multi-year, year-agnostic Month/Quarter/Week, or no
// time filter), so we never show a misleading delta.
//   - Year (single value)        -> previous calendar year
//   - Custom (dateFrom & dateTo)  -> immediately-preceding window of equal length
export const getPreviousPeriodFilters = (filters: FilterState): FilterState | null => {
    if (filters.timeDimension === 'Year' && filters.timeValues.length === 1) {
        const y = parseInt(filters.timeValues[0], 10);
        if (!Number.isNaN(y)) {
            return { ...filters, timeValues: [String(y - 1)] };
        }
        return null;
    }

    if (filters.timeDimension === 'Custom' && filters.dateFrom && filters.dateTo) {
        const from = new Date(filters.dateFrom + 'T00:00:00');
        const to = new Date(filters.dateTo + 'T00:00:00');
        if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || to < from) return null;
        const lengthMs = to.getTime() - from.getTime();
        const prevTo = new Date(from.getTime() - 86400000); // day before current window start
        const prevFrom = new Date(prevTo.getTime() - lengthMs);
        return { ...filters, dateFrom: toISODate(prevFrom), dateTo: toISODate(prevTo) };
    }

    return null;
};

// Short human label for the comparison period, e.g. "vs 2025" or "vs prior period".
export const describePreviousPeriod = (filters: FilterState): string => {
    if (filters.timeDimension === 'Year' && filters.timeValues.length === 1) {
        const y = parseInt(filters.timeValues[0], 10);
        if (!Number.isNaN(y)) return `vs ${y - 1}`;
    }
    if (filters.timeDimension === 'Custom' && filters.dateFrom && filters.dateTo) {
        return 'vs prior period';
    }
    return '';
};
