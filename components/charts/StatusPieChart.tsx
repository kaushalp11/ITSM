
import React from 'react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { AggregatedData, ChartProps } from '../../types';
import InsightPanel from '../InsightPanel';
import CustomTooltip, { ChartInfoTooltip } from '../CustomTooltip';

const COLORS = ['#10B981', '#3B82F6', '#F59E0B', '#EF4444', '#6366F1'];

const StatusPieChart: React.FC<ChartProps> = ({ data, onDrillDown }) => {
  const title = "Open Ticket Status";

  if (!data || data.length === 0) return <div className="h-64 flex items-center justify-center text-gray-400">No Data</div>;

  const handleClick = (entry: any) => {
     if (onDrillDown && entry) {
        onDrillDown('state', entry.name);
     }
  };

  return (
    <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 flex flex-col h-full chart-card">
      <div className="flex items-center mb-2">
        <h3 className="text-lg font-bold text-gray-800 dark:text-white">{title}</h3>
        <ChartInfoTooltip content="Shows only tickets that are currently open (not Closed/Resolved/Cancelled). Helps identify bottlenecks in specific process stages like 'On Hold' or 'Vendor'." />
      </div>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Breakdown of the active backlog by current workflow state (e.g., New, In Progress).</p>
      
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={80}
              paddingAngle={5}
              dataKey="value"
              onClick={handleClick}
              className="cursor-pointer hover:opacity-80 transition-opacity duration-300 focus:outline-none"
              label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip 
                content={<CustomTooltip 
                    formatter={(value: number, name: string, entry: any) => {
                        const percent = entry.payload.percent || (entry.percent);
                        if (percent !== undefined) {
                            return [`${value} (${(percent * 100).toFixed(1)}%)`, name];
                        }
                        return [String(value), name];
                    }}
                />} 
            />
            <Legend 
              verticalAlign="bottom" 
              height={36} 
              formatter={(value) => (
                  <span className="text-gray-700 dark:text-gray-300 font-medium" title={`Filter by status: ${value}`}>
                    {value}
                  </span>
              )}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <InsightPanel chartTitle={title} data={data} />
    </div>
  );
};

export default StatusPieChart;
