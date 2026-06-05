
import React, { useMemo } from 'react';
import { Layers, Users, CheckCircle, Inbox } from 'lucide-react';
import MetricCard from '../MetricCard';
import ChartWrapper from '../ChartWrapper';
import OpenedVsClosedChart from '../charts/OpenedVsClosedChart';
import AccountVolumeChart from '../charts/AccountVolumeChart';
import StatusPieChart from '../charts/StatusPieChart';
import PriorityBarChart from '../charts/PriorityBarChart';
import AgingDistributionChart from '../charts/AgingDistributionChart';
import AgingForecastChart from '../charts/AgingForecastChart';
import AssignmentGroupChart from '../charts/AssignmentGroupChart';
import HorizontalBarChart from '../charts/RegionBarChart';
import AccountsPerRegionChart from '../charts/AccountsPerRegionChart';
import ExecutiveSummary from '../ExecutiveSummary';
import { RawTicket, FilterOptions, DrillDownHandler } from '../../types';
import {
    processTicketCounts, processBacklogKPI, processUniqueCount,
    processMonthlyTrend, groupTicketsByField, processStatusData,
    processPriorityData, processAgingData, processAgingForecast,
    processAccountsPerRegion, pctChange
} from '../../services/dataProcessor';

interface VolumeTabProps {
    tickets: RawTicket[];
    // Incident rows for the comparable prior period (null = no delta available).
    prevTickets?: RawTicket[] | null;
    deltaLabel?: string;
    filterOptions: FilterOptions;
    onDrillDown: DrillDownHandler;
    handleMetricClick: (type: 'open' | 'closed' | 'backlog' | 'breached') => void;
}

// Data transformers defined outside to ensure stable references
const processAccountVol = (t: RawTicket[]) => groupTicketsByField(t, 'account', 15);
const processAssignmentVol = (t: RawTicket[]) => groupTicketsByField(t, 'assignment_group', 15);
const processAgingRegion = (t: RawTicket[]) => processAgingData(t, 'region');
const processAgingPriority = (t: RawTicket[]) => processAgingData(t, 'priority');
const processAgingAccount = (t: RawTicket[]) => processAgingData(t, 'account');

const VolumeTab: React.FC<VolumeTabProps> = React.memo(({ tickets, prevTickets, deltaLabel, filterOptions, onDrillDown, handleMetricClick }) => {
    const volumeMetrics = useMemo(() => processTicketCounts(tickets), [tickets]);
    const openBacklog = useMemo(() => processBacklogKPI(tickets), [tickets]);
    const totalUniqueAccounts = useMemo(() => processUniqueCount(tickets, 'account'), [tickets]);
    const accountVol = useMemo(() => processAccountVol(tickets), [tickets]);

    // Period-over-period deltas (null prevTickets => no chips shown).
    const deltas = useMemo(() => {
        if (!prevTickets) return null;
        const prevCounts = processTicketCounts(prevTickets);
        const prevBacklog = processBacklogKPI(prevTickets);
        const prevAccounts = processUniqueCount(prevTickets, 'account');
        return {
            opened: pctChange(volumeMetrics.opened, prevCounts.opened),
            closed: pctChange(volumeMetrics.closed, prevCounts.closed),
            backlog: pctChange(openBacklog, prevBacklog),
            accounts: pctChange(totalUniqueAccounts, prevAccounts),
        };
    }, [prevTickets, volumeMetrics, openBacklog, totalUniqueAccounts]);

    const summaryMetrics = useMemo(() => ({
        opened: volumeMetrics.opened,
        closed: volumeMetrics.closed,
        backlog: openBacklog,
        closureRate: volumeMetrics.opened > 0 ? (volumeMetrics.closed / volumeMetrics.opened).toFixed(2) : 0,
        topAccount: accountVol[0]?.name || 'N/A',
        topAccountVol: accountVol[0]?.value || 0
    }), [volumeMetrics, openBacklog, accountVol]);

    return (
        <div className="space-y-6 animate-in fade-in">
            <ExecutiveSummary tabName="Volume & Workload" metrics={summaryMetrics} />
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <MetricCard
                    label="Total Unique Accounts"
                    value={totalUniqueAccounts}
                    icon={Users}
                    color="slate"
                    tooltip="Count of distinct customer accounts that have submitted at least one ticket in the selected data."
                    delta={deltas?.accounts}
                    deltaLabel={deltaLabel}
                    deltaGoodWhen="neutral"
                />
                <MetricCard
                    label="Opened Tickets (Unique)"
                    value={volumeMetrics.opened}
                    icon={Layers}
                    color="indigo"
                    onClick={() => handleMetricClick('open')}
                    tooltip="Total number of unique tickets created/opened during the selected period."
                    delta={deltas?.opened}
                    deltaLabel={deltaLabel}
                    deltaGoodWhen="neutral"
                />
                <MetricCard
                    label="Closed Tickets (Unique)"
                    value={volumeMetrics.closed}
                    icon={CheckCircle}
                    color="emerald"
                    onClick={() => handleMetricClick('closed')}
                    tooltip="Total number of unique tickets that were resolved, closed, or cancelled during the selected period."
                    delta={deltas?.closed}
                    deltaLabel={deltaLabel}
                    deltaGoodWhen="up"
                />
                <MetricCard
                    label="Open Backlog"
                    value={openBacklog}
                    icon={Inbox}
                    color="blue"
                    onClick={() => handleMetricClick('backlog')}
                    tooltip="Current count of tickets that are still in an active state (New, In Progress, On Hold, etc.)."
                    delta={deltas?.backlog}
                    deltaLabel={deltaLabel}
                    deltaGoodWhen="down"
                />
            </div>
            <div className="grid grid-cols-1 gap-6">
                <ChartWrapper rawTickets={tickets} filterOptions={filterOptions} processData={processMonthlyTrend} renderChart={(data) => <OpenedVsClosedChart data={data} onDrillDown={onDrillDown} />} title="Opened vs Closed" />
                <ChartWrapper rawTickets={tickets} filterOptions={filterOptions} processData={processAccountVol} renderChart={(data) => <AccountVolumeChart data={data} onDrillDown={onDrillDown} />} title="Volume by Account" />
            </div>
            <div className="grid grid-cols-1 gap-6">
                <ChartWrapper rawTickets={tickets} filterOptions={filterOptions} processData={processStatusData} renderChart={(data) => <StatusPieChart data={data} onDrillDown={onDrillDown} />} title="Status Breakdown" />
                <ChartWrapper rawTickets={tickets} filterOptions={filterOptions} processData={processPriorityData} renderChart={(data) => <PriorityBarChart data={data} onDrillDown={onDrillDown} />} title="Priority Distribution" />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ChartWrapper rawTickets={tickets} filterOptions={filterOptions} processData={processAgingData} renderChart={(data) => <AgingDistributionChart data={data} onDrillDown={onDrillDown} />} title="Aging Distribution" />
                <ChartWrapper rawTickets={tickets} filterOptions={filterOptions} processData={processAgingForecast} renderChart={(data) => <AgingForecastChart data={data} onDrillDown={onDrillDown} />} title="Projected Aging (Next 30 Days)" />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ChartWrapper rawTickets={tickets} filterOptions={filterOptions} processData={processAssignmentVol} renderChart={(data) => <AssignmentGroupChart data={data} onDrillDown={onDrillDown} />} title="Assignment Group Volume" />
                <ChartWrapper rawTickets={tickets} filterOptions={filterOptions} processData={processAccountsPerRegion} renderChart={(data) => <AccountsPerRegionChart data={data} onDrillDown={onDrillDown} />} title="Unique Accounts per Region" />
            </div>
            <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 pt-4 px-1">Advanced Aging Analysis</h3>
            <div className="grid grid-cols-1 gap-6">
                <ChartWrapper 
                    rawTickets={tickets} filterOptions={filterOptions}
                    processData={processAgingRegion}
                    renderChart={(data) => <HorizontalBarChart data={data} title="Aging >30 Days by Region" subTitle="Risk count per region" onDrillDown={onDrillDown} />}
                />
                <ChartWrapper 
                    rawTickets={tickets} filterOptions={filterOptions}
                    processData={processAgingPriority}
                    renderChart={(data) => <HorizontalBarChart data={data} title="Aging >30 Days by Priority" subTitle="Risk count per priority" onDrillDown={onDrillDown} />}
                />
                <ChartWrapper 
                    rawTickets={tickets} filterOptions={filterOptions}
                    processData={processAgingAccount}
                    renderChart={(data) => <HorizontalBarChart data={data} title="Aging >30 Days by Account" subTitle="Top Accounts at Risk" onDrillDown={onDrillDown} />}
                />
            </div>
        </div>
    );
});

export default VolumeTab;
