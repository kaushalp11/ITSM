
import React from 'react';
import { X, User, Building2, Users as UsersIcon, CheckCircle, Inbox, Clock, ShieldCheck } from 'lucide-react';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    AreaChart, Area, Legend, LabelList,
} from 'recharts';
import { EntityProfile } from '../types';
import CustomTooltip from './CustomTooltip';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    profile: EntityProfile | null;
}

const TYPE_ICON = { agent: User, account: Building2, group: UsersIcon };
const TYPE_LABEL = { agent: 'Agent', account: 'Account', group: 'Assignment Group' };

const Stat: React.FC<{ icon: React.ComponentType<any>; label: string; value: string; tone?: string }> = ({ icon: Icon, label, value, tone = 'text-gray-900 dark:text-white' }) => (
    <div className="bg-gray-50 dark:bg-slate-800/60 rounded-xl p-3 border border-gray-100 dark:border-slate-700">
        <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">
            <Icon className="w-3 h-3" /> {label}
        </div>
        <div className={`text-xl font-bold font-mono ${tone}`}>{value}</div>
    </div>
);

const EntityDetailModal: React.FC<Props> = ({ isOpen, onClose, profile }) => {
    if (!isOpen || !profile) return null;

    const Icon = TYPE_ICON[profile.type];
    const slaTone = profile.slaCompliance == null ? 'text-gray-400'
        : profile.slaCompliance >= 85 ? 'text-green-600 dark:text-green-400'
        : profile.slaCompliance >= 80 ? 'text-amber-600 dark:text-amber-400'
        : 'text-red-600 dark:text-red-400';

    return (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200" onClick={onClose}>
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-4xl w-full flex flex-col max-h-[92vh] border border-gray-100 dark:border-slate-800" onClick={e => e.stopPropagation()}>
                {/* Header */}
                <div className="p-5 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-full bg-indigo-100 dark:bg-indigo-900/40 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                            <Icon className="w-6 h-6" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-gray-900 dark:text-white leading-tight">{profile.name}</h2>
                            <p className="text-xs text-gray-400 font-medium uppercase tracking-wider">{TYPE_LABEL[profile.type]} Profile</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"><X className="w-5 h-5" /></button>
                </div>

                <div className="overflow-y-auto p-5 space-y-6">
                    {/* KPI row */}
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                        <Stat icon={Inbox} label="Total" value={profile.total.toLocaleString()} />
                        <Stat icon={CheckCircle} label="Closed" value={profile.closed.toLocaleString()} tone="text-emerald-600 dark:text-emerald-400" />
                        <Stat icon={Inbox} label="Active" value={profile.active.toLocaleString()} tone="text-blue-600 dark:text-blue-400" />
                        <Stat icon={ShieldCheck} label="Res. SLA" value={profile.slaCompliance == null ? 'N/A' : `${profile.slaCompliance}%`} tone={slaTone} />
                        <Stat icon={Clock} label="Avg Res" value={profile.avgResolutionHours == null ? 'N/A' : `${profile.avgResolutionHours}h`} />
                    </div>

                    {/* Monthly trend */}
                    <div>
                        <h3 className="text-sm font-bold text-gray-700 dark:text-gray-200 mb-2">Monthly Volume (Opened vs Closed)</h3>
                        <div className="h-56 w-full bg-gray-50 dark:bg-slate-800/40 rounded-xl p-3 border border-gray-100 dark:border-slate-700">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={profile.monthly} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="entOpened" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#F59E0B" stopOpacity={0.3} /><stop offset="95%" stopColor="#F59E0B" stopOpacity={0} /></linearGradient>
                                        <linearGradient id="entClosed" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#10B981" stopOpacity={0.3} /><stop offset="95%" stopColor="#10B981" stopOpacity={0} /></linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" className="dark:stroke-slate-700" />
                                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#9CA3AF' }} />
                                    <YAxis tick={{ fontSize: 10, fill: '#9CA3AF' }} />
                                    <Tooltip content={<CustomTooltip />} />
                                    <Legend wrapperStyle={{ fontSize: 11 }} />
                                    <Area type="monotone" dataKey="opened" name="Opened" stroke="#F59E0B" fill="url(#entOpened)" strokeWidth={2} />
                                    <Area type="monotone" dataKey="closed" name="Closed" stroke="#10B981" fill="url(#entClosed)" strokeWidth={2} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Priority + breakdown */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                        <div>
                            <h3 className="text-sm font-bold text-gray-700 dark:text-gray-200 mb-2">By Priority</h3>
                            <div className="h-52 w-full bg-gray-50 dark:bg-slate-800/40 rounded-xl p-3 border border-gray-100 dark:border-slate-700">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={profile.byPriority} layout="vertical" margin={{ top: 0, right: 28, left: 30, bottom: 0 }}>
                                        <XAxis type="number" hide />
                                        <YAxis type="category" dataKey="name" width={80} tick={{ fontSize: 10, fill: '#6B7280' }} interval={0} />
                                        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'transparent' }} />
                                        <Bar dataKey="value" fill="#6366F1" radius={[0, 4, 4, 0]} barSize={16}>
                                            <LabelList dataKey="value" position="right" fontSize={10} fill="#6b7280" />
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                        <div>
                            <h3 className="text-sm font-bold text-gray-700 dark:text-gray-200 mb-2">{profile.breakdownLabel}</h3>
                            <div className="h-52 w-full bg-gray-50 dark:bg-slate-800/40 rounded-xl p-3 border border-gray-100 dark:border-slate-700">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={profile.breakdown} layout="vertical" margin={{ top: 0, right: 28, left: 30, bottom: 0 }}>
                                        <XAxis type="number" hide />
                                        <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 9, fill: '#6B7280' }} interval={0} />
                                        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'transparent' }} />
                                        <Bar dataKey="value" fill="#0EA5E9" radius={[0, 4, 4, 0]} barSize={14}>
                                            <LabelList dataKey="value" position="right" fontSize={10} fill="#6b7280" />
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>

                    {/* Recent tickets */}
                    <div>
                        <h3 className="text-sm font-bold text-gray-700 dark:text-gray-200 mb-2">Recent Tickets</h3>
                        <div className="overflow-x-auto rounded-xl border border-gray-100 dark:border-slate-700">
                            <table className="min-w-full text-sm">
                                <thead className="bg-gray-50 dark:bg-slate-800/60 text-[10px] uppercase tracking-wider text-gray-400">
                                    <tr>
                                        {['Number', 'State', 'Priority', 'Account', 'Region', 'Opened'].map(h => <th key={h} className="px-4 py-2 text-left font-semibold whitespace-nowrap">{h}</th>)}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                                    {profile.recent.map((t, i) => (
                                        <tr key={i} className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                                            <td className="px-4 py-2 font-medium text-indigo-600 dark:text-indigo-400 whitespace-nowrap">{t.number}</td>
                                            <td className="px-4 py-2 text-gray-600 dark:text-gray-300">{t.state}</td>
                                            <td className="px-4 py-2 text-gray-500 dark:text-gray-400">{t.priority}</td>
                                            <td className="px-4 py-2 text-gray-500 dark:text-gray-400">{t.account}</td>
                                            <td className="px-4 py-2 text-gray-500 dark:text-gray-400">{t.region}</td>
                                            <td className="px-4 py-2 text-gray-500 dark:text-gray-400 whitespace-nowrap">{t.opened}</td>
                                        </tr>
                                    ))}
                                    {profile.recent.length === 0 && (
                                        <tr><td colSpan={6} className="px-4 py-6 text-center text-gray-400">No tickets in current scope.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default EntityDetailModal;
