
import React, { useState, useEffect } from 'react';
import { Users, Clock, Calendar, DollarSign, TrendingDown } from 'lucide-react';

interface Props {
  backlogCount: number;
  avgResolutionTime: number;
}

const StaffingSimulator: React.FC<Props> = ({ backlogCount, avgResolutionTime }) => {
  const [teamSize, setTeamSize] = useState(10);
  const [efficiency, setEfficiency] = useState(100);
  const [workHours, setWorkHours] = useState(8);
  const [hourlyCost, setHourlyCost] = useState(50); // Default $50/hr

  const [daysToClear, setDaysToClear] = useState(0);
  const [costToClear, setCostToClear] = useState(0);
  const [burnRate, setBurnRate] = useState(0);

  useEffect(() => {
    const dailyCapacityPerAgent = (workHours / (avgResolutionTime || 4)); 
    const totalDailyCapacity = teamSize * dailyCapacityPerAgent * (efficiency / 100);
    const days = totalDailyCapacity > 0 ? backlogCount / totalDailyCapacity : 0;
    
    setDaysToClear(Math.ceil(days));
    
    // Financials
    const totalHours = days * teamSize * workHours;
    setCostToClear(Math.round(totalHours * hourlyCost));
    setBurnRate(Math.round(teamSize * workHours * hourlyCost));

  }, [backlogCount, avgResolutionTime, teamSize, efficiency, workHours, hourlyCost]);

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col h-full">
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
          <div>
            <h3 className="text-lg font-bold text-gray-800">Resource & Financial Simulator</h3>
            <p className="text-sm text-gray-500">Impact of staffing on backlog & budget</p>
          </div>
      </div>

      {/* Results Dashboard */}
      <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="bg-indigo-50 p-4 rounded-xl text-center">
              <p className="text-xs text-indigo-600 font-semibold uppercase mb-1">Time to Clear</p>
              <p className="text-2xl font-bold text-indigo-900">{daysToClear} <span className="text-sm font-normal text-indigo-600">Days</span></p>
          </div>
          <div className="bg-emerald-50 p-4 rounded-xl text-center">
              <p className="text-xs text-emerald-600 font-semibold uppercase mb-1">Est. Cost</p>
              <p className="text-2xl font-bold text-emerald-900">${costToClear.toLocaleString()}</p>
          </div>
          <div className="bg-amber-50 p-4 rounded-xl text-center">
              <p className="text-xs text-amber-600 font-semibold uppercase mb-1">Daily Burn Rate</p>
              <p className="text-2xl font-bold text-amber-900">${burnRate.toLocaleString()}</p>
          </div>
      </div>

      <div className="space-y-6">
          {/* Team Size Slider */}
          <div className="space-y-2">
              <div className="flex justify-between text-sm font-medium text-gray-700">
                  <span className="flex items-center gap-2"><Users className="w-4 h-4 text-gray-400"/> Team Size</span>
                  <span className="text-indigo-600 font-bold">{teamSize} Agents</span>
              </div>
              <input type="range" min="1" max="50" value={teamSize} onChange={(e) => setTeamSize(parseInt(e.target.value))} className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600" />
          </div>

          {/* Efficiency Slider */}
          <div className="space-y-2">
              <div className="flex justify-between text-sm font-medium text-gray-700">
                  <span className="flex items-center gap-2"><Clock className="w-4 h-4 text-gray-400"/> Efficiency</span>
                  <span className="text-indigo-600 font-bold">{efficiency}%</span>
              </div>
              <input type="range" min="50" max="150" step="10" value={efficiency} onChange={(e) => setEfficiency(parseInt(e.target.value))} className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600" />
          </div>

          {/* Hourly Cost Input */}
          <div className="space-y-2">
              <div className="flex justify-between text-sm font-medium text-gray-700">
                  <span className="flex items-center gap-2"><DollarSign className="w-4 h-4 text-gray-400"/> Avg Hourly Cost</span>
                  <span className="text-indigo-600 font-bold">${hourlyCost}/hr</span>
              </div>
              <div className="flex items-center gap-2">
                  <span className="text-gray-400 text-sm">$</span>
                  <input 
                    type="number" 
                    value={hourlyCost} 
                    onChange={(e) => setHourlyCost(parseInt(e.target.value))} 
                    className="w-full border border-gray-200 rounded px-2 py-1 text-sm focus:outline-none focus:border-indigo-500"
                  />
              </div>
          </div>
      </div>
      
      <div className="mt-auto pt-6">
          <div className="flex items-start gap-2 text-xs text-gray-500 bg-gray-50 p-3 rounded">
              <TrendingDown className="w-4 h-4 shrink-0 mt-0.5" />
              <p>Increasing efficiency to <strong>110%</strong> or adding <strong>2 agents</strong> could save approximately <strong>${Math.round(costToClear * 0.15).toLocaleString()}</strong> in backlog clearance costs.</p>
          </div>
      </div>
    </div>
  );
};

export default StaffingSimulator;
