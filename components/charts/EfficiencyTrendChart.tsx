
import React from 'react';
import { ComposedChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LabelList } from 'recharts';
import { ChartProps } from '../../types';
import InsightPanel from '../InsightPanel';
import CustomTooltip, { ChartInfoTooltip } from '../CustomTooltip';

const EfficiencyTrendChart: React.FC<ChartProps> = ({ data, title = "Efficiency Trend Forecast" }) => {
  if (!data || data.length === 0) return <div className="h-64 flex items-center justify-center text-gray-400">No Data</div>;

  return (
    <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 flex flex-col h-full chart-card">
      <div className="flex items-center mb-2">
        <h3 className="text-lg font-bold text-gray-800 dark:text-white">{title}</h3>
        <ChartInfoTooltip content="Historical and Forecasted Average Resolution Time. Lower is better." />
      </div>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Historical and Forecasted Average Resolution Time (Hours).</p>
      
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" className="dark:stroke-slate-700" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#9CA3AF" />
            <YAxis tick={{ fontSize: 11 }} stroke="#9CA3AF" />
            <Tooltip 
                content={<CustomTooltip 
                    formatter={(val: number) => [`${val} hrs`, 'Avg Time']}
                />} 
            />
            <Legend 
                formatter={(value) => (
                    <span title={value === 'Actual Avg Time' ? 'Recorded historical average time' : 'Projected future efficiency trend'}>
                        <span className="text-gray-700 dark:text-gray-300 font-medium cursor-help">{value}</span>
                    </span>
                )} 
            />
            <Line 
                type="monotone" 
                dataKey="value" 
                name="Actual Avg Time" 
                stroke="#6366F1" 
                strokeWidth={2} 
                dot={{ r: 4 }} 
                activeDot={{ r: 6, strokeWidth: 2, stroke: "#fff" }}
            />
            <Line 
                type="monotone" 
                dataKey="forecast" 
                name="Projected Trend" 
                stroke="#F59E0B" 
                strokeWidth={2} 
                strokeDasharray="5 5"
                dot={{ r: 4 }}
                connectNulls={true}
                activeDot={{ r: 6, strokeWidth: 2, stroke: "#fff" }}
            >
                <LabelList dataKey="forecast" position="top" fontSize={10} fill="#F59E0B" />
            </Line>
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-4 bg-blue-50 dark:bg-blue-900/30 p-2 rounded text-xs text-blue-800 dark:text-blue-200 border border-blue-100 dark:border-blue-800">
         Lower values are better. An increasing trend suggests potential process bottlenecks or staffing shortages.
      </div>
      <InsightPanel chartTitle={title} data={data} />
    </div>
  );
};

export default EfficiencyTrendChart;
