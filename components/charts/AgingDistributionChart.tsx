
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList } from 'recharts';
import { AggregatedData, ChartProps } from '../../types';
import InsightPanel from '../InsightPanel';
import CustomTooltip, { ChartInfoTooltip } from '../CustomTooltip';

const AgingDistributionChart: React.FC<ChartProps> = ({ data, onDrillDown, title = "Open Ticket Aging" }) => {

  if (!data || data.length === 0) return <div className="h-64 flex items-center justify-center text-gray-400">No Data</div>;

  const handleClick = (entry: any) => {
      if(onDrillDown) onDrillDown('aging_bucket', entry.name);
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col h-full">
      <div className="flex items-center mb-2">
        <h3 className="text-lg font-bold text-gray-800">{title}</h3>
        <ChartInfoTooltip content="Categorizes currently open tickets by how long they have been active. '30+ Days' represents sticky backlog that may require intervention." />
      </div>
      <p className="text-sm text-gray-500 mb-6">Count of open tickets grouped by age, highlighting sticky backlog issues.</p>
      
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#9CA3AF" />
            <YAxis tick={{ fontSize: 11 }} stroke="#9CA3AF" />
            <Tooltip content={<CustomTooltip />} cursor={{fill: '#F9FAFB'}} />
            <Bar 
              dataKey="value" 
              radius={[4, 4, 0, 0]} 
              onClick={handleClick} 
              className="cursor-pointer hover:opacity-80 transition-opacity duration-300"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.name === '30+ Days' ? '#EF4444' : '#3B82F6'} />
              ))}
              <LabelList dataKey="value" position="top" fontSize={10} fill="#666" />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <InsightPanel chartTitle={title} data={data} />
    </div>
  );
};

export default AgingDistributionChart;
