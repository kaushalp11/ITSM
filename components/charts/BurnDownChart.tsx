
import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, LabelList } from 'recharts';
import { ChartProps } from '../../types';
import InsightPanel from '../InsightPanel';
import CustomTooltip, { ChartInfoTooltip } from '../CustomTooltip';

const BurnDownChart: React.FC<ChartProps> = ({ data, title = "Backlog Burn-Down Forecast" }) => {

  if (!data || data.length === 0) return <div className="h-64 flex items-center justify-center text-gray-400">No Data</div>;

  // Determine slope for color
  const start = data[0].backlog;
  const end = data[data.length - 1].backlog;
  const isImproving = end < start;

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col h-full">
      <div className="flex justify-between items-start mb-2">
         <div className="flex flex-col">
            <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-gray-800">{title}</h3>
                <ChartInfoTooltip content="Projects daily backlog counts for the next 21 days using the current 'Net Velocity' (Avg Closed/Day - Avg Opened/Day). Downward slope is good." />
            </div>
            <p className="text-sm text-gray-500 mb-6">Projected backlog count for next 21 days assuming current closure rates.</p>
         </div>
         <div className={`px-3 py-1 rounded text-xs font-bold ${isImproving ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
             {isImproving ? 'ON TRACK TO CLEAR' : 'BACKLOG GROWING'}
         </div>
      </div>
      
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="colorBacklogBurn" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={isImproving ? "#10B981" : "#EF4444"} stopOpacity={0.2}/>
                <stop offset="95%" stopColor={isImproving ? "#10B981" : "#EF4444"} stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#9CA3AF" />
            <YAxis tick={{ fontSize: 11 }} stroke="#9CA3AF" />
            <Tooltip content={<CustomTooltip />} />
            <Area 
                type="monotone" 
                dataKey="backlog" 
                stroke={isImproving ? "#10B981" : "#EF4444"} 
                fillOpacity={1} 
                fill="url(#colorBacklogBurn)" 
                strokeWidth={3}
                name="Projected Backlog"
                activeDot={{ r: 6, strokeWidth: 2, stroke: "#fff" }}
            >
                <LabelList dataKey="backlog" position="top" fontSize={10} fill="#666" />
            </Area>
            <ReferenceLine y={0} stroke="#000" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <InsightPanel chartTitle={title} data={data} />
    </div>
  );
};

export default BurnDownChart;
