
import React from 'react';
import { ComposedChart, Bar, Line, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine, LabelList } from 'recharts';
import { TrendData, ChartProps } from '../../types';
import CustomTooltip from '../CustomTooltip';

const CapacityRiskChart: React.FC<ChartProps> = ({ data, title="Capacity vs. Forecasted Demand" }) => {
  if (!data || data.length === 0) return <div className="h-64 flex items-center justify-center text-gray-400">No Data</div>;

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col h-full">
      <div className="flex justify-between items-start mb-4">
          <div>
            <h3 className="text-lg font-bold text-gray-800">{title}</h3>
            <p className="text-sm text-gray-500">Comparison of forecasted volume vs. estimated team capacity limits.</p>
          </div>
          <div className="flex gap-3 text-xs">
              <span className="flex items-center gap-1" title="Future volume predicted by AI"><span className="w-2 h-2 rounded-full bg-amber-500"></span> Forecast</span>
              <span className="flex items-center gap-1" title="Max estimated throughput based on team size"><span className="w-2 h-2 rounded-full bg-gray-800"></span> Capacity Limit</span>
          </div>
      </div>
      
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#9CA3AF" />
            <YAxis tick={{ fontSize: 11 }} stroke="#9CA3AF" />
            <Tooltip content={<CustomTooltip />} />
            <Legend 
                formatter={(value) => (
                    <span title={
                        value === 'Historical Volume' ? 'Actual past ticket volume' :
                        value === 'Forecasted Demand' ? 'Predicted future ticket volume' :
                        value === 'Capacity Limit' ? 'Maximum calculated handling capacity of current team' :
                        value === 'Risk Overflow' ? 'Volume exceeding capacity' : ''
                    }>
                        <span className="text-gray-700 dark:text-gray-300 font-medium cursor-help">{value}</span>
                    </span>
                )} 
            />
            
            {/* Historical Volume */}
            <Bar 
              dataKey="opened" 
              name="Historical Volume" 
              fill="#E5E7EB" 
              barSize={20} 
              radius={[4, 4, 0, 0]}
              className="hover:opacity-80 transition-opacity duration-300"
            >
                <LabelList dataKey="opened" position="top" fontSize={10} fill="#9CA3AF" />
            </Bar>
            
            {/* Forecasted Demand */}
            <Bar 
              dataKey="forecast" 
              name="Forecasted Demand" 
              fill="#F59E0B" 
              barSize={20} 
              radius={[4, 4, 0, 0]}
              className="hover:opacity-80 transition-opacity duration-300"
            >
                <LabelList dataKey="forecast" position="top" fontSize={10} fill="#D97706" />
            </Bar>
            
            {/* Capacity Line */}
            <Line 
                type="step" 
                dataKey="capacity" 
                name="Capacity Limit" 
                stroke="#1F2937" 
                strokeWidth={2} 
                strokeDasharray="4 4" 
                dot={false} 
                activeDot={{ r: 6, strokeWidth: 2, stroke: "#fff" }}
            />
            
            {/* Risk Highlight Area */}
            <Area 
                type="monotone" 
                dataKey="risk" 
                name="Risk Overflow" 
                fill="#EF4444" 
                fillOpacity={0.3} 
                stroke="none" 
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-4 flex items-center gap-2 text-xs text-gray-500 bg-gray-50 p-2 rounded">
          <span className="font-bold text-red-500">Red Zones</span> indicate months where demand is predicted to exceed historical team capacity.
      </div>
    </div>
  );
};

export default CapacityRiskChart;
