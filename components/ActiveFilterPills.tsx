
import React from 'react';
import { X, Filter } from 'lucide-react';
import { FilterState } from '../types';

interface Props {
    filters: FilterState;
    onChange: (partial: Partial<FilterState>) => void;
    onClear: () => void;
}

interface Pill {
    key: string;
    label: string;
    remove: () => void;
}

// Renders a removable chip per active filter value so users always see (and can
// undo) exactly what scope they're viewing. Returns null when nothing is active.
const ActiveFilterPills: React.FC<Props> = ({ filters, onChange, onClear }) => {
    const pills: Pill[] = [];

    // Time values (Year / Quarter / Month / Week)
    filters.timeValues.forEach(v => {
        pills.push({
            key: `t-${v}`,
            label: `${filters.timeDimension}: ${v}`,
            remove: () => onChange({ timeValues: filters.timeValues.filter(x => x !== v) }),
        });
    });

    // Custom date range (single pill)
    if (filters.timeDimension === 'Custom' && (filters.dateFrom || filters.dateTo)) {
        const from = filters.dateFrom || '…';
        const to = filters.dateTo || '…';
        pills.push({
            key: 'custom-range',
            label: `Range: ${from} → ${to}`,
            remove: () => onChange({ dateFrom: undefined, dateTo: undefined }),
        });
    }

    filters.regions.forEach(v => {
        pills.push({
            key: `r-${v}`,
            label: `Region: ${v}`,
            remove: () => onChange({ regions: filters.regions.filter(x => x !== v) }),
        });
    });

    filters.accounts.forEach(v => {
        pills.push({
            key: `a-${v}`,
            label: `Account: ${v}`,
            remove: () => onChange({ accounts: filters.accounts.filter(x => x !== v) }),
        });
    });

    if (pills.length === 0) return null;

    return (
        <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400">
                <Filter className="w-3.5 h-3.5" /> Active:
            </span>
            {pills.map(pill => (
                <button
                    key={pill.key}
                    onClick={pill.remove}
                    className="group flex items-center gap-1.5 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-800 px-2.5 py-1 rounded-full text-xs font-medium hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors"
                    title="Remove filter"
                >
                    <span>{pill.label}</span>
                    <X className="w-3 h-3 opacity-50 group-hover:opacity-100 transition-opacity" />
                </button>
            ))}
            <button
                onClick={onClear}
                className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline ml-1"
            >
                Clear all
            </button>
        </div>
    );
};

export default ActiveFilterPills;
