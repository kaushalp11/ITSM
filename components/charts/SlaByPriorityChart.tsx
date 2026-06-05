
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LabelList } from 'recharts';
import { ChartProps } from '../../types';
import InsightPanel from '../InsightPanel';
import CustomTooltip, { ChartInfoTooltip } from '../CustomTooltip';

const SlaByPriorityChart: React.FC<ChartProps> = ({ data, title = "SLA Status by Priority", onDrillDown }) => {

  if (!data || data.length === 0) return <div className="h-64 flex items-center justify-center text-gray-400">No Data</div>;

  const handleClick = (entry: any) => {
      if (onDrillDown && entry && entry.name) {
          onDrillDown('priority', entry.name);
      }
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col h-full">
      <div className="flex items-center mb-2">
        <h3 className="text-lg font-bold text-gray-800">{title}</h3>
        <ChartInfoTooltip content="Stacked breakdown of Met vs. Breached tickets for each Priority level. Use this to ensure Critical (P1) tickets are not being breached." />
      </div>
      <p className="text-sm text-gray-500 mb-6">Compare Met vs. Breached counts across priority levels.</p>
      
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#9CA3AF" />
            <YAxis tick={{ fontSize: 11 }} stroke="#9CA3AF" />
            <Tooltip content={<CustomTooltip />} cursor={{fill: '#F9FAFB'}} />
            <Legend 
                formatter={(value) => (
                    <span title={value === 'SLA Met' ? 'Tickets successfully closed within SLA' : 'Tickets that missed the SLA deadline'}>
                        <span className="text-gray-700 dark:text-gray-300 font-medium cursor-help">{value}</span>
                    </span>
                )} 
            />
            <Bar 
                dataKey="met" 
                stackId="a" 
                fill="#10B981" 
                name="SLA Met" 
                radius={[0, 0, 4, 4]} 
                onClick={handleClick} 
                className="cursor-pointer hover:opacity-80 transition-opacity duration-300"
            >
                <LabelList dataKey="met" position="center" fontSize={10} fill="#fff" />
            </Bar>
            <Bar 
                dataKey="breached" 
                stackId="a" 
                fill="#EF4444" 
                name="SLA Breached" 
                radius={[4, 4, 0, 0]} 
                onClick={handleClick} 
                className="cursor-pointer hover:opacity-80 transition-opacity duration-300"
            >
                <LabelList dataKey="breached" position="top" fontSize={10} fill="#EF4444" />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <InsightPanel chartTitle={title} data={data} />
    </div>
  );
};

export default SlaByPriorityChart;
