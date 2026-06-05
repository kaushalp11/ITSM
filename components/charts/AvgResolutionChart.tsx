
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList } from 'recharts';
import { ChartProps } from '../../types';
import InsightPanel from '../InsightPanel';
import CustomTooltip, { ChartInfoTooltip } from '../CustomTooltip';

const AvgResolutionChart: React.FC<ChartProps> = ({ data, onDrillDown, title="Avg Resolution Time", subTitle="" }) => {

  if (!data || data.length === 0) return <div className="h-64 flex items-center justify-center text-gray-400">No Data</div>;

  const handleClick = (entry: any) => {
     if(onDrillDown) onDrillDown('generic_name', entry.name);
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col h-full">
      <div className="flex items-center mb-2">
        <h3 className="text-lg font-bold text-gray-800">{title}</h3>
        <ChartInfoTooltip content="Calculates the average elapsed time (hours) between 'Opened' and 'Closed' timestamps. Lower is better (higher efficiency)." />
      </div>
      <p className="text-sm text-gray-500 mb-6">{subTitle || 'Efficiency comparison showing average hours to resolve tickets.'}</p>
      
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#9CA3AF" />
            <YAxis tick={{ fontSize: 11 }} stroke="#9CA3AF" />
            <Tooltip 
                content={<CustomTooltip 
                    formatter={(val: number) => [`${val} hrs`, 'Avg Time']} 
                />} 
                cursor={{fill: '#F9FAFB'}}
            />
            <Bar 
              dataKey="value" 
              radius={[4, 4, 0, 0]} 
              onClick={handleClick} 
              className="cursor-pointer hover:opacity-80 transition-opacity duration-300"
            >
               {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color || "#2DD4BF"} />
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

export default AvgResolutionChart;
