
import React from 'react';
import { ComposedChart, Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LabelList } from 'recharts';
import { SlaTrendData, ChartProps } from '../../types';
import InsightPanel from '../InsightPanel';
import CustomTooltip, { ChartInfoTooltip } from '../CustomTooltip';

const SlaPerformanceChart: React.FC<ChartProps> = ({ data, title="SLA Performance (%)" }) => {

  if (!data || data.length === 0) return <div className="h-64 flex items-center justify-center text-gray-400">No Data</div>;

  return (
    <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 flex flex-col h-full chart-card">
      <div className="flex items-center mb-2">
        <h3 className="text-lg font-bold text-gray-800 dark:text-white">{title}</h3>
        <ChartInfoTooltip content="Trends of SLA adherence over time. The Green Line shows the % of tickets that met the SLA deadline. Bars show total volume." />
      </div>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Historical trend of SLA compliance percentage vs. total ticket volume.</p>
      
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" className="dark:stroke-slate-700" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#9CA3AF" />
            <YAxis yAxisId="left" tick={{ fontSize: 11 }} stroke="#9CA3AF" domain={[0, 100]} />
            <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} stroke="#9CA3AF" hide />
            <Tooltip 
                content={<CustomTooltip 
                    formatter={(val: number, name: string) => {
                        if (name.includes('Volume')) return [String(val), name];
                        return [`${val}%`, name];
                    }} 
                />} 
            />
            <Legend 
                formatter={(value) => (
                    <span title={value === '% Met' ? 'Percentage of tickets meeting SLA' : 'Total tickets processed in the period'}>
                        <span className="text-gray-700 dark:text-gray-300 font-medium cursor-help">{value}</span>
                    </span>
                )} 
            />
            <Bar 
              yAxisId="right" 
              dataKey="volume" 
              fill="#E5E7EB" 
              name="Ticket Volume" 
              barSize={20} 
              radius={[4, 4, 0, 0]}
              className="hover:opacity-80 transition-opacity duration-300"
            >
                <LabelList dataKey="volume" position="top" fontSize={10} fill="#9CA3AF" />
            </Bar>
            <Line 
              yAxisId="left" 
              type="monotone" 
              dataKey="slaMetPct" 
              stroke="#10B981" 
              strokeWidth={3} 
              name="% Met" 
              dot={{ r: 4 }}
              activeDot={{ r: 6, strokeWidth: 2, stroke: "#fff" }}
            >
                <LabelList dataKey="slaMetPct" position="top" fontSize={10} fill="#10B981" formatter={(val: number) => `${val}%`} />
            </Line>
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <InsightPanel chartTitle={title} data={data} />
    </div>
  );
};

export default SlaPerformanceChart;
