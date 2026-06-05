
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList } from 'recharts';
import { ChartProps } from '../../types';
import InsightPanel from '../InsightPanel';
import CustomTooltip from '../CustomTooltip';

const RiskProfileChart: React.FC<ChartProps> = ({ data, onDrillDown }) => {
  const title = "SLA Risk Profile";

  if (!data || data.length === 0) return <div className="h-64 flex items-center justify-center text-gray-400">No Data</div>;

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col h-full">
      <h3 className="text-lg font-bold text-gray-800 mb-2">{title}</h3>
      <p className="text-sm text-gray-500 mb-6">Tickets by Elapsed Percentage</p>
      
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 20, right: 5, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6B7280' }} />
            <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} />
            <Tooltip content={<CustomTooltip />} cursor={{fill: '#F9FAFB'}} />
            <Bar 
              dataKey="value" 
              radius={[4, 4, 0, 0]} 
              barSize={40} 
              className="cursor-pointer hover:opacity-80 transition-opacity duration-300"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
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

export default RiskProfileChart;
