
import React, { useMemo } from 'react';
import { RawTicket } from '../types';
import { ArrowLeft, Download, BarChart2, Calendar } from 'lucide-react';
import * as XLSX from 'xlsx';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList, AreaChart, Area } from 'recharts';
import { groupTicketsByField, processMonthlyTrend } from '../services/dataProcessor';
import CustomTooltip from './CustomTooltip';

interface Props {
  data: RawTicket[];
  onBack: () => void;
  filterTitle: string;
}

const DrillDownTable: React.FC<Props> = ({ data, onBack, filterTitle }) => {
  const handleExport = () => {
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "FilteredData");
    XLSX.writeFile(wb, `export-${filterTitle.replace(/\s/g, '-')}.xlsx`);
  };

  // Calculate Summary Metrics for the current filtered view
  const topAccounts = useMemo(() => groupTicketsByField(data, 'account', 8), [data]);
  const trendData = useMemo(() => processMonthlyTrend(data), [data]);

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      <div className="flex items-center justify-between bg-white dark:bg-slate-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700">
        <div className="flex items-center gap-4">
          <button 
            onClick={onBack}
            className="flex items-center gap-2 text-gray-600 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400 font-medium transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Dashboard
          </button>
          <div className="h-6 w-px bg-gray-300 dark:bg-slate-600"></div>
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Drill Down Analysis</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">Filter: <span className="font-medium text-indigo-600 dark:text-indigo-400">{filterTitle}</span> ({data.length} records)</p>
          </div>
        </div>
        <button 
            onClick={handleExport}
            className="flex items-center gap-2 bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300 hover:bg-green-100 dark:hover:bg-green-900/50 px-4 py-2 rounded-lg text-sm font-medium transition-colors border border-green-200 dark:border-green-800"
        >
            <Download className="w-4 h-4" />
            Export View
        </button>
      </div>

      {/* Summary Charts Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white dark:bg-slate-800 p-5 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700">
             <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-4 flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-indigo-500"/> Top Contributing Accounts in this View
             </h4>
             <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={topAccounts} layout="vertical" margin={{ top: 0, right: 30, left: 20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#e5e7eb" className="dark:stroke-slate-700"/>
                         <XAxis type="number" hide />
                         <YAxis type="category" dataKey="name" width={100} tick={{fontSize: 10, fill: '#9CA3AF'}} interval={0} />
                         <Tooltip content={<CustomTooltip />} cursor={{fill: 'transparent'}} />
                         <Bar dataKey="value" fill="#6366F1" radius={[0, 4, 4, 0]} barSize={16}>
                             <LabelList dataKey="value" position="right" fontSize={10} fill="#6b7280" />
                         </Bar>
                    </BarChart>
                </ResponsiveContainer>
             </div>
          </div>

          <div className="bg-white dark:bg-slate-800 p-5 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700">
             <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-4 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-amber-500"/> Monthly Volume Trend (Opened)
             </h4>
             <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <defs>
                            <linearGradient id="colorOpened" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.3}/>
                                <stop offset="95%" stopColor="#F59E0B" stopOpacity={0}/>
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" className="dark:stroke-slate-700" />
                        <XAxis dataKey="date" tick={{fontSize: 10, fill: '#9CA3AF'}} stroke="#e5e7eb" />
                        <YAxis tick={{fontSize: 10, fill: '#9CA3AF'}} stroke="#e5e7eb" />
                        <Tooltip content={<CustomTooltip />} />
                        <Area 
                            type="monotone" 
                            dataKey="opened" 
                            name="Opened Tickets"
                            stroke="#F59E0B" 
                            fillOpacity={1} 
                            fill="url(#colorOpened)" 
                            strokeWidth={2}
                            activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }}
                        />
                    </AreaChart>
                </ResponsiveContainer>
             </div>
          </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-700">
            <thead className="bg-gray-50 dark:bg-slate-900/50">
              <tr>
                {['Number', 'State', 'Priority', 'Region', 'Account', 'Opened', 'Closed', 'Breached', 'SLA Def'].map(h => (
                  <th key={h} className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-slate-800 divide-y divide-gray-200 dark:divide-slate-700">
              {data.slice(0, 100).map((t, idx) => (
                <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors">
                  <td className="px-6 py-4 text-sm font-medium text-indigo-600 dark:text-indigo-400">{t.number}</td>
                  <td className="px-6 py-4 text-sm text-gray-900 dark:text-gray-200">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        t.state.toLowerCase().includes('close') ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' : 
                        t.state.toLowerCase().includes('open') ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300' : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300'
                    }`}>
                        {t.state}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">{t.priority}</td>
                  <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">{t.region}</td>
                  <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">{t.account}</td>
                  <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap">
                     {typeof t.opened_at === 'string' ? t.opened_at.split('T')[0] : 'N/A'}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap">
                     {t.closed_at ? (typeof t.closed_at === 'string' ? t.closed_at.split('T')[0] : 'N/A') : '-'}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">
                     {t.has_breached ? <span className="text-red-600 dark:text-red-400 font-bold">Yes</span> : <span className="text-green-600 dark:text-green-400">No</span>}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400 truncate max-w-xs">{t.sla_definition}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {data.length > 100 && (
            <div className="px-6 py-4 border-t border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-900 text-center text-sm text-gray-500 dark:text-gray-400">
                Showing first 100 records. Export to see full dataset.
            </div>
        )}
      </div>
    </div>
  );
};

export default DrillDownTable;
