
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList } from 'recharts';
import { AggregatedData, DrillDownHandler } from '../../types';
import InsightPanel from '../InsightPanel';
import CustomTooltip, { ChartInfoTooltip } from '../CustomTooltip';

interface Props {
  data: AggregatedData[];
  onDrillDown?: DrillDownHandler;
}

const COLORS = ['#4F46E5', '#6366F1', '#818CF8', '#A5B4FC', '#C7D2FE', '#E0E7FF'];

const AccountVolumeChart: React.FC<Props> = ({ data, onDrillDown }) => {
  const title = "Ticket Volume by Account (Top 15)";

  if (!data || data.length === 0) return <div className="h-64 flex items-center justify-center text-gray-400">No Data</div>;

  const handleClick = (entry: any) => {
    if (onDrillDown && entry) {
        onDrillDown('generic_name', entry.name);
    }
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col h-full">
      <div className="flex items-center mb-2">
        <h3 className="text-lg font-bold text-gray-800">{title}</h3>
        <ChartInfoTooltip content="Ranking of accounts by total ticket volume (Open + Closed). Use this to identify key customers or accounts generating excessive noise." />
      </div>
      <p className="text-sm text-gray-500 mb-6">Ranking of accounts generating the most tickets, identifying key volume drivers.</p>
      
      <div className="h-[500px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 5, right: 30, left: 100, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f0f0f0" />
            <XAxis type="number" hide />
            <YAxis 
              type="category" 
              dataKey="name" 
              width={120} 
              tick={{ fontSize: 10, fill: '#4B5563' }} 
              interval={0}
            />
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

export default AccountVolumeChart;
