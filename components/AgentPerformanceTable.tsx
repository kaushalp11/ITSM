
import React, { useState } from 'react';
import { AgentMetric } from '../types';
import { ChevronUp, ChevronDown, User, ArrowUpRight, Clock, CheckCircle } from 'lucide-react';

interface Props {
  data: AgentMetric[];
  onSelectAgent?: (name: string) => void;
}

const AgentPerformanceTable: React.FC<Props> = ({ data, onSelectAgent }) => {
  const [sortField, setSortField] = useState<keyof AgentMetric>('resolved');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  const handleSort = (field: keyof AgentMetric) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const sortedData = [...data].sort((a, b) => {
    const valA = a[sortField];
    const valB = b[sortField];
    if (typeof valA === 'number' && typeof valB === 'number') {
        return sortDirection === 'asc' ? valA - valB : valB - valA;
    }
    return 0;
  });

  const topPerformer = [...data].sort((a, b) => b.resolved - a.resolved)[0];

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex flex-col h-full animate-in fade-in">
        <div className="p-6 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
            <div>
                <h3 className="text-lg font-bold text-gray-800">Agent Performance Matrix</h3>
                <p className="text-sm text-gray-500">Performance metrics for individual team members</p>
            </div>
            {topPerformer && (
                <div className="flex items-center gap-2 bg-indigo-50 px-3 py-1.5 rounded-full border border-indigo-100">
                    <User className="w-4 h-4 text-indigo-600" />
                    <span className="text-xs text-indigo-900 font-medium">Top Performer: <span className="font-bold">{topPerformer.name}</span> ({topPerformer.resolved} Solved)</span>
                </div>
            )}
        </div>

        <div className="overflow-auto flex-1">
            <table className="w-full text-left border-collapse">
                <thead className="bg-gray-50 sticky top-0 z-10 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    <tr>
                        <th className="px-6 py-3 cursor-pointer hover:text-indigo-600" onClick={() => handleSort('name')}>Agent</th>
                        <th className="px-6 py-3 cursor-pointer hover:text-indigo-600 text-right" onClick={() => handleSort('resolved')}>
                            <div className="flex items-center justify-end gap-1">Solved <ArrowUpRight className="w-3 h-3" /></div>
                        </th>
                        <th className="px-6 py-3 cursor-pointer hover:text-indigo-600 text-right" onClick={() => handleSort('active')}>
                            Active
                        </th>
                         <th className="px-6 py-3 cursor-pointer hover:text-indigo-600 text-right" onClick={() => handleSort('avgTime')}>
                            <div className="flex items-center justify-end gap-1">Avg Time (Hrs) <Clock className="w-3 h-3" /></div>
                        </th>
                         <th className="px-6 py-3 cursor-pointer hover:text-indigo-600 text-right" onClick={() => handleSort('slaCompliance')}>
                            <div className="flex items-center justify-end gap-1">SLA Met % <CheckCircle className="w-3 h-3" /></div>
                        </th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                    {sortedData.map((agent, idx) => (
                        <tr key={agent.name} className="hover:bg-gray-50 transition-colors">
                            <td className="px-6 py-4 font-medium text-gray-900">
                                <button
                                    type="button"
                                    onClick={() => onSelectAgent?.(agent.name)}
                                    disabled={!onSelectAgent}
                                    className={`flex items-center gap-3 text-left ${onSelectAgent ? 'hover:text-indigo-600 cursor-pointer' : ''}`}
                                    title={onSelectAgent ? 'View agent profile' : undefined}
                                >
                                    <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 text-xs font-bold">
                                        {agent.name.charAt(0)}
                                    </div>
                                    <span className={onSelectAgent ? 'underline decoration-dotted decoration-gray-300 underline-offset-4' : ''}>{agent.name}</span>
                                </button>
                            </td>
                            <td className="px-6 py-4 text-right">
                                <span className="font-bold text-gray-800">{agent.resolved}</span>
                                <div className="w-full bg-gray-100 rounded-full h-1 mt-1">
                                    <div className="bg-indigo-500 h-1 rounded-full" style={{ width: `${Math.min(100, (agent.resolved / (topPerformer?.resolved || 1)) * 100)}%` }}></div>
                                </div>
                            </td>
                            <td className="px-6 py-4 text-right text-gray-600">{agent.active}</td>
                            <td className="px-6 py-4 text-right font-mono">
                                <span className="text-gray-900 dark:text-gray-100 font-bold">{agent.avgTime}</span>
                                <span className="text-gray-500 dark:text-gray-400 text-xs ml-1">hr</span>
                            </td>
                            <td className="px-6 py-4 text-right">
                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                    agent.slaCompliance >= 95 ? 'bg-green-100 text-green-800' :
                                    agent.slaCompliance >= 85 ? 'bg-yellow-100 text-yellow-800' :
                                    'bg-red-100 text-red-800'
                                }`}>
                                    {agent.slaCompliance}%
                                </span>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    </div>
  );
};

export default AgentPerformanceTable;