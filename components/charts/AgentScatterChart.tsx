
import React from 'react';
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList } from 'recharts';
import { ChartProps } from '../../types';
import InsightPanel from '../InsightPanel';
import CustomTooltip, { ChartInfoTooltip } from '../CustomTooltip';

const AgentScatterChart: React.FC<ChartProps> = ({ data, title = "Agent Efficiency vs Volume" }) => {

  if (!data || data.length === 0) return <div className="h-64 flex items-center justify-center text-gray-400">No Data</div>;

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col h-full">
      <div className="flex items-center mb-2">
        <h3 className="text-lg font-bold text-gray-800">{title}</h3>
        <ChartInfoTooltip content="Compares agent performance. X-Axis: Volume (Productivity). Y-Axis: Avg Time (Efficiency). Ideal spot is Bottom-Right (High Volume, Low Time)." />
      </div>
      <p className="text-sm text-gray-500 mb-6">Scatter plot analyzing productivity (Volume X) against efficiency (Avg Resolution Hours Y). Goal: Bottom-Right quadrant.</p>
      
      <div className="h-[400px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" dataKey="resolved" name="Tickets Solved" tick={{fontSize: 11}} label={{ value: 'Volume (Solved)', position: 'bottom', offset: 0, fontSize: 12 }} />
            <YAxis type="number" dataKey="avgTime" name="Avg Time (Hrs)" tick={{fontSize: 11}} label={{ value: 'Avg Time (Hrs)', angle: -90, position: 'insideLeft', fontSize: 12 }} />
            <Tooltip cursor={{ strokeDasharray: '3 3' }} content={<CustomTooltip formatter={(val, name) => [String(val), name === 'resolved' ? 'Solved' : 'Avg Time']} />} />
            <Scatter name="Agents" data={data} fill="#8884d8" cursor="pointer">
                {data.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={entry.avgTime > 40 ? '#EF4444' : entry.resolved > 20 ? '#10B981' : '#6366F1'} className="hover:opacity-80 transition-opacity duration-300" />
                ))}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      </div>
      <div className="flex gap-4 mt-4 justify-center text-xs text-gray-500">
          <div className="flex items-center gap-1" title="High productivity agents"><div className="w-2 h-2 rounded-full bg-emerald-500"></div>High Volume / Performers</div>
          <div className="flex items-center gap-1" title="Agents taking >40hrs on average"><div className="w-2 h-2 rounded-full bg-red-500"></div>Slow Resolution (>40hrs)</div>
      </div>

      <InsightPanel chartTitle={title} data={data} />
    </div>
  );
};

export default AgentScatterChart;
