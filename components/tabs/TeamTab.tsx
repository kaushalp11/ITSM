
import React, { useMemo } from 'react';
import { RawTicket, FilterOptions, DrillDownHandler, EntityType } from '../../types';
import AgentPerformanceTable from '../AgentPerformanceTable';
import ChartWrapper from '../ChartWrapper';
import AgentScatterChart from '../charts/AgentScatterChart';
import AgentSlaChart from '../charts/AgentSlaChart';
import AgentWorkloadChart from '../charts/AgentWorkloadChart';
import ExecutiveSummary from '../ExecutiveSummary';
import {
    processAgentDetailedPerformanceV2,
    processAgentSlaStats,
    processAgentActiveLoad,
    processActiveAgentCount,
} from '../../services/dataProcessor';
import MetricCard from '../MetricCard';
import { Users, Award, AlertCircle, BarChart2 } from 'lucide-react';

interface TeamTabProps {
    // Filtered Incident-table rows - drives resolved/active/avgTime and active-workload chart.
    tickets: RawTicket[];
    // Filtered Task SLA-table rows - drives the SLA compliance column and chart.
    slaRows: RawTicket[];
    filterOptions: FilterOptions;
    onDrillDown: DrillDownHandler;
    onSelectEntity?: (name: string, type: EntityType) => void;
}

// Wraps the dual-source agent processor so ChartWrapper's (primary, secondary?) signature
// can call it via its secondaryTickets prop.
const processAgentScatterDual = (incidents: RawTicket[], slaRows?: RawTicket[]) =>
    processAgentDetailedPerformanceV2(incidents, slaRows || []);

const TeamTab: React.FC<TeamTabProps> = React.memo(({ tickets, slaRows, filterOptions, onDrillDown, onSelectEntity }) => {
    const agentMetrics = useMemo(
        () => processAgentDetailedPerformanceV2(tickets, slaRows),
        [tickets, slaRows]
    );

    // Distinct agents currently working on at least one active (open) ticket.
    const activeAgentCount = useMemo(() => processActiveAgentCount(tickets), [tickets]);

    const summaryMetrics = useMemo(() => {
        const topPerformer = agentMetrics[0];
        // For "Agents <80% SLA" only count agents that actually have SLA data attached.
        // Agents without any Resolution SLA rows default to 100 in the processor, but the
        // "low SLA" card should reflect real low compliance, not the default fallback.
        const lowSlaAgents = agentMetrics.filter(a => a.slaCompliance < 80).length;
        // Team-wide average compliance ignores agents with no SLA records to avoid
        // skewing toward the default 100% fallback.
        const agentsWithSla = agentMetrics.filter(a => a.slaCompliance !== 100 || a.resolved > 0);
        const avgSlaCompliance = agentsWithSla.length
            ? (agentsWithSla.reduce((a, b) => a + b.slaCompliance, 0) / agentsWithSla.length).toFixed(1) + '%'
            : 'N/A';
        return {
            totalActiveAgents: activeAgentCount,
            topPerformer: topPerformer ? `${topPerformer.name} (${topPerformer.resolved} Solved)` : 'N/A',
            agentsWithLowSLA: lowSlaAgents,
            avgTeamSlaCompliance: avgSlaCompliance,
        };
    }, [agentMetrics, activeAgentCount]);

    return (
        <div className="space-y-6 animate-in fade-in">
             <ExecutiveSummary tabName="Team Performance" metrics={summaryMetrics} />

             {/* Added Metrics Cards explicitly for Team Tab to show tooltips */}
             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <MetricCard
                    label="Total Active Agents"
                    value={summaryMetrics.totalActiveAgents}
                    icon={Users}
                    color="blue"
                    tooltip="Count of unique agents (Assigned to) currently working on at least one active (open) ticket. Each agent is counted once regardless of how many tickets they hold."
                />
                <MetricCard
                    label="Top Performer"
                    value={agentMetrics[0]?.name?.split(' ')[0] || 'N/A'}
                    icon={Award}
                    color="purple"
                    subtext={`${agentMetrics[0]?.resolved || 0} Closed`}
                    tooltip="Agent (Incident.'Assigned to') with the most incidents that have a Closed date in scope. Excludes Resolved-By / Closed-By since those can be System Admin (auto-resolve / auto-closure)."
                />
                <MetricCard
                    label="Agents <80% SLA"
                    value={summaryMetrics.agentsWithLowSLA}
                    icon={AlertCircle}
                    color="amber"
                    tooltip="Count of agents (Task SLA.'Assigned to') whose Resolution SLA compliance is below 80%. Compliance = (Met / Finalized) * 100 across that agent's Resolution-target SLA rows."
                />
                <MetricCard
                    label="Avg Team SLA"
                    value={summaryMetrics.avgTeamSlaCompliance}
                    icon={BarChart2}
                    color="emerald"
                    tooltip="Mean Resolution SLA compliance across agents with attributable SLA records."
                />
             </div>

             <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                 <div className="lg:col-span-2">
                    <ChartWrapper
                        rawTickets={tickets}
                        secondaryTickets={slaRows}
                        filterOptions={filterOptions}
                        processData={processAgentScatterDual}
                        renderChart={(data) => <AgentScatterChart data={data} />}
                        title="Agent Efficiency vs Volume"
                    />
                 </div>
             </div>

             <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ChartWrapper
                    rawTickets={slaRows} source="sla"
                    filterOptions={filterOptions}
                    processData={processAgentSlaStats}
                    renderChart={(data) => <AgentSlaChart data={data} onDrillDown={onDrillDown} />}
                    title="Agent SLA Compliance"
                />
                <ChartWrapper
                    rawTickets={tickets}
                    filterOptions={filterOptions}
                    processData={processAgentActiveLoad}
                    renderChart={(data) => <AgentWorkloadChart data={data} onDrillDown={onDrillDown} />}
                    title="Current Active Workload"
                />
             </div>

             <div className="h-[600px]">
                 <AgentPerformanceTable data={agentMetrics} onSelectAgent={onSelectEntity ? (name) => onSelectEntity(name, 'agent') : undefined} />
             </div>
        </div>
    );
});

export default TeamTab;
