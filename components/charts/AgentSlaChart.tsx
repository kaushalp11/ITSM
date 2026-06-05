
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LabelList } from 'recharts';
import { ChartProps } from '../../types';
import InsightPanel from '../InsightPanel';
import CustomTooltip, { ChartInfoTooltip } from '../CustomTooltip';

const AgentSlaChart: React.FC<ChartProps> = ({ data, title = "Agent SLA Compliance", onDrillDown }) => {

  if (!data || data.length === 0) return <div className="h-64 flex items-center justify-center text-gray-400">No Data</div>;

  const handleClick = (entry: any) => {
      if (onDrillDown && entry && entry.name) {
          onDrillDown('generic_name', entry.name);
      }
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col h-full">
      <div className="flex items-center mb-2">
        <h3 className="text-lg font-bold text-gray-800">{title}</h3>
        <ChartInfoTooltip content="Shows total tickets per agent, stacked by Met vs Breached status. Identifies agents who may be struggling with SLA adherence despite high volume." />
      </div>
      <p className="text-sm text-gray-500 mb-6">Stacked bar showing proportion of SLA Met vs. Breached tickets for each agent.</p>
      
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#9CA3AF" interval={0} angle={-45} textAnchor="end" height={60} />
            <YAxis tick={{ fontSize: 11 }} stroke="#9CA3AF" />
            <Tooltip content={<CustomTooltip />} cursor={{fill: '#F9FAFB'}} />
            <Legend 
                formatter={(value) => (
                    <span title={value === 'Met' ? 'Tickets resolved within SLA' : 'Tickets that breached SLA'}>
                        <span className="text-gray-700 dark:text-gray-300 font-medium cursor-help">{value}</span>
                    </span>
                )} 
            />
            <Bar 
                dataKey="met" 
                stackId="a" 
                fill="#10B981" 
                name="Met" 
                onClick={handleClick} 
                className="cursor-pointer hover:opacity-80 transition-opacity duration-300"
            />
            <Bar 
                dataKey="breached" 
                stackId="a" 
                fill="#EF4444" 
                name="Breached" 
                radius={[4, 4, 0, 0]}
                onClick={handleClick} 
                className="cursor-pointer hover:opacity-80 transition-opacity duration-300"
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <InsightPanel chartTitle={title} data={data} />
    </div>
  );
};

export default AgentSlaChart;
