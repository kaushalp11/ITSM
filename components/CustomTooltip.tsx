
import React from 'react';
import { HelpCircle } from 'lucide-react';

interface TooltipProps {
  active?: boolean;
  payload?: any[];
  label?: string;
  formatter?: (value: number, name: string, entry: any) => [string, string];
}

const CustomTooltip: React.FC<TooltipProps> = ({ active, payload, label, formatter }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white/95 dark:bg-slate-800/95 backdrop-blur-md p-3.5 border border-gray-100 dark:border-slate-700 shadow-xl rounded-xl text-sm z-50 min-w-[160px] animate-in fade-in zoom-in-95 duration-200">
        {label && (
          <p className="font-semibold text-gray-900 dark:text-gray-100 mb-2.5 pb-2 border-b border-gray-100 dark:border-slate-700 text-xs uppercase tracking-wider">
            {label}
          </p>
        )}
        <div className="space-y-2">
          {payload.map((entry: any, index: number) => {
            const rawVal = entry.value;
            const rawName = entry.name;
            const color = entry.fill || entry.color || entry.stroke;
            
            const [formattedVal, formattedName] = formatter 
                ? formatter(rawVal, rawName, entry) 
                : [
                    typeof rawVal === 'number' 
                        ? (rawVal % 1 !== 0 ? rawVal.toFixed(1) : rawVal.toLocaleString()) 
                        : rawVal, 
                    rawName
                  ];

            return (
              <div key={index} className="flex justify-between items-center gap-4 group">
                <span className="flex items-center gap-2 text-gray-600 dark:text-gray-400 text-xs font-medium">
                  <span 
                    className="w-2.5 h-2.5 rounded-full shadow-sm ring-1 ring-white dark:ring-slate-700" 
                    style={{ backgroundColor: color }}
                  ></span>
                  {formattedName}
                </span>
                <span className="font-bold font-mono text-gray-900 dark:text-gray-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                  {formattedVal}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }
  return null;
};

// Reusable tooltip component for Chart Headers and Metric Cards
export const ChartInfoTooltip: React.FC<{ content: string }> = ({ content }) => {
  return (
    <div className="group relative inline-flex items-center align-middle z-10 ml-2">
      <HelpCircle className="w-4 h-4 text-gray-400 hover:text-indigo-500 cursor-help transition-colors" />
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 bg-slate-800 text-white text-xs p-3 rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 pointer-events-none text-left leading-relaxed border border-slate-700 z-[100]">
        {content}
        <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-4 border-transparent border-t-slate-800"></div>
      </div>
    </div>
  );
};

export default CustomTooltip;
