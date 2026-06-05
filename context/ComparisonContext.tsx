
import { createContext, useContext } from 'react';
import { RawTicket } from '../types';

// Carries previous-period datasets + compare-mode flag to every ChartWrapper without
// threading props through each tab. ChartWrapper reads this to render current-vs-previous.
export interface ComparisonValue {
    compareMode: boolean;
    prevTickets: RawTicket[] | null;   // previous-period incident rows
    prevSlaRows: RawTicket[] | null;   // previous-period Task SLA rows
    label: string;                     // e.g. "vs 2025"
}

const ComparisonContext = createContext<ComparisonValue>({
    compareMode: false,
    prevTickets: null,
    prevSlaRows: null,
    label: '',
});

export const ComparisonProvider = ComparisonContext.Provider;
export const useComparison = () => useContext(ComparisonContext);
