
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine, LabelList, Cell } from 'recharts';
import { ChartProps } from '../../types';
import InsightPanel from '../InsightPanel';
import CustomTooltip, { ChartInfoTooltip } from '../CustomTooltip';

const SlaRiskChart: React.FC<ChartProps> = ({ data, title = "SLA Breach Risk Index" }) => {
  if (!data || data.length === 0) return <div className="h-64 flex items-center justify-center text-gray-400">No Data</div>;

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col h-full">
      <div className="flex items-center mb-2">
        <h3 className="text-lg font-bold text-gray-800">{title}</h3>
        <ChartInfoTooltip content="Ratio of (Tickets Opened / Tickets Closed). A value > 1.0 means the backlog is growing (risk). A value < 1.0 means the team is clearing the backlog (safe)." />
      </div>
      <p className="text-sm text-gray-500 mb-6">Ratio of Inflow vs. Closure Rate (>1.0 is Critical Risk).</p>
      
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#9CA3AF" />
            <YAxis tick={{ fontSize: 11 }} stroke="#9CA3AF" />
            <Tooltip content={<CustomTooltip />} />
            <Legend 
                formatter={(value) => (
                    <span title={value === 'Risk Index' ? 'Calculated as Opened Volume / Closed Volume' : ''}>
                        <span className="text-gray-700 dark:text-gray-300 font-medium cursor-help">{value}</span>
                    </span>
                )} 
            />
            <ReferenceLine y={1} stroke="red" strokeDasharray="3 3" label={{ position: 'top', value: 'Critical Threshold', fill: 'red', fontSize: 10 }} />
            <Bar 
              dataKey="riskIndex" 
              name="Risk Index" 
              barSize={40}
              className="hover:opacity-80 transition-opacity duration-300"
            >
                {data.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={entry.riskIndex > 1 ? '#EF4444' : '#10B981'} />
                ))}
                <LabelList dataKey="riskIndex" position="top" fontSize={10} fill="#666" />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-4 bg-red-50 p-2 rounded text-xs text-red-800 border border-red-100">
         <strong>Risk Index &gt; 1.0</strong> means tickets are arriving faster than they are being closed, leading to backlog accumulation and eventual SLA breaches.
      </div>
      <InsightPanel chartTitle={title} data={data} />
    </div>
  );
};

export default SlaRiskChart;
