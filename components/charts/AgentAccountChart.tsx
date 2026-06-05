
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, LabelList } from 'recharts';
import { ChartProps, DrillDownHandler } from '../../types';
import InsightPanel from '../InsightPanel';
import CustomTooltip from '../CustomTooltip';

interface AgentAccountChartProps {
  data: any[]; // Expects data from processAgentAccountAllocation
  keys: string[]; // List of account names to stack
  onDrillDown?: DrillDownHandler;
  title?: string;
  subTitle?: string;
}

const COLORS = [
  '#6366F1', // Indigo
  '#EC4899', // Pink
  '#10B981', // Emerald
  '#F59E0B', // Amber
  '#8B5CF6', // Violet
  '#3B82F6', // Blue
  '#F97316', // Orange
  '#14B8A6', // Teal
  '#94A3B8'  // Gray (Others)
];

const AgentAccountChart: React.FC<AgentAccountChartProps> = ({ data, keys, onDrillDown, title = "Agent Volume by Account", subTitle }) => {

  if (!data || data.length === 0) return <div className="h-64 flex items-center justify-center text-gray-400">No Data</div>;

  const handleClick = (data: any, index: number, e: React.MouseEvent) => {
      // Recharts stacked bar click logic can be tricky to get the specific stack
      // But we can at least drill down to the agent
      if (onDrillDown && data && data.name) {
         // If we could determine the 'key' (Account) clicked, we would pass that.
         // For now, drilling down to the agent is safer.
         onDrillDown('generic_name', data.name);
      }
  };

  return (
    <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 flex flex-col h-full chart-card">
      <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-2">{title}</h3>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">{subTitle || 'Top agents broken down by account load'}</p>
      
      <div className="h-[500px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 5, right: 30, left: 100, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f0f0f0" className="dark:stroke-slate-700" />
            <XAxis type="number" hide />
            <YAxis 
              type="category" 
              dataKey="name" 
              width={120} 
              tick={{ fontSize: 10, fill: '#6B7280' }} 
              interval={0}
            />
            <Tooltip 
                content={<CustomTooltip />} 
                cursor={{fill: '#F9FAFB', opacity: 0.1}} 
            />
            <Legend 
                wrapperStyle={{ paddingTop: '10px' }} 
                formatter={(value) => <span className="text-gray-700 dark:text-gray-300 font-medium text-xs">{value}</span>}
            />
            
            {keys.map((key, index) => (
                <Bar 
                    key={key} 
                    dataKey={key} 
                    stackId="a" 
                    fill={key === 'Others' ? '#94A3B8' : COLORS[index % COLORS.length]} 
                    radius={[0, 0, 0, 0]} // Square corners for stacks
                    onClick={handleClick}
                    className="cursor-pointer hover:opacity-80 transition-opacity duration-300"
                />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>

      <InsightPanel chartTitle={title} data={data} />
    </div>
  );
};

export default AgentAccountChart;
