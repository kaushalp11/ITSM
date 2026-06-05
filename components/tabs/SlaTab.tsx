
import React, { useMemo } from 'react';
import { CheckCircle, AlertTriangle, XCircle } from 'lucide-react';
import MetricCard from '../MetricCard';
import ChartWrapper from '../ChartWrapper';
import SlaByPriorityChart from '../charts/SlaByPriorityChart';
import BreachByGroupChart from '../charts/BreachByGroupChart';
import SlaPerformanceChart from '../charts/SlaPerformanceChart';
import HorizontalBarChart from '../charts/RegionBarChart';
import ExecutiveSummary from '../ExecutiveSummary';
import AccountScorecard from '../AccountScorecard';
import { RawTicket, FilterOptions, DrillDownHandler, EntityType } from '../../types';
import {
    processOverallSLAv2, processSlaStatusByPriority, processBreachByAssignmentGroup,
    processSLAPerformanceTrendV2, processBreachCountByRegion,
    processBreachRateByPriority, processAccountScorecard, pctChange
} from '../../services/dataProcessor';

interface SlaTabProps {
    // Filtered Incident-table rows. Used as the denominator for SLA Met % calculations
    // (per the Report vs Data Logic spec).
    tickets: RawTicket[];
    // Filtered Task SLA-table rows. The primary source for all SLA charts.
    slaRows: RawTicket[];
    // Prior-period rows for delta chips (null = no comparable period / deltas hidden).
    prevTickets?: RawTicket[] | null;
    prevSlaRows?: RawTicket[] | null;
    deltaLabel?: string;
    filterOptions: FilterOptions;
    onDrillDown: DrillDownHandler;
    handleMetricClick: (type: 'open' | 'closed' | 'backlog' | 'breached') => void;
    onSelectEntity?: (name: string, type: EntityType) => void;
}

// Stable transformer functions for SLA-row-only processors.
const processRespBreachRegion = (slaRows: RawTicket[]) => processBreachCountByRegion(slaRows, 'Response');
const processRespBreachPrio   = (slaRows: RawTicket[]) => processBreachRateByPriority(slaRows, 'Response');

const processResBreachRegion = (slaRows: RawTicket[]) => processBreachCountByRegion(slaRows, 'Resolution');
const processResBreachPrio   = (slaRows: RawTicket[]) => processBreachRateByPriority(slaRows, 'Resolution');

// Cross-source processors: primary = SLA rows, secondary = incidents (denominator).
const processRespPerfDual = (slaRows: RawTicket[], incidents?: RawTicket[]) =>
    processSLAPerformanceTrendV2(slaRows, incidents || [], 'Response');
const processResPerfDual = (slaRows: RawTicket[], incidents?: RawTicket[]) =>
    processSLAPerformanceTrendV2(slaRows, incidents || [], 'Resolution');


const SlaTab: React.FC<SlaTabProps> = React.memo(({ tickets, slaRows, prevTickets, prevSlaRows, deltaLabel, filterOptions, onDrillDown, handleMetricClick, onSelectEntity }) => {
    // Overall SLA Met % per the new spec: Met% = 100 - (breaches / closed-incidents) * 100
    const overallResSLA  = useMemo(() => processOverallSLAv2(slaRows, tickets, 'Resolution'), [slaRows, tickets]);
    const overallRespSLA = useMemo(() => processOverallSLAv2(slaRows, tickets, 'Response'), [slaRows, tickets]);

    // Breached Tickets card uses SLA rows directly (per spec: Has Breached = True).
    const breachCount = useMemo(() => slaRows.filter(t => t.has_breached).length, [slaRows]);
    // Breach Rate = breached SLA rows over total SLA rows in scope.
    const breachRateNum = useMemo(
        () => slaRows.length ? (breachCount / slaRows.length) * 100 : 0,
        [slaRows, breachCount]
    );
    const breachRate = breachRateNum.toFixed(1);
    const topBreachGroup = useMemo(() => processBreachByAssignmentGroup(slaRows)[0], [slaRows]);

    // Account RAG scorecard (Resolution SLA health per account).
    const accountScores = useMemo(() => processAccountScorecard(slaRows, tickets), [slaRows, tickets]);

    // Period-over-period deltas. SLA % cards use absolute percentage POINTS;
    // the breach-count card uses relative % change. Hidden when prev data absent.
    const deltas = useMemo(() => {
        if (!prevSlaRows || !prevTickets) return null;
        const prevRes = processOverallSLAv2(prevSlaRows, prevTickets, 'Resolution');
        const prevResp = processOverallSLAv2(prevSlaRows, prevTickets, 'Response');
        const prevBreachCount = prevSlaRows.filter(t => t.has_breached).length;
        const prevBreachRate = prevSlaRows.length ? (prevBreachCount / prevSlaRows.length) * 100 : 0;
        const num = (v: string | number) => (typeof v === 'number' ? v : parseFloat(v));
        return {
            resolutionPts: num(overallResSLA.overall) - num(prevRes.overall),
            responsePts: num(overallRespSLA.overall) - num(prevResp.overall),
            breachRatePts: breachRateNum - prevBreachRate,
            breachCountPct: pctChange(breachCount, prevBreachCount),
        };
    }, [prevSlaRows, prevTickets, overallResSLA, overallRespSLA, breachRateNum, breachCount]);

    const summaryMetrics = useMemo(() => ({
        overallResolutionMet: overallResSLA.overall + "%",
        overallResponseMet:   overallRespSLA.overall + "%",
        breachRate: breachRate + "%",
        totalBreaches: breachCount,
        topBreachingGroup: topBreachGroup ? `${topBreachGroup.name} (${topBreachGroup.value})` : 'None'
    }), [overallResSLA, overallRespSLA, breachRate, breachCount, topBreachGroup]);

    return (
        <div className="space-y-6 animate-in fade-in">
            <ExecutiveSummary tabName="SLA Performance" metrics={summaryMetrics} />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <MetricCard
                    label="Overall Resolution Met"
                    value={`${overallResSLA.overall}%`}
                    icon={CheckCircle}
                    color={Number(overallResSLA.overall) < 90 ? 'amber' : 'green'}
                    subtext={`Best: ${overallResSLA.bestMonth}`}
                    tooltip="Met% = 100 - (Resolution SLA breaches / Incidents closed) x 100, per business spec."
                    delta={deltas?.resolutionPts}
                    deltaLabel={deltaLabel}
                    deltaUnit="pts"
                    deltaGoodWhen="up"
                />
                <MetricCard
                    label="Overall Response Met"
                    value={`${overallRespSLA.overall}%`}
                    icon={CheckCircle}
                    color={Number(overallRespSLA.overall) < 90 ? 'amber' : 'green'}
                    subtext={`Best: ${overallRespSLA.bestMonth}`}
                    tooltip="Met% = 100 - (Response SLA breaches / Incidents closed) x 100, per business spec."
                    delta={deltas?.responsePts}
                    deltaLabel={deltaLabel}
                    deltaUnit="pts"
                    deltaGoodWhen="up"
                />
                <MetricCard
                    label="Breach Rate"
                    value={`${breachRate}%`}
                    icon={AlertTriangle}
                    color={Number(breachRate) > 5 ? 'red' : 'green'}
                    tooltip="Share of in-scope SLA records that ended with Has Breached = True."
                    delta={deltas?.breachRatePts}
                    deltaLabel={deltaLabel}
                    deltaUnit="pts"
                    deltaGoodWhen="down"
                />
                <MetricCard
                    label="Total Breached"
                    value={breachCount}
                    icon={XCircle}
                    color="red"
                    onClick={() => handleMetricClick('breached')}
                    tooltip="Count of SLA records with Has Breached = True (across both Response and Resolution targets)."
                    delta={deltas?.breachCountPct}
                    deltaLabel={deltaLabel}
                    deltaGoodWhen="down"
                />
            </div>

            <div className="grid grid-cols-1 gap-6">
                <ChartWrapper
                    rawTickets={slaRows} source="sla"
                    filterOptions={filterOptions}
                    processData={processSlaStatusByPriority}
                    renderChart={(data) => <SlaByPriorityChart data={data} onDrillDown={onDrillDown} />}
                    title="SLA Compliance by Priority"
                />
                <ChartWrapper
                    rawTickets={slaRows} source="sla"
                    filterOptions={filterOptions}
                    processData={processBreachByAssignmentGroup}
                    renderChart={(data) => <BreachByGroupChart data={data} onDrillDown={onDrillDown} />}
                    title="Top Breaching Assignment Groups"
                />
            </div>

            {/* Response SLA section.
                NOTE: "Response SLA Volume" chart removed per spec ("no use to business"). */}
            <div className="grid grid-cols-1 gap-6">
                <ChartWrapper
                    rawTickets={slaRows} source="sla"
                    secondaryTickets={tickets}
                    filterOptions={filterOptions}
                    processData={processRespPerfDual}
                    renderChart={(data) => <SlaPerformanceChart data={data} title="Response SLA Performance (%)" onDrillDown={onDrillDown} />}
                />
            </div>
            <div className="grid grid-cols-1 gap-6">
                <ChartWrapper rawTickets={slaRows} source="sla" filterOptions={filterOptions} processData={processRespBreachRegion} renderChart={(data) => <HorizontalBarChart data={data} title="Response Breach Count by Region" onDrillDown={onDrillDown} />} />
                <ChartWrapper rawTickets={slaRows} source="sla" filterOptions={filterOptions} processData={processRespBreachPrio} renderChart={(data) => <HorizontalBarChart data={data} title="Response Breach Rate by Priority" subTitle="% of tickets breaching" onDrillDown={onDrillDown} />} />
            </div>

            <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 pt-6 border-b border-gray-200 dark:border-slate-800 pb-2">Resolution SLA Metrics</h3>
            {/* NOTE: "Resolution SLA Volume" chart removed per spec ("no use to business"). */}
            <div className="grid grid-cols-1 gap-6">
                <ChartWrapper
                    rawTickets={slaRows} source="sla"
                    secondaryTickets={tickets}
                    filterOptions={filterOptions}
                    processData={processResPerfDual}
                    renderChart={(data) => <SlaPerformanceChart data={data} title="Resolution SLA Performance (%)" onDrillDown={onDrillDown} />}
                />
            </div>
            <div className="grid grid-cols-1 gap-6">
                <ChartWrapper rawTickets={slaRows} source="sla" filterOptions={filterOptions} processData={processResBreachRegion} renderChart={(data) => <HorizontalBarChart data={data} title="Resolution Breach Count by Region" onDrillDown={onDrillDown} />} />
                <ChartWrapper rawTickets={slaRows} source="sla" filterOptions={filterOptions} processData={processResBreachPrio} renderChart={(data) => <HorizontalBarChart data={data} title="Resolution Breach Rate by Priority" subTitle="% of tickets breaching" onDrillDown={onDrillDown} />} />
            </div>

            <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 pt-6 border-b border-gray-200 dark:border-slate-800 pb-2">Account Scorecard</h3>
            <AccountScorecard data={accountScores} onSelectAccount={onSelectEntity ? (name) => onSelectEntity(name, 'account') : undefined} />
        </div>
    );
});

export default SlaTab;
