
import React, { useState, useMemo } from 'react';
import { RawTicket } from '../types.ts';
import { parseDate, isClosed } from '../services/dataProcessor.ts';
import { ComposedChart, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Area } from 'recharts';
import { Users, TrendingUp, Zap, DollarSign, Calculator, ArrowRight, CheckCircle, AlertTriangle, Info, HelpCircle } from 'lucide-react';
import CustomTooltip from './CustomTooltip.tsx';

interface Props {
  tickets: RawTicket[];
}

const InfoTooltip: React.FC<{ text: string }> = ({ text }) => (
  <div className="group relative inline-flex items-center ml-1.5 align-middle">
    <HelpCircle className="w-3.5 h-3.5 text-gray-400 hover:text-indigo-500 cursor-help transition-colors" />
    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 bg-slate-800 text-white text-xs p-3 rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-[100] pointer-events-none text-center leading-relaxed border border-slate-700">
      {text}
      <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-4 border-transparent border-t-slate-800"></div>
    </div>
  </div>
);

const ScenarioPlayground: React.FC<Props> = ({ tickets }) => {
  // --- State for Simulation Levers ---
  const [volumeChange, setVolumeChange] = useState(0); // -50% to +50%
  const [staffChange, setStaffChange] = useState(0); // -10 to +20 agents
  const [efficiency, setEfficiency] = useState(100); // 80% to 120% productivity
  const [hourlyCost, setHourlyCost] = useState(35); // Estimated cost per agent hour

  // 1. Calculate Baselines from Real Data
  const baselineMetrics = useMemo(() => {
    const now = new Date();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(now.getDate() - 30);

    let recentOpened = 0;
    let recentClosed = 0;
    const activeAgents = new Set<string>();
    let currentBacklog = 0;

    tickets.forEach(t => {
        const dOpen = parseDate(t.opened_at);
        if (dOpen && dOpen >= thirtyDaysAgo) recentOpened++;

        if (isClosed(t)) {
            const dClose = parseDate(t.closed_at);
            if (dClose && dClose >= thirtyDaysAgo) {
                recentClosed++;
                if (t.assigned_to && t.assigned_to !== 'Unassigned' && t.assigned_to !== 'UNK') {
                    activeAgents.add(t.assigned_to);
                }
            }
        } else {
            currentBacklog++;
        }
    });

    const dailyInflow = recentOpened / 30;
    const dailyOutflow = recentClosed / 30;
    const agentCount = activeAgents.size || 1; 
    const productivityPerAgent = dailyOutflow / agentCount; // Tickets per agent per day

    return { 
        dailyInflow, 
        dailyOutflow, 
        agentCount, 
        productivityPerAgent, 
        currentBacklog 
    };
  }, [tickets]);

  // 2. Run Simulation
  const simulation = useMemo(() => {
    const { dailyInflow, productivityPerAgent, currentBacklog, agentCount } = baselineMetrics;
    const daysToProject = 100;
    
    // -- Scenario Inputs --
    const simInflow = dailyInflow * (1 + volumeChange / 100);
    
    // New Capacity = (Base Agents + Added Agents) * (Base Productivity * Efficiency Multiplier)
    const totalAgents = Math.max(0, agentCount + staffChange);
    const efficiencyMult = efficiency / 100;
    const simOutflow = totalAgents * (productivityPerAgent * efficiencyMult);
    
    // -- Financials --
    const monthlyCost = totalAgents * hourlyCost * 8 * 22; 
    const baseMonthlyCost = agentCount * hourlyCost * 8 * 22;
    const costImpact = monthlyCost - baseMonthlyCost;

    // -- Projection Loop --
    const data = [];
    let runningBacklog = currentBacklog;
    let daysToZero = -1;

    const startDate = new Date();

    for (let i = 0; i <= daysToProject; i++) {
        const date = new Date(startDate);
        date.setDate(startDate.getDate() + i);
        const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

        data.push({
            date: dateStr,
            Backlog: Math.max(0, Math.round(runningBacklog)),
            CapacityLine: Math.round(simOutflow * 30)
        });

        const netChange = simInflow - simOutflow;
        runningBacklog += netChange;

        if (runningBacklog <= 0 && daysToZero === -1) {
            daysToZero = i;
            runningBacklog = 0; 
        }
    }

    return {
        data,
        simInflow,
        simOutflow,
        netVelocity: simOutflow - simInflow,
        daysToZero,
        monthlyCost,
        costImpact,
        finalBacklog: runningBacklog
    };
  }, [baselineMetrics, volumeChange, staffChange, efficiency, hourlyCost]);

  const isSustainable = simulation.netVelocity >= 0;
  const isClearing = simulation.netVelocity > 0 && baselineMetrics.currentBacklog > 0;

  if (tickets.length === 0) return null;

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-md border border-gray-200 dark:border-slate-700 flex flex-col transition-all overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-6 border-b border-gray-100 dark:border-slate-700 bg-gradient-to-r from-indigo-50 to-white dark:from-slate-800 dark:to-slate-900 flex flex-col sm:flex-row justify-between items-start gap-4">
            <div>
                <h3 className="text-lg sm:text-xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
                    <Calculator className="w-5 h-5 sm:w-6 sm:h-6 text-indigo-600 dark:text-indigo-400" />
                    Strategic Operations Simulator
                    <InfoTooltip text="Interactive tool to project future backlog and costs based on changing conditions." />
                </h3>
                <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1 max-w-xl leading-relaxed">
                    Adjust simulation levers below. The chart projects your backlog trajectory over 100 days.
                </p>
            </div>
             <div className="flex items-center gap-4 text-xs font-mono bg-white dark:bg-slate-700 px-3 py-2 rounded-lg border border-gray-200 dark:border-slate-600 shadow-sm self-stretch sm:self-auto justify-around">
                <div className="text-center sm:text-left">
                    <span className="text-gray-400 text-[9px] uppercase font-bold tracking-wider block mb-0.5">Velocity</span>
                    <span className="font-bold text-gray-700 dark:text-gray-200">{(baselineMetrics.dailyOutflow - baselineMetrics.dailyInflow).toFixed(1)}/d</span>
                </div>
                <div className="w-px h-6 bg-gray-200 dark:bg-slate-600"></div>
                <div className="text-center sm:text-left">
                    <span className="text-gray-400 text-[9px] uppercase font-bold tracking-wider block mb-0.5">Backlog</span>
                    <span className="font-bold text-gray-700 dark:text-gray-200">{baselineMetrics.currentBacklog}</span>
                </div>
            </div>
        </div>

        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
            {/* LEFT: Controls */}
            <div className="lg:col-span-4 p-4 sm:p-6 bg-gray-50/50 dark:bg-slate-900/50 border-r border-gray-100 dark:border-slate-700 flex flex-col gap-6 overflow-y-auto max-h-[400px] lg:max-h-none">
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 p-3 rounded-xl">
                    <div className="flex items-center gap-2 text-blue-800 dark:text-blue-300 font-bold text-xs mb-1">
                        <Info className="w-3 h-3" />
                        Sample Scenario
                    </div>
                    <p className="text-[10px] sm:text-xs text-blue-700 dark:text-blue-200 leading-relaxed">
                        If volume spikes by 20%, adjust <strong>Staff</strong> or <strong>Efficiency</strong> to keep the line moving down.
                    </p>
                </div>

                {/* Demand Lever */}
                <div className="space-y-3">
                    <div className="flex justify-between items-center">
                        <label className="text-xs font-bold text-gray-700 dark:text-gray-200 flex items-center">
                            <TrendingUp className="w-3 h-3 text-amber-500 mr-1.5" />
                            Ticket Volume
                        </label>
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${volumeChange > 0 ? 'bg-amber-100 text-amber-700' : 'bg-gray-200 text-gray-700'}`}>
                            {volumeChange > 0 ? '+' : ''}{volumeChange}%
                        </span>
                    </div>
                    <input type="range" min="-50" max="50" step="5" value={volumeChange} onChange={(e) => setVolumeChange(Number(e.target.value))} className="w-full h-1.5 bg-gray-200 dark:bg-slate-600 rounded-lg appearance-none cursor-pointer accent-amber-500" />
                </div>

                {/* Staffing Lever */}
                <div className="space-y-3">
                    <div className="flex justify-between items-center">
                        <label className="text-xs font-bold text-gray-700 dark:text-gray-200 flex items-center">
                            <Users className="w-3 h-3 text-indigo-500 mr-1.5" />
                            Staffing
                        </label>
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${staffChange !== 0 ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-200 text-gray-700'}`}>
                            {staffChange > 0 ? '+' : ''}{staffChange} Agents
                        </span>
                    </div>
                    <input type="range" min="-10" max="20" step="1" value={staffChange} onChange={(e) => setStaffChange(Number(e.target.value))} className="w-full h-1.5 bg-gray-200 dark:bg-slate-600 rounded-lg appearance-none cursor-pointer accent-indigo-500" />
                </div>

                {/* Efficiency Lever */}
                <div className="space-y-3">
                    <div className="flex justify-between items-center">
                        <label className="text-xs font-bold text-gray-700 dark:text-gray-200 flex items-center">
                            <Zap className="w-3 h-3 text-emerald-500 mr-1.5" />
                            Efficiency
                        </label>
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${efficiency !== 100 ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-200 text-gray-700'}`}>
                            {efficiency}%
                        </span>
                    </div>
                    <input type="range" min="70" max="150" step="5" value={efficiency} onChange={(e) => setEfficiency(Number(e.target.value))} className="w-full h-1.5 bg-gray-200 dark:bg-slate-600 rounded-lg appearance-none cursor-pointer accent-emerald-500" />
                </div>

                {/* Cost Lever */}
                <div className="bg-white dark:bg-slate-800 p-3 rounded-lg border border-gray-100 dark:border-slate-700 shadow-sm">
                     <label className="text-[10px] font-bold text-gray-400 uppercase flex items-center gap-1 mb-2">
                        <DollarSign className="w-3 h-3" /> Avg Hourly Cost
                     </label>
                     <input type="number" value={hourlyCost} onChange={(e) => setHourlyCost(Number(e.target.value))} className="w-full bg-gray-50 dark:bg-slate-700 text-gray-900 dark:text-white border border-gray-100 dark:border-slate-600 rounded-md px-2 py-1.5 text-xs font-bold focus:ring-1 focus:ring-indigo-500 outline-none" />
                </div>
            </div>

            {/* RIGHT: Visuals & Outcomes */}
            <div className="lg:col-span-8 p-4 sm:p-8 flex flex-col gap-6 bg-white dark:bg-slate-900 overflow-y-auto">
                {/* KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className={`p-4 rounded-xl border ${isSustainable ? 'bg-emerald-50/50 border-emerald-100 dark:bg-emerald-900/10' : 'bg-red-50/50 border-red-100 dark:bg-red-900/10'}`}>
                        <p className="text-[9px] font-bold uppercase text-gray-400 mb-1">Net Velocity</p>
                        <div className="flex items-baseline gap-1">
                            <span className={`text-xl font-bold ${isSustainable ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}`}>
                                {simulation.netVelocity > 0 ? '+' : ''}{Math.round(simulation.netVelocity)}
                            </span>
                            <span className="text-[10px] text-gray-500">tix/day</span>
                        </div>
                    </div>
                    <div className="p-4 rounded-xl border bg-blue-50/50 border-blue-100 dark:bg-blue-900/10">
                        <p className="text-[9px] font-bold uppercase text-gray-400 mb-1">Days to Zero</p>
                        <div className="flex items-baseline gap-1">
                            {simulation.daysToZero !== -1 ? (
                                <><span className="text-xl font-bold text-blue-700 dark:text-blue-400">{simulation.daysToZero}</span><span className="text-[10px] text-gray-500">Days</span></>
                            ) : (
                                <span className="text-xl font-bold text-gray-400">Never</span>
                            )}
                        </div>
                    </div>
                    <div className="p-4 rounded-xl border bg-slate-50 border-gray-100 dark:bg-slate-800 dark:border-slate-700">
                         <p className="text-[9px] font-bold uppercase text-gray-400 mb-1">Monthly Cost</p>
                         <span className="text-xl font-bold text-gray-800 dark:text-gray-100">${(simulation.monthlyCost / 1000).toFixed(1)}k</span>
                    </div>
                </div>

                {/* Chart Area - Responsive Height */}
                <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-100 dark:border-slate-700 p-4 relative h-[300px] sm:h-[400px] shadow-sm">
                    <h4 className="text-xs sm:text-sm font-bold text-gray-700 dark:text-gray-200 mb-4">Backlog Projection (100 Days)</h4>
                    <ResponsiveContainer width="100%" height="100%">
                        <ComposedChart data={simulation.data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" className="dark:stroke-slate-700" />
                            <XAxis dataKey="date" tick={{ fontSize: 9 }} stroke="#9CA3AF" minTickGap={40} />
                            <YAxis tick={{ fontSize: 9 }} stroke="#9CA3AF" />
                            <Tooltip content={<CustomTooltip />} />
                            <defs>
                                <linearGradient id="colorBacklogSim" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor={isSustainable ? "#10B981" : "#EF4444"} stopOpacity={0.2}/>
                                    <stop offset="95%" stopColor={isSustainable ? "#10B981" : "#EF4444"} stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <Area type="monotone" dataKey="Backlog" stroke={isSustainable ? "#10B981" : "#EF4444"} strokeWidth={2} fill="url(#colorBacklogSim)" animationDuration={300} />
                            <ReferenceLine y={0} stroke="#000" strokeWidth={1} />
                        </ComposedChart>
                    </ResponsiveContainer>
                    
                    {/* Floating Outcome Analysis */}
                    {isClearing && (
                        <div className="absolute top-12 right-6 bg-white/90 dark:bg-slate-800/90 p-2 sm:p-3 rounded-lg border border-green-200 dark:border-green-800 shadow-lg max-w-[160px] animate-in slide-in-from-right-2">
                            <div className="flex items-start gap-2">
                                <CheckCircle className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                                <p className="text-[10px] text-green-800 dark:text-green-200 leading-tight"><strong>Backlog Cleared</strong> in {simulation.daysToZero} days.</p>
                            </div>
                        </div>
                    )}
                </div>

                {/* Insight Text */}
                <div className="p-4 bg-indigo-50/50 dark:bg-indigo-900/10 border border-indigo-100 dark:border-indigo-800 rounded-xl flex items-start gap-3">
                    <div className="bg-indigo-100 dark:bg-indigo-800 p-2 rounded-full shrink-0">
                        <ArrowRight className="w-3 h-3 text-indigo-600 dark:text-indigo-300" />
                    </div>
                    <p className="text-[10px] sm:text-xs text-indigo-700 dark:text-indigo-300 leading-relaxed">
                        {efficiency > 100 
                            ? `Gaining ${efficiency - 100}% efficiency replaces the need for ${(baselineMetrics.agentCount * ((efficiency-100)/100)).toFixed(1)} hires.` 
                            : "Adjust settings to find the most cost-effective path to clearing the backlog."}
                    </p>
                </div>
            </div>
        </div>
    </div>
  );
};

export default ScenarioPlayground;
