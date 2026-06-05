
import React, { useMemo } from 'react';
import { Timer, Zap, Clock, Activity } from 'lucide-react';
import MetricCard from '../MetricCard';
import ChartWrapper from '../ChartWrapper';
import AvgResolutionChart from '../charts/AvgResolutionChart';
import AgentAccountChart from '../charts/AgentAccountChart';
import ExecutiveSummary from '../ExecutiveSummary';
import { RawTicket, FilterOptions, DrillDownHandler } from '../../types';
import {
    processAvgResolutionByDimensionV2, processAgentAccountAllocation,
    processResolutionTimeBySLAStatus, processOverallSLAv2
} from '../../services/dataProcessor';

interface EfficiencyTabProps {
    // Filtered Incident-table rows — drives avg-resolution-time and agent-allocation charts.
    tickets: RawTicket[];
    // Filtered Task SLA-table rows — drives the Met-vs-Breached chart, which needs
    // the `has_breached` field that only exists on SLA rows.
    slaRows: RawTicket[];
    filterOptions: FilterOptions;
    onDrillDown: DrillDownHandler;
}

// New (per Report vs Data Logic spec): Avg Resolution Time = avg Business Elapsed Time
// of Task SLA rows where Target=Resolution. Excludes pauses and non-working hours.
const processAvgResRegion   = (sla: RawTicket[]) => processAvgResolutionByDimensionV2(sla, 'region');
const processAvgResPriority = (sla: RawTicket[]) => processAvgResolutionByDimensionV2(sla, 'priority');

const EfficiencyTab: React.FC<EfficiencyTabProps> = React.memo(({ tickets, slaRows, filterOptions, onDrillDown }) => {
    const tempAvgResRegion = useMemo(() => processAvgResolutionByDimensionV2(slaRows, 'region'), [slaRows]);
    const avgResTime = useMemo(() => 
        tempAvgResRegion.length ? (tempAvgResRegion.reduce((a, b) => a + b.value, 0) / tempAvgResRegion.length).toFixed(1) : '0', 
    [tempAvgResRegion]);
    const fastestRegion = tempAvgResRegion[0];
    const slowestRegion = tempAvgResRegion[tempAvgResRegion.length - 1];

    // Efficiency Score (RAG) per business spec:
    //   RED   if Resolution SLA Met % < 80
    //   AMBER if 80 <= Met % < 85
    //   GREEN if Met % >= 85
    // Uses the same Resolution SLA Met % formula as the SLA tab's Overall card
    // (breaches from Task SLA Resolution rows / Incidents closed in scope).
    const overallResSLA = useMemo(
        () => processOverallSLAv2(slaRows, tickets, 'Resolution'),
        [slaRows, tickets]
    );
    const efficiencyRag = useMemo(() => {
        const pct = parseFloat(overallResSLA.overall);
        if (!Number.isFinite(pct)) return { label: 'N/A', color: 'slate' as const, pct: 0 };
        if (pct < 80)  return { label: 'RED',   color: 'red'   as const, pct };
        if (pct < 85)  return { label: 'AMBER', color: 'amber' as const, pct };
        return         { label: 'GREEN', color: 'green' as const, pct };
    }, [overallResSLA]);

    const summaryMetrics = useMemo(() => ({
        averageResolutionTimeHours: avgResTime,
        fastestRegion: fastestRegion ? `${fastestRegion.name} (${fastestRegion.value}h)` : 'N/A',
        slowestRegion: slowestRegion ? `${slowestRegion.name} (${slowestRegion.value}h)` : 'N/A',
        efficiencyScore: `${efficiencyRag.label} (${efficiencyRag.pct.toFixed(1)}% Resolution SLA)`,
    }), [avgResTime, fastestRegion, slowestRegion, efficiencyRag]);

    return (
        <div className="space-y-6 animate-in fade-in">
            <ExecutiveSummary tabName="Efficiency Analysis" metrics={summaryMetrics} />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <MetricCard
                    label="Avg Resolution Time"
                    value={`${avgResTime} hrs`}
                    icon={Timer}
                    color="indigo"
                    tooltip="Average Business Elapsed Time (in hours) of Resolution SLAs - business hours only, excludes pauses and non-working hours."
                />
                <MetricCard 
                    label="Fastest Region" 
                    value={tempAvgResRegion[0]?.name || 'N/A'} 
                    icon={Zap} 
                    color="emerald" 
                    subtext="Lowest Avg Time" 
                    tooltip="The region with the lowest average ticket resolution time, indicating highest efficiency."
                />
                <MetricCard 
                    label="Slowest Region" 
                    value={tempAvgResRegion[tempAvgResRegion.length-1]?.name || 'N/A'} 
                    icon={Clock} 
                    color="amber" 
                    subtext="Highest Avg Time" 
                    tooltip="The region with the highest average ticket resolution time, potentially indicating bottlenecks."
                />
                <MetricCard
                    label="Efficiency Score"
                    value={efficiencyRag.label}
                    icon={Activity}
                    color={efficiencyRag.color}
                    subtext={`Resolution SLA: ${efficiencyRag.pct.toFixed(1)}%`}
                    tooltip="RAG status derived from overall Resolution SLA Met %. GREEN >= 85%, AMBER 80-85%, RED < 80%."
                />
            </div>
            <div className="grid grid-cols-1 gap-6">
                <ChartWrapper rawTickets={slaRows} source="sla" filterOptions={filterOptions} processData={processAvgResRegion} renderChart={(data) => <AvgResolutionChart data={data} title="Avg Resolution Time by Region" onDrillDown={onDrillDown} />} />
                <ChartWrapper 
                    rawTickets={tickets} 
                    filterOptions={filterOptions} 
                    processData={processAgentAccountAllocation} 
                    renderChart={(result) => <AgentAccountChart data={result.data} keys={result.keys} onDrillDown={onDrillDown} />} 
                />
            </div>
            <div className="grid grid-cols-1 gap-6">
                <ChartWrapper rawTickets={slaRows} source="sla" filterOptions={filterOptions} processData={processResolutionTimeBySLAStatus} renderChart={(data) => <AvgResolutionChart data={data} title="Resolution Time: Met vs Breached" subTitle="Impact of breaches on duration" onDrillDown={onDrillDown} />} />
                <ChartWrapper rawTickets={slaRows} source="sla" filterOptions={filterOptions} processData={processAvgResPriority} renderChart={(data) => <AvgResolutionChart data={data} title="Avg Resolution Time by Priority" subTitle="MTTR validation" onDrillDown={onDrillDown} />} />
            </div>
        </div>
    );
});

export default EfficiencyTab;
