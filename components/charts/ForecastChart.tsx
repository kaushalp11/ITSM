
import React from 'react';
import { ComposedChart, Line, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LabelList } from 'recharts';
import { ChartProps } from '../../types';
import CustomTooltip, { ChartInfoTooltip } from '../CustomTooltip';

const ForecastChart: React.FC<ChartProps> = ({ data, title="Volume Forecast" }) => {
  if (!data || data.length === 0) return <div className="h-64 flex items-center justify-center text-gray-400">No Data</div>;

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col h-full">
      <div className="flex items-center mb-2">
        <h3 className="text-lg font-bold text-gray-800">{title}</h3>
        <ChartInfoTooltip content="Predicts future ticket volume for the next 3 months using linear regression on historical data trends." />
      </div>
      <p className="text-sm text-gray-500 mb-6">Projected ticket volume based on historical trends (Next 3 Months).</p>
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#9CA3AF" />
            <YAxis tick={{ fontSize: 11 }} stroke="#9CA3AF" />
            <Tooltip content={<CustomTooltip />} />
            <Legend 
                formatter={(value) => (
                    <span title={value === 'Actual Volume' ? 'Recorded historical ticket volume' : 'Projected future ticket volume based on regression'}>
                        <span className="text-gray-700 dark:text-gray-300 font-medium cursor-help">{value}</span>
                    </span>
                )} 
            />
            <Area 
              type="monotone" 
              dataKey="opened" 
              name="Actual Volume" 
              fill="#F59E0B" 
              fillOpacity={0.2} 
              stroke="#F59E0B"
              activeDot={{ r: 6, strokeWidth: 2, stroke: "#fff" }}
            >
                <LabelList dataKey="opened" position="top" fontSize={10} fill="#F59E0B" />
            </Area>
            <Line 
              type="monotone" 
              dataKey="forecast" 
              name="Forecast" 
              stroke="#F59E0B" 
              strokeWidth={3} 
              strokeDasharray="5 5" 
              dot={{ r: 4, fill: '#F59E0B' }} 
              connectNulls={true}
              activeDot={{ r: 6, strokeWidth: 2, stroke: "#fff" }}
            >
                <LabelList dataKey="forecast" position="top" fontSize={10} fill="#F59E0B" />
            </Line>
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-4 bg-amber-50 p-3 rounded text-xs text-amber-800 border border-amber-200">
          Note: Forecast uses linear regression based on available historical data. Seasonality is not yet factored.
      </div>
    </div>
  );
};

export default ForecastChart;
