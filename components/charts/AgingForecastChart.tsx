
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LabelList } from 'recharts';
import { ChartProps } from '../../types';
import InsightPanel from '../InsightPanel';
import CustomTooltip from '../CustomTooltip';

const AgingForecastChart: React.FC<ChartProps> = ({ data, onDrillDown, title = "Projected Aging (Next 30 Days)" }) => {

  if (!data || data.length === 0) return <div className="h-64 flex items-center justify-center text-gray-400">No Data</div>;

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col h-full">
      <h3 className="text-lg font-bold text-gray-800 mb-2">{title}</h3>
      <p className="text-sm text-gray-500 mb-6">Current backlog buckets vs. forecast based on net velocity</p>
      
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#9CA3AF" />
            <YAxis tick={{ fontSize: 11 }} stroke="#9CA3AF" />
            <Tooltip content={<CustomTooltip />} cursor={{fill: '#F9FAFB'}} />
            <Legend formatter={(value) => <span className="text-gray-700 dark:text-gray-300 font-medium">{value}</span>} />
            <Bar 
              dataKey="current" 
              name="Current Count" 
              fill="#3B82F6" 
              radius={[4, 4, 0, 0]}
              className="hover:opacity-80 transition-opacity duration-300"
            >
                <LabelList dataKey="current" position="top" fontSize={10} fill="#666" />
            </Bar>
            <Bar 
              dataKey="projected" 
              name="Forecast (+30 days)" 
              fill="#8B5CF6" 
              radius={[4, 4, 0, 0]}
              className="hover:opacity-80 transition-opacity duration-300"
            >
                <LabelList dataKey="projected" position="top" fontSize={10} fill="#666" />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <InsightPanel chartTitle={title} data={data} />
    </div>
  );
};

export default AgingForecastChart;
