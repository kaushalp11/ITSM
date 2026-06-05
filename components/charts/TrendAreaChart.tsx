
import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList } from 'recharts';
import { ChartProps } from '../../types';
import InsightPanel from '../InsightPanel';
import CustomTooltip, { ChartInfoTooltip } from '../CustomTooltip';

const TrendAreaChart: React.FC<ChartProps> = ({ data, title="Backlog Trend" }) => {

  if (!data || data.length === 0) return <div className="h-64 flex items-center justify-center text-gray-400">No Data</div>;

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col h-full">
      <div className="flex items-center mb-2">
        <h3 className="text-lg font-bold text-gray-800">{title}</h3>
        <ChartInfoTooltip content="Historical view of how many tickets were still 'Open' at the end of each month. An upward slope indicates the backlog is growing." />
      </div>
      <p className="text-sm text-gray-500 mb-6">Historical cumulative count of open tickets, showing backlog growth or reduction over time.</p>
      
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 20, right: 30, left: 0, bottom: 0 }}
          >
            <defs>
              <linearGradient id="colorBacklog" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366F1" stopOpacity={0.2}/>
                <stop offset="95%" stopColor="#6366F1" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#9CA3AF" />
            <YAxis tick={{ fontSize: 11 }} stroke="#9CA3AF" />
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
            <Tooltip content={<CustomTooltip />} />
            <Area 
              type="monotone" 
              dataKey="backlog" 
              stroke="#6366F1" 
              fillOpacity={1} 
              fill="url(#colorBacklog)" 
              strokeWidth={2} 
              name="Backlog"
              activeDot={{ r: 6, strokeWidth: 2, stroke: "#fff" }}
            >
              <LabelList dataKey="backlog" position="top" offset={10} fontSize={10} fill="#666" />
            </Area>
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <InsightPanel chartTitle={title} data={data} />
    </div>
  );
};

export default TrendAreaChart;
