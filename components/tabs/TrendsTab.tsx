
import React, { useMemo } from 'react';
import { TrendingUp, Inbox, Activity, Clock } from 'lucide-react';
import MetricCard from '../MetricCard';
import ChartWrapper from '../ChartWrapper';
import TrendAreaChart from '../charts/TrendAreaChart';
import TicketHeatmap from '../charts/TicketHeatmap';
import ExecutiveSummary from '../ExecutiveSummary';
import { RawTicket, FilterOptions, DrillDownHandler } from '../../types';
import { processAdvancedKPIs, processBacklogTrend, processTicketHeatmap } from '../../services/dataProcessor';

interface TrendsTabProps {
    tickets: RawTicket[];
    filterOptions: FilterOptions;
    onDrillDown: DrillDownHandler;
}

const TrendsTab: React.FC<TrendsTabProps> = React.memo(({ tickets, filterOptions, onDrillDown }) => {
    const advancedMetrics = useMemo(() => processAdvancedKPIs(tickets), [tickets]);

    const summaryMetrics = useMemo(() => ({
        peakBacklog: advancedMetrics.peakBacklog,
        busiestDay: advancedMetrics.busiestDay,
        busiestHour: advancedMetrics.busiestHour,
        averageDailyInflow: advancedMetrics.avgDailyInflow
    }), [advancedMetrics]);

    return (
        <div className="space-y-6 animate-in fade-in">
            <ExecutiveSummary tabName="Trends & Patterns" metrics={summaryMetrics} />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <MetricCard 
                    label="Peak Backlog" 
                    value={advancedMetrics.peakBacklog} 
                    icon={TrendingUp} 
                    color="red" 
                    subtext="Historic Maximum" 
                    tooltip="The highest number of open tickets recorded at any single point in the historical data."
                />
                <MetricCard 
                    label="Avg Daily Inflow" 
                    value={advancedMetrics.avgDailyInflow} 
                    icon={Inbox} 
                    color="blue" 
                    subtext="Tickets / Day" 
                    tooltip="Average number of new tickets created per day over the selected period."
                />
                <MetricCard 
                    label="Busiest Day" 
                    value={advancedMetrics.busiestDay} 
                    icon={Activity} 
                    color="purple" 
                    tooltip="The day of the week that historically receives the highest volume of new tickets."
                />
                <MetricCard 
                    label="Busiest Hour" 
                    value={`${advancedMetrics.busiestHour}:00 (IST)`} 
                    icon={Clock} 
                    color="amber" 
                    tooltip="The hour of the day (Indian Standard Time) with the highest average ticket creation volume."
                />
            </div>
            <div className="grid grid-cols-1 gap-6">
                <ChartWrapper rawTickets={tickets} filterOptions={filterOptions} processData={processBacklogTrend} renderChart={(data) => <TrendAreaChart data={data} onDrillDown={onDrillDown} />} title="Open Ticket Backlog Trend" />
                <ChartWrapper rawTickets={tickets} filterOptions={filterOptions} processData={processTicketHeatmap} renderChart={(data) => <TicketHeatmap data={data} onDrillDown={onDrillDown} />} title="Ticket Creation Heatmap" />
            </div>
        </div>
    );
});

export default TrendsTab;
