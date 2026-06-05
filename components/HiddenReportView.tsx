
import React, { useMemo } from 'react';
import { RawTicket } from '../types';
import * as DP from '../services/dataProcessor';

// Charts
import OpenedVsClosedChart from './charts/OpenedVsClosedChart';
import AccountVolumeChart from './charts/AccountVolumeChart';
import StatusPieChart from './charts/StatusPieChart';
import PriorityBarChart from './charts/PriorityBarChart';
import AgingDistributionChart from './charts/AgingDistributionChart';
import AgingForecastChart from './charts/AgingForecastChart';
import AssignmentGroupChart from './charts/AssignmentGroupChart';
import SlaByPriorityChart from './charts/SlaByPriorityChart';
import BreachByGroupChart from './charts/BreachByGroupChart';
import SlaPerformanceChart from './charts/SlaPerformanceChart';
import AvgResolutionChart from './charts/AvgResolutionChart';
import AgentAccountChart from './charts/AgentAccountChart';
import AgentScatterChart from './charts/AgentScatterChart';
import TrendAreaChart from './charts/TrendAreaChart';
import TicketHeatmap from './charts/TicketHeatmap';
import BurnDownChart from './charts/BurnDownChart';
import ForecastChart from './charts/ForecastChart';
import EfficiencyTrendChart from './charts/EfficiencyTrendChart';
import PriorityForecastChart from './charts/PriorityForecastChart';
import SlaRiskChart from './charts/SlaRiskChart';
import HorizontalBarChart from './charts/RegionBarChart';

interface Props {
  tickets: RawTicket[];
  // Task SLA-table rows so the exported SLA/efficiency charts match the live UI.
  slaRows?: RawTicket[];
}

// Ensure the ID here matches the one in reportGenerator.ts
const HiddenReportView: React.FC<Props> = ({ tickets, slaRows = [] }) => {

  // -- Volume Data (Incident table) --
  const monthlyTrend = useMemo(() => DP.processMonthlyTrend(tickets), [tickets]);
  const accountVol = useMemo(() => DP.groupTicketsByField(tickets, 'account', 15), [tickets]);
  const statusData = useMemo(() => DP.processStatusData(tickets), [tickets]);
  const prioData = useMemo(() => DP.processPriorityData(tickets), [tickets]);
  const agingData = useMemo(() => DP.processAgingData(tickets), [tickets]);
  const agingForecast = useMemo(() => DP.processAgingForecast(tickets), [tickets]);
  const assignGroupData = useMemo(() => DP.groupTicketsByField(tickets, 'assignment_group', 15), [tickets]);

  // -- SLA Data (Task SLA table; perf trends also need incidents for the denominator) --
  const slaPrioData = useMemo(() => DP.processSlaStatusByPriority(slaRows), [slaRows]);
  const breachGroupData = useMemo(() => DP.processBreachByAssignmentGroup(slaRows), [slaRows]);
  const respPerfData = useMemo(() => DP.processSLAPerformanceTrendV2(slaRows, tickets, 'Response'), [slaRows, tickets]);
  const resPerfData = useMemo(() => DP.processSLAPerformanceTrendV2(slaRows, tickets, 'Resolution'), [slaRows, tickets]);
  const breachRegionData = useMemo(() => DP.processBreachCountByRegion(slaRows, 'Resolution'), [slaRows]);

  // -- Efficiency Data --
  const avgResRegion = useMemo(() => DP.processAvgResolutionByDimensionV2(slaRows, 'region'), [slaRows]);
  const agentAlloc = useMemo(() => DP.processAgentAccountAllocation(tickets), [tickets]);
  const agentPerformance = useMemo(() => DP.processAgentDetailedPerformanceV2(tickets, slaRows), [tickets, slaRows]);
  const metVsBreachTime = useMemo(() => DP.processResolutionTimeBySLAStatus(slaRows), [slaRows]);

  // -- Trends Data --
  const backlogTrend = useMemo(() => DP.processBacklogTrend(tickets), [tickets]);
  const heatmapData = useMemo(() => DP.processTicketHeatmap(tickets), [tickets]);

  // -- Planning Data --
  const burnDown = useMemo(() => DP.processBurnDownForecast(tickets), [tickets]);
  const forecast = useMemo(() => DP.processForecast(tickets), [tickets]);
  const effTrend = useMemo(() => DP.processEfficiencyTrend(tickets), [tickets]);
  const prioForecast = useMemo(() => DP.processPriorityForecast(tickets), [tickets]);
  const slaRisk = useMemo(() => DP.processSlaRiskForecast(tickets), [tickets]);


  // Wrapper style to enforce specific dimensions for consistent screenshots
  const chartStyle = { width: '800px', height: '400px', marginBottom: '40px', background: 'white', padding: '20px' };

  return (
    <div id="hidden-report-container" style={{ position: 'absolute', top: -10000, left: -10000, width: '900px', zIndex: -5 }}>
        {/* VOLUME */}
        <div id="rep-chart-opened-closed" style={chartStyle}><OpenedVsClosedChart data={monthlyTrend} title="Opened vs Closed Trend" /></div>
        <div id="rep-chart-account-vol" style={chartStyle}><AccountVolumeChart data={accountVol} /></div>
        <div id="rep-chart-status" style={chartStyle}><StatusPieChart data={statusData} /></div>
        <div id="rep-chart-priority" style={chartStyle}><PriorityBarChart data={prioData} /></div>
        <div id="rep-chart-aging" style={chartStyle}><AgingDistributionChart data={agingData} /></div>
        <div id="rep-chart-aging-forecast" style={chartStyle}><AgingForecastChart data={agingForecast} /></div>
        <div id="rep-chart-assign" style={chartStyle}><AssignmentGroupChart data={assignGroupData} /></div>

        {/* SLA */}
        <div id="rep-chart-sla-prio" style={chartStyle}><SlaByPriorityChart data={slaPrioData} /></div>
        <div id="rep-chart-breach-group" style={chartStyle}><BreachByGroupChart data={breachGroupData} /></div>
        <div id="rep-chart-resp-perf" style={chartStyle}><SlaPerformanceChart data={respPerfData} title="Response SLA Performance" /></div>
        <div id="rep-chart-res-perf" style={chartStyle}><SlaPerformanceChart data={resPerfData} title="Resolution SLA Performance" /></div>
        <div id="rep-chart-breach-region" style={chartStyle}><HorizontalBarChart data={breachRegionData} title="Breaches by Region" /></div>

        {/* EFFICIENCY */}
        <div id="rep-chart-avg-res-region" style={chartStyle}><AvgResolutionChart data={avgResRegion} title="Avg Resolution by Region" /></div>
        <div id="rep-chart-agent-alloc" style={chartStyle}><AgentAccountChart data={agentAlloc.data} keys={agentAlloc.keys} /></div>
        <div id="rep-chart-agent-scatter" style={chartStyle}><AgentScatterChart data={agentPerformance} /></div>
        <div id="rep-chart-met-breach" style={chartStyle}><AvgResolutionChart data={metVsBreachTime} title="Time: Met vs Breached" /></div>

        {/* TRENDS */}
        <div id="rep-chart-backlog-trend" style={chartStyle}><TrendAreaChart data={backlogTrend} /></div>
        <div id="rep-chart-heatmap" style={chartStyle}><TicketHeatmap data={heatmapData} /></div>

        {/* PLANNING */}
        <div id="rep-chart-burndown" style={chartStyle}><BurnDownChart data={burnDown} /></div>
        <div id="rep-chart-forecast" style={chartStyle}><ForecastChart data={forecast} /></div>
        <div id="rep-chart-eff-trend" style={chartStyle}><EfficiencyTrendChart data={effTrend} /></div>
        <div id="rep-chart-prio-forecast" style={chartStyle}><PriorityForecastChart data={prioForecast} /></div>
        <div id="rep-chart-sla-risk" style={chartStyle}><SlaRiskChart data={slaRisk} /></div>
    </div>
  );
};

export default HiddenReportView;
