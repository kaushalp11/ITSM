
import React from 'react';
import { ComposedChart, Line, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LabelList } from 'recharts';
import { ChartProps } from '../../types';
import InsightPanel from '../InsightPanel';
import CustomTooltip, { ChartInfoTooltip } from '../CustomTooltip';

const PriorityForecastChart: React.FC<ChartProps> = ({ data, title = "High Priority Forecast" }) => {
  if (!data || data.length === 0) return <div className="h-64 flex items-center justify-center text-gray-400">No Data</div>;

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col h-full">
      <div className="flex items-center mb-2">
        <h3 className="text-lg font-bold text-gray-800">{title}</h3>
        <ChartInfoTooltip content="Forecast for Critical & High Priority Incidents (P1/P2) volume." />
      </div>
      <p className="text-sm text-gray-500 mb-6">Forecast for Critical & High Priority Incidents.</p>
      
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#9CA3AF" />
            <YAxis tick={{ fontSize: 11 }} stroke="#9CA3AF" />
            <Tooltip content={<CustomTooltip />} />
            <Legend 
                formatter={(value) => (
                    <span title={value === 'Actual Volume' ? 'Recorded volume of high priority tickets' : 'Predicted volume of high priority tickets'}>
                        <span className="text-gray-700 dark:text-gray-300 font-medium cursor-help">{value}</span>
                    </span>
                )} 
            />
            <Area 
                type="monotone" 
                dataKey="opened" 
                name="Actual Volume" 
                fill="#EF4444" 
                fillOpacity={0.1} 
                stroke="#EF4444" 
                activeDot={{ r: 6, strokeWidth: 2, stroke: "#fff" }}
            />
            <Line 
                type="monotone" 
                dataKey="forecast" 
                name="Forecast" 
                stroke="#EF4444" 
                strokeWidth={3} 
                strokeDasharray="5 5" 
                dot={{ r: 4 }}
                connectNulls={true}
                activeDot={{ r: 6, strokeWidth: 2, stroke: "#fff" }}
            >
                <LabelList dataKey="forecast" position="top" fontSize={10} fill="#EF4444" />
            </Line>
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <InsightPanel chartTitle={title} data={data} />
    </div>
  );
};

export default PriorityForecastChart;
