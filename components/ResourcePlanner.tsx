
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, LabelList } from 'recharts';
import { Users, CalendarCheck, AlertCircle } from 'lucide-react';
import CustomTooltip from './CustomTooltip';

interface Props {
  data: any[]; // Expecting { day, volume, recommendedAgents, avgResTime }
}

const ResourcePlanner: React.FC<Props> = ({ data }) => {
  if (!data || data.length === 0) return null;

  const busiestDay = data.reduce((prev, current) => (prev.volume > current.volume) ? prev : current);
  const avgResTime = data[0]?.avgResTime || "4";

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <div>
            <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <Users className="w-5 h-5 text-indigo-600" />
                Smart Shift Planner
            </h3>
            <p className="text-sm text-gray-500">Staffing based on Workload (Vol × Avg Res Time)</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="h-48 w-full">
             <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data}>
                    <XAxis dataKey="day" tick={{fontSize: 10}} axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} cursor={{fill: '#F9FAFB'}} />
                    <Bar dataKey="recommendedAgents" name="Recommended Agents" radius={[4,4,4,4]}>
                        {data.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.day === busiestDay.day ? '#EF4444' : '#6366F1'} />
                        ))}
                        <LabelList dataKey="recommendedAgents" position="top" fontSize={10} fill="#666" />
                    </Bar>
                </BarChart>
             </ResponsiveContainer>
             <p className="text-center text-xs text-gray-400 mt-1">Staff Count Required per Day</p>
          </div>

          <div className="space-y-3">
              <div className="bg-indigo-50 p-3 rounded-lg border border-indigo-100">
                  <h4 className="text-xs font-bold text-indigo-700 uppercase mb-1">Peak Demand</h4>
                  <p className="text-sm text-gray-700">
                      <strong>{busiestDay.day}</strong> is your busiest day with ~{busiestDay.volume} tickets. 
                  </p>
                  <p className="text-sm text-gray-700 mt-1">
                      Based on your <strong>{avgResTime}hr</strong> avg resolution time, you need <strong>{busiestDay.recommendedAgents} agents</strong> to maintain SLAs without burnout.
                  </p>
              </div>
              
              <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                  <h4 className="text-xs font-bold text-gray-500 uppercase mb-1">Logic Explanation</h4>
                  <ul className="text-xs text-gray-600 space-y-1 list-disc pl-4">
                      <li>Model: <strong>Workload Distribution</strong></li>
                      <li>Assumes <strong>75%</strong> agent utilization (6 productive hrs/shift).</li>
                      <li>Calculated using actual historical resolution times.</li>
                  </ul>
              </div>
          </div>
      </div>
    </div>
  );
};

export default ResourcePlanner;
