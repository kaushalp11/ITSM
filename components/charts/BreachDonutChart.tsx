
import React from 'react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { AggregatedData, ChartProps } from '../../types';
import InsightPanel from '../InsightPanel';
import CustomTooltip from '../CustomTooltip';

const BreachDonutChart: React.FC<ChartProps> = ({ data, onDrillDown, title="SLA Breach Compliance" }) => {

  if (!data || data.length === 0) return <div className="h-64 flex items-center justify-center text-gray-400">No Data</div>;

  const total = data.reduce((acc, curr) => acc + curr.value, 0);
  const breached = data.find(d => d.name === 'SLA Breached')?.value || 0;
  const rate = total > 0 ? ((breached / total) * 100).toFixed(1) : 0;

  const handleClick = (entry: any) => {
      if(onDrillDown) onDrillDown('breach_status', entry.name);
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col h-full">
      <div className="flex justify-between items-start mb-2">
        <div>
          <h3 className="text-lg font-bold text-gray-800">{title}</h3>
          <p className="text-sm text-gray-500">Target met vs missed</p>
        </div>
        <div className="text-right">
            <span className={`text-2xl font-bold ${Number(rate) > 10 ? 'text-red-500' : 'text-green-500'}`}>{rate}%</span>
            <p className="text-xs text-gray-400 uppercase">Breach Rate</p>
        </div>
      </div>
      
      <div className="h-64 w-full relative">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={80}
              paddingAngle={2}
              dataKey="value"
              onClick={handleClick}
              className="cursor-pointer hover:opacity-80 transition-opacity duration-300 focus:outline-none"
              label={({ name, value }) => `${value}`}
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color || '#8884d8'} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
            <Legend 
              verticalAlign="bottom" 
              height={36} 
              formatter={(value) => <span className="text-gray-700 dark:text-gray-300 font-medium">{value}</span>}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none pt-4">
           <div className="text-center">
             <span className="block text-gray-400 text-xs">Total</span>
             <span className="block text-xl font-bold text-gray-700">{total}</span>
           </div>
        </div>
      </div>

      <InsightPanel chartTitle={title} data={data} />
    </div>
  );
};

export default BreachDonutChart;
