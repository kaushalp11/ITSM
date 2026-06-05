
import React, { useState } from 'react';
import { HeatmapData, ChartProps } from '../../types';
import InsightPanel from '../InsightPanel';
import { ChartInfoTooltip } from '../CustomTooltip';

const TicketHeatmap: React.FC<ChartProps> = ({ data }) => {
  const title = "Ticket Creation Heatmap (IST)";
  const [hoveredCell, setHoveredCell] = useState<{
    x: number;
    y: number;
    day: string;
    hour: number;
    value: number;
  } | null>(null);

  if (!data || data.length === 0) return <div className="h-64 flex items-center justify-center text-gray-400">No Data</div>;

  const hours = Array.from({ length: 24 }, (_, i) => i);
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  
  // Cast data safely
  const heatmapData = data as HeatmapData[];
  const maxValue = Math.max(...heatmapData.map(d => d.value));

  const getColor = (value: number) => {
      if (value === 0) return 'rgba(243, 244, 246, 1)'; // gray-100
      const intensity = value / (maxValue || 1);
      if (intensity < 0.2) return 'rgba(224, 231, 255, 1)'; // indigo-100
      if (intensity < 0.4) return 'rgba(199, 210, 254, 1)'; // indigo-200
      if (intensity < 0.6) return 'rgba(129, 140, 248, 1)'; // indigo-400
      if (intensity < 0.8) return 'rgba(99, 102, 241, 1)';  // indigo-500
      return 'rgba(67, 56, 202, 1)'; // indigo-700
  };

  const getValue = (day: string, hour: number) => {
      return heatmapData.find(d => d.day === day && d.hour === hour)?.value || 0;
  };

  return (
    <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 flex flex-col h-full chart-card relative">
      <div className="flex items-center mb-2">
        <h3 className="text-lg font-bold text-gray-800 dark:text-white">{title}</h3>
        <ChartInfoTooltip content="Intensity map of ticket volume by Day of Week and Hour of Day (Indian Standard Time). Darker blue indicates higher volume. Use to plan staffing shifts matching the peak arrival times." />
      </div>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Visualizes peak ticket arrival times. Data is normalized to Indian Standard Time (IST).</p>
      
      <div 
        className="overflow-x-auto pb-2" 
        onMouseLeave={() => setHoveredCell(null)} // Clear tooltip when leaving the chart area
      >
          <div className="min-w-[600px]">
              {/* Hour Header */}
              <div className="flex mb-1">
                  <div className="w-12 shrink-0"></div>
                  {hours.map(h => (
                      <div key={h} className="flex-1 text-[10px] text-center text-gray-400 dark:text-gray-500">
                          {h}
                      </div>
                  ))}
              </div>
              
              {/* Rows */}
              {days.map(day => (
                  <div key={day} className="flex items-center mb-1 h-8">
                      <div className="w-12 shrink-0 text-xs font-medium text-gray-500 dark:text-gray-400">{day}</div>
                      {hours.map(hour => {
                          const val = getValue(day, hour);
                          return (
                            <div 
                                key={`${day}-${hour}`} 
                                className="flex-1 h-full mx-[1px] rounded-sm relative hover:scale-125 hover:shadow-lg hover:z-10 flex items-center justify-center transition-all duration-200 ease-out cursor-pointer origin-center"
                                style={{ backgroundColor: getColor(val) }}
                                onMouseEnter={(e) => {
                                    const rect = e.currentTarget.getBoundingClientRect();
                                    setHoveredCell({
                                        x: rect.left + rect.width / 2,
                                        y: rect.top,
                                        day,
                                        hour,
                                        value: val
                                    });
                                }}
                            >
                                {val > 0 && (
                                    <span className={`text-[8px] font-medium ${val > (maxValue * 0.6) ? 'text-white' : 'text-slate-700 dark:text-slate-800'}`}>
                                        {val}
                                    </span>
                                )}
                            </div>
                          );
                      })}
                  </div>
              ))}
          </div>
      </div>

      {/* Shared Floating Tooltip */}
      {hoveredCell && (
        <div 
            className="fixed z-[100] pointer-events-none transition-opacity duration-150 animate-in fade-in zoom-in-95"
            style={{ 
                top: hoveredCell.y - 12, 
                left: hoveredCell.x, 
                transform: 'translateX(-50%) translateY(-100%)' 
            }}
        >
            <div className="bg-slate-800 text-white text-xs rounded-lg py-2 px-3 shadow-xl border border-slate-700 flex flex-col items-center whitespace-nowrap">
                <div className="font-semibold mb-1 border-b border-slate-600 pb-1 w-full text-center">
                    {hoveredCell.day} @ {hoveredCell.hour}:00 (IST)
                </div>
                <div className="text-indigo-300 font-mono font-bold text-sm">
                    {hoveredCell.value} tickets
                </div>
                <div className="absolute top-full left-1/2 -translate-x-1/2 border-8 border-transparent border-t-slate-800"></div>
            </div>
        </div>
      )}

      <InsightPanel chartTitle={title} data={data} />
    </div>
  );
};

export default TicketHeatmap;
