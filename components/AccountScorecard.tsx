
import React, { useState, useMemo } from 'react';
import { AccountScore } from '../types';
import { ChevronUp, ChevronDown, ShieldCheck } from 'lucide-react';
import { ChartInfoTooltip } from './CustomTooltip';

interface Props {
    data: AccountScore[];
    onSelectAccount?: (name: string) => void;
}

type SortField = 'account' | 'closedIncidents' | 'resolutionBreaches' | 'slaMetPct';

const RAG_BADGE: Record<AccountScore['rag'], string> = {
    GREEN: 'bg-green-100 dark:bg-green-900/40 text-green-800 dark:text-green-300',
    AMBER: 'bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300',
    RED: 'bg-red-100 dark:bg-red-900/40 text-red-800 dark:text-red-300',
};

const RAG_DOT: Record<AccountScore['rag'], string> = {
    GREEN: 'bg-green-500',
    AMBER: 'bg-amber-500',
    RED: 'bg-red-500',
};

const AccountScorecard: React.FC<Props> = ({ data, onSelectAccount }) => {
    const [sortField, setSortField] = useState<SortField>('closedIncidents');
    const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

    const handleSort = (field: SortField) => {
        if (sortField === field) {
            setSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
        } else {
            setSortField(field);
            setSortDir(field === 'account' ? 'asc' : 'desc');
        }
    };

    const sorted = useMemo(() => {
        const copy = [...data];
        copy.sort((a, b) => {
            const va = a[sortField];
            const vb = b[sortField];
            let cmp = 0;
            if (typeof va === 'number' && typeof vb === 'number') cmp = va - vb;
            else cmp = String(va).localeCompare(String(vb));
            return sortDir === 'asc' ? cmp : -cmp;
        });
        return copy;
    }, [data, sortField, sortDir]);

    const counts = useMemo(() => ({
        green: data.filter(d => d.rag === 'GREEN').length,
        amber: data.filter(d => d.rag === 'AMBER').length,
        red: data.filter(d => d.rag === 'RED').length,
    }), [data]);

    const SortIcon: React.FC<{ field: SortField }> = ({ field }) =>
        sortField === field
            ? (sortDir === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)
            : <ChevronDown className="w-3 h-3 opacity-20" />;

    return (
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 overflow-hidden flex flex-col">
            <div className="p-6 border-b border-gray-100 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
                        <ShieldCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                        Account SLA Scorecard
                        <ChartInfoTooltip content="Per account: closed incidents (Incident table) and Resolution SLA Met % (Task SLA table). RAG: GREEN >= 85%, AMBER 80-85%, RED < 80%." />
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Resolution SLA health by customer account.</p>
                </div>
                <div className="flex items-center gap-3 text-xs font-semibold">
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-green-500" /> {counts.green} Green</span>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> {counts.amber} Amber</span>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-red-500" /> {counts.red} Red</span>
                </div>
            </div>

            <div className="overflow-auto max-h-[480px]">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-gray-50 dark:bg-slate-900/50 sticky top-0 z-10 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        <tr>
                            <th className="px-6 py-3 cursor-pointer hover:text-indigo-600" onClick={() => handleSort('account')}>
                                <div className="flex items-center gap-1">Account <SortIcon field="account" /></div>
                            </th>
                            <th className="px-6 py-3 cursor-pointer hover:text-indigo-600 text-right" onClick={() => handleSort('closedIncidents')}>
                                <div className="flex items-center justify-end gap-1">Closed <SortIcon field="closedIncidents" /></div>
                            </th>
                            <th className="px-6 py-3 cursor-pointer hover:text-indigo-600 text-right" onClick={() => handleSort('resolutionBreaches')}>
                                <div className="flex items-center justify-end gap-1">Res. Breaches <SortIcon field="resolutionBreaches" /></div>
                            </th>
                            <th className="px-6 py-3 cursor-pointer hover:text-indigo-600 text-right" onClick={() => handleSort('slaMetPct')}>
                                <div className="flex items-center justify-end gap-1">Resolution SLA % <SortIcon field="slaMetPct" /></div>
                            </th>
                            <th className="px-6 py-3 text-center">RAG</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-700 text-sm">
                        {sorted.map(row => (
                            <tr key={row.account} className="hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors">
                                <td className="px-6 py-3 font-medium text-gray-900 dark:text-gray-100">
                                    <button
                                        type="button"
                                        onClick={() => onSelectAccount?.(row.account)}
                                        disabled={!onSelectAccount}
                                        className={`flex items-center gap-2 text-left ${onSelectAccount ? 'hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer' : ''}`}
                                        title={onSelectAccount ? 'View account profile' : undefined}
                                    >
                                        <span className={`w-2 h-2 rounded-full shrink-0 ${RAG_DOT[row.rag]}`} />
                                        <span className={onSelectAccount ? 'underline decoration-dotted decoration-gray-300 underline-offset-4' : ''}>{row.account}</span>
                                    </button>
                                </td>
                                <td className="px-6 py-3 text-right font-mono text-gray-700 dark:text-gray-300">{row.closedIncidents.toLocaleString()}</td>
                                <td className="px-6 py-3 text-right font-mono text-gray-700 dark:text-gray-300">{row.resolutionBreaches.toLocaleString()}</td>
                                <td className="px-6 py-3 text-right font-mono font-bold text-gray-900 dark:text-white">{row.slaMetPct}%</td>
                                <td className="px-6 py-3 text-center">
                                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${RAG_BADGE[row.rag]}`}>
                                        {row.rag}
                                    </span>
                                </td>
                            </tr>
                        ))}
                        {sorted.length === 0 && (
                            <tr><td colSpan={5} className="px-6 py-10 text-center text-gray-400">No account data in the current scope.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default AccountScorecard;
