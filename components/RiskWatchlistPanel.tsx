
import React from 'react';
import { X, AlertTriangle, Building2, Globe, User, ShieldAlert, ChevronRight } from 'lucide-react';
import { RiskWatch, RiskItem, EntityType } from '../types';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    data: RiskWatch;
    onSelectEntity?: (name: string, type: EntityType) => void;
}

const SEV_DOT = { RED: 'bg-red-500', AMBER: 'bg-amber-500' };
const SEV_TEXT = { RED: 'text-red-600 dark:text-red-400', AMBER: 'text-amber-600 dark:text-amber-400' };

const RiskRow: React.FC<{ item: RiskItem; onClick?: () => void }> = ({ item, onClick }) => {
    const clickable = !!onClick;
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={!clickable}
            className={`w-full flex items-start gap-3 p-3 rounded-xl border border-gray-100 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-left transition-colors ${clickable ? 'hover:border-indigo-200 dark:hover:border-indigo-800 hover:bg-indigo-50/40 dark:hover:bg-indigo-900/10 cursor-pointer' : ''}`}
        >
            <span className={`w-2.5 h-2.5 rounded-full shrink-0 mt-1.5 ${SEV_DOT[item.severity]}`} />
            <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-gray-900 dark:text-white truncate">{item.name}</span>
                    <span className={`text-xs font-bold shrink-0 ${SEV_TEXT[item.severity]}`}>{item.severity}</span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{item.note}</p>
            </div>
            {clickable && <ChevronRight className="w-4 h-4 text-gray-300 dark:text-slate-600 shrink-0 mt-1" />}
        </button>
    );
};

const Section: React.FC<{ icon: React.ComponentType<any>; title: string; items: RiskItem[]; children: (item: RiskItem) => React.ReactNode }> = ({ icon: Icon, title, items, children }) => (
    <div>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
            <Icon className="w-3.5 h-3.5" /> {title} <span className="text-gray-300 dark:text-slate-600">({items.length})</span>
        </div>
        {items.length === 0 ? (
            <p className="text-xs text-gray-400 italic px-1 pb-2">No alerts in this category.</p>
        ) : (
            <div className="space-y-2">{items.map((item, i) => <React.Fragment key={`${item.name}-${i}`}>{children(item)}</React.Fragment>)}</div>
        )}
    </div>
);

const RiskWatchlistPanel: React.FC<Props> = ({ isOpen, onClose, data, onSelectEntity }) => {
    if (!isOpen) return null;

    const handleEntity = (item: RiskItem) => {
        if (item.entityType && onSelectEntity) {
            onSelectEntity(item.name, item.entityType);
            onClose();
        }
    };

    return (
        <div className="fixed inset-0 z-[130] flex justify-end bg-slate-900/40 backdrop-blur-[2px] animate-in fade-in duration-200" onClick={onClose}>
            <div
                className="w-full max-w-md h-full bg-white dark:bg-slate-900 shadow-2xl border-l border-gray-100 dark:border-slate-800 flex flex-col animate-in slide-in-from-right duration-300"
                onClick={e => e.stopPropagation()}
            >
                <div className="p-5 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-full bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center text-amber-600 dark:text-amber-400">
                            <ShieldAlert className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 className="text-base font-bold text-gray-900 dark:text-white leading-tight">Risk Watchlist</h2>
                            <p className="text-[11px] text-gray-400 font-medium">{data.total} active alert{data.total === 1 ? '' : 's'} in current scope</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"><X className="w-5 h-5" /></button>
                </div>

                <div className="flex-1 overflow-y-auto p-5 space-y-6">
                    {data.total === 0 && (
                        <div className="flex flex-col items-center justify-center py-16 text-center text-gray-400">
                            <ShieldAlert className="w-12 h-12 mb-3 opacity-20" />
                            <p className="font-semibold text-gray-500 dark:text-gray-400">All clear</p>
                            <p className="text-xs mt-1 max-w-[14rem]">No accounts, regions, or agents are flagged for the current filters.</p>
                        </div>
                    )}

                    {data.total > 0 && (
                        <>
                            <Section icon={Building2} title="Accounts at Risk" items={data.accounts}>
                                {(item) => <RiskRow item={item} onClick={item.entityType && onSelectEntity ? () => handleEntity(item) : undefined} />}
                            </Section>
                            <Section icon={Globe} title="Regions Trending Up" items={data.regions}>
                                {(item) => <RiskRow item={item} />}
                            </Section>
                            <Section icon={User} title="Agents Declining" items={data.agents}>
                                {(item) => <RiskRow item={item} onClick={item.entityType && onSelectEntity ? () => handleEntity(item) : undefined} />}
                            </Section>
                        </>
                    )}
                </div>

                <div className="p-4 border-t border-gray-100 dark:border-slate-800 flex items-start gap-2 text-[11px] text-gray-400">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    Heuristic early-warning signals. Accounts use current-scope RAG; regions/agents compare the latest vs prior month.
                </div>
            </div>
        </div>
    );
};

export default RiskWatchlistPanel;
