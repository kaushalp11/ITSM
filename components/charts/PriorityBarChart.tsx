
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList } from 'recharts';
import { AggregatedData, ChartProps } from '../../types';
import InsightPanel from '../InsightPanel';
import CustomTooltip, { ChartInfoTooltip } from '../CustomTooltip';

const COLORS = ['#EF4444', '#F97316', '#EAB308', '#3B82F6', '#6366F1'];

const PriorityBarChart: React.FC<ChartProps> = ({ data, onDrillDown }) => {
  const title = "Ticket Distribution by Priority";

  if (!data || data.length === 0) return <div className="h-64 flex items-center justify-center text-gray-400">No Data</div>;

  const handleClick = (entry: any) => {
    if (onDrillDown && entry) {
        onDrillDown('priority', entry.name);
    }
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col h-full">
      <div className="flex items-center mb-2">
        <h3 className="text-lg font-bold text-gray-800">{title}</h3>
        <ChartInfoTooltip content="Counts total tickets for each priority level (P1-Critical to P5-Planning). Ensures the team is focused on high-value issues." />
      </div>
      <p className="text-sm text-gray-500 mb-6">Total count of tickets categorized by urgency level, highlighting workload severity.</p>
      
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f0f0f0" />
            <XAxis type="number" hide />
            <YAxis type="category" dataKey="name" width={80} tick={{ fontSize: 11, fill: '#6B7280' }} />
            <Tooltip content={<CustomTooltip />} cursor={{fill: '#F9FAFB'}} />
            <Bar 
              dataKey="value" 
              radius={[0, 4, 4, 0]} 
              barSize={20} 
              onClick={handleClick} 
              className="cursor-pointer hover:opacity-80 transition-opacity duration-300"
            >
                 {data.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                 ))}
                 <LabelList dataKey="value" position="right" fontSize={10} fill="#666" />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <InsightPanel chartTitle={title} data={data} />
    </div>
  );
};

export default PriorityBarChart;
