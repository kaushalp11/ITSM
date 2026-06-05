
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LabelList } from 'recharts';
import { ChartProps } from '../../types';
import InsightPanel from '../InsightPanel';
import CustomTooltip from '../CustomTooltip';

const COLORS = ['#F472B6', '#22D3EE', '#34D399', '#F87171', '#FBBF24', '#A78BFA'];

// Helper to abbreviate region names
const getShortRegionName = (name: string) => {
    if (!name) return '';
    const lower = name.toLowerCase();
    
    if (lower.includes('united kingdom') || lower === 'uk') return 'UK';
    if (lower.includes('united states') || lower === 'usa' || lower === 'us') return 'USA';
    if (lower.includes('north america')) return 'NA';
    if (lower.includes('south america')) return 'SA';
    if (lower.includes('australia') && lower.includes('zealand')) return 'ANZ';
    if (lower.includes('asia') || lower.includes('pacific')) return 'APAC';
    if (lower.includes('europe') || lower.includes('emea')) return 'EMEA';
    if (lower.includes('middle east')) return 'ME';
    if (lower.includes('global')) return 'GLB';
    
    // Fallback: If name is very long (2+ words), take initials to save space
    if (name.length > 15 && name.includes(' ')) {
        return name.split(' ').map(w => w[0]).join('').toUpperCase();
    }
    return name;
};

const AccountsPerRegionChart: React.FC<ChartProps> = ({ data, onDrillDown, title = "Accounts per Region" }) => {

  if (!data || data.length === 0) return <div className="h-64 flex items-center justify-center text-gray-400">No Data</div>;

  const handleClick = (entry: any) => {
    if (onDrillDown && entry) {
        onDrillDown('generic_name', entry.name); // Using generic_name as it maps to region/account/group in App.tsx
    }
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col h-full">
      <h3 className="text-lg font-bold text-gray-800 mb-2">{title}</h3>
      <p className="text-sm text-gray-500 mb-6">Unique customer accounts distribution</p>
      
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
            <XAxis 
                dataKey="name" 
                tick={{ fontSize: 11 }} 
                stroke="#9CA3AF" 
                interval={0} // Force display of all ticks
                tickFormatter={getShortRegionName}
            />
            <YAxis tick={{ fontSize: 11 }} stroke="#9CA3AF" />
            <Tooltip content={<CustomTooltip />} cursor={{fill: '#F9FAFB'}} />
            <Bar 
              dataKey="value" 
              radius={[4, 4, 0, 0]}
              className="cursor-pointer hover:opacity-80 transition-opacity duration-300"
              onClick={handleClick}
            >
              {data.map((entry: any, index: number) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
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

export default AccountsPerRegionChart;