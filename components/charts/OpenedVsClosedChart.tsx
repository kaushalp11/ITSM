
import React, { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LabelList } from 'recharts';
import { ChartProps } from '../../types';
import InsightPanel from '../InsightPanel';
import CustomTooltip, { ChartInfoTooltip } from '../CustomTooltip';

const OpenedVsClosedChart: React.FC<ChartProps> = ({ data, onDrillDown, title="Opened vs Closed Trends" }) => {
  const [hiddenSeries, setHiddenSeries] = useState<string[]>([]);

  if (!data || data.length === 0) return <div className="h-64 flex items-center justify-center text-gray-400">No Data</div>;

  const handleClick = (data: any) => {
      if (onDrillDown && data && data.date) {
          onDrillDown('trend_date', data.date);
      }
  };

  const handleLegendClick = (e: any) => {
      const { dataKey } = e;
      setHiddenSeries(prev => 
          prev.includes(dataKey) ? prev.filter(k => k !== dataKey) : [...prev, dataKey]
      );
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col h-full chart-card">
      <div className="flex items-center mb-2">
        <h3 className="text-lg font-bold text-gray-800">{title}</h3>
        <ChartInfoTooltip content="Comparison of intake (Opened) versus completion (Closed) volume over time. Gaps indicate backlog growth (Opened > Closed) or reduction." />
      </div>
      <p className="text-sm text-gray-500 mb-6">
        Monthly inflow of new tickets vs outflow of resolved tickets. Used to track net velocity and backlog accumulation.
      </p>
      
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="openedGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F59E0B" stopOpacity={1}/>
                <stop offset="100%" stopColor="#F59E0B" stopOpacity={0.6}/>
              </linearGradient>
              <linearGradient id="closedGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10B981" stopOpacity={1}/>
                <stop offset="100%" stopColor="#10B981" stopOpacity={0.6}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" className="recharts-cartesian-grid-horizontal" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#9CA3AF" />
            <YAxis tick={{ fontSize: 11 }} stroke="#9CA3AF" />
            <Tooltip content={<CustomTooltip />} cursor={{fill: '#F9FAFB'}} />
            <Legend 
              wrapperStyle={{ paddingTop: '10px', cursor: 'pointer' }} 
              onClick={handleLegendClick}
              formatter={(value, entry: any) => {
                const isHidden = hiddenSeries.includes(entry.dataKey);
                const tip = value === 'Opened' ? 'New tickets created in this period' : 'Tickets resolved/closed in this period';
                return (
                    <span 
                        className={`text-gray-700 dark:text-gray-300 font-medium transition-opacity ${isHidden ? 'opacity-40 line-through' : ''}`}
                        title={tip}
                    >
                        {value}
                    </span>
                );
              }}
            />
            <Bar 
                dataKey="opened" 
                fill="url(#openedGradient)" 
                name="Opened" 
                radius={[4, 4, 0, 0]} 
                onClick={handleClick} 
                className="cursor-pointer hover:opacity-80 transition-opacity duration-300"
                hide={hiddenSeries.includes('opened')}
            >
                <LabelList dataKey="opened" position="top" fontSize={10} fill="#666" />
            </Bar>
            <Bar 
                dataKey="closed" 
                fill="url(#closedGradient)" 
                name="Closed" 
                radius={[4, 4, 0, 0]} 
                onClick={handleClick} 
                className="cursor-pointer hover:opacity-80 transition-opacity duration-300"
                hide={hiddenSeries.includes('closed')}
            >
                <LabelList dataKey="closed" position="top" fontSize={10} fill="#666" />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <InsightPanel chartTitle={title} data={data} />
    </div>
  );
};

export default OpenedVsClosedChart;
