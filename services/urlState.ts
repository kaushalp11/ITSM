
import { FilterState, INITIAL_FILTER_STATE, TimeDimension } from '../types';

// Single source of truth for the dashboard tab ids.
export type TabId = 'volume' | 'sla' | 'efficiency' | 'team' | 'trends' | 'planning' | 'quality';
const VALID_TABS: TabId[] = ['volume', 'sla', 'efficiency', 'team', 'trends', 'planning', 'quality'];
const VALID_DIMS: TimeDimension[] = ['Year', 'Quarter', 'Month', 'Week', 'Custom'];

/**
 * Serialize {tab, filters} into a query string. Multi-value fields use repeated
 * params (?rg=UK&rg=EU) so values containing commas are never mangled. Defaults
 * (volume tab, Year dimension, empty selections) are omitted to keep URLs clean.
 */
export const serializeStateToUrl = (tab: TabId, filters: FilterState): string => {
    const p = new URLSearchParams();
    if (tab && tab !== 'volume') p.set('tab', tab);
    if (filters.timeDimension && filters.timeDimension !== 'Year') p.set('dim', filters.timeDimension);
    filters.timeValues.forEach(v => p.append('tv', v));
    if (filters.dateFrom) p.set('from', filters.dateFrom);
    if (filters.dateTo) p.set('to', filters.dateTo);
    filters.regions.forEach(v => p.append('rg', v));
    filters.accounts.forEach(v => p.append('ac', v));
    const s = p.toString();
    return s ? `?${s}` : '';
};

/** Parse the current window URL into {tab, filters}. Invalid values fall back to defaults. */
export const parseStateFromUrl = (): { tab: TabId | null; filters: FilterState } => {
    if (typeof window === 'undefined') return { tab: null, filters: { ...INITIAL_FILTER_STATE } };
    const p = new URLSearchParams(window.location.search);

    const tabRaw = p.get('tab');
    const tab = tabRaw && VALID_TABS.includes(tabRaw as TabId) ? (tabRaw as TabId) : null;

    const dimRaw = p.get('dim');
    const timeDimension = (dimRaw && VALID_DIMS.includes(dimRaw as TimeDimension) ? dimRaw : 'Year') as TimeDimension;

    const filters: FilterState = {
        ...INITIAL_FILTER_STATE,
        timeDimension,
        timeValues: p.getAll('tv'),
        dateFrom: p.get('from') || undefined,
        dateTo: p.get('to') || undefined,
        regions: p.getAll('rg'),
        accounts: p.getAll('ac'),
    };
    return { tab, filters };
};

/** Replace the URL (no history entry) to reflect current state — makes the view shareable/refresh-safe. */
export const writeStateToUrl = (tab: TabId, filters: FilterState): void => {
    if (typeof window === 'undefined') return;
    const qs = serializeStateToUrl(tab, filters);
    const newUrl = `${window.location.pathname}${qs}${window.location.hash}`;
    window.history.replaceState(null, '', newUrl);
};
