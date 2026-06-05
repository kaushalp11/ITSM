
import React, { useMemo } from 'react';
import { Target } from 'lucide-react';
import ScenarioPlayground from '../ScenarioPlayground.tsx';
import ChartWrapper from '../ChartWrapper.tsx';
import BurnDownChart from '../charts/BurnDownChart.tsx';
import ForecastChart from '../charts/ForecastChart.tsx';
import EfficiencyTrendChart from '../charts/EfficiencyTrendChart.tsx';
import PriorityForecastChart from '../charts/PriorityForecastChart.tsx';
import SlaRiskChart from '../charts/SlaRiskChart.tsx';
import ExecutiveSummary from '../ExecutiveSummary.tsx';
import { RawTicket, FilterOptions } from '../../types.ts';
import { 
    processBurnDownForecast, processForecast, processEfficiencyTrend, 
    processPriorityForecast, processSlaRiskForecast 
} from '../../services/dataProcessor.ts';

interface PlanningTabProps {
    tickets: RawTicket[];
    filterOptions: FilterOptions;
}

const PlanningTab: React.FC<PlanningTabProps> = React.memo(({ tickets, filterOptions }) => {
    
    // Quick calculations for the narrative
    const forecast = useMemo(() => processForecast(tickets), [tickets]);
    const burnDown = useMemo(() => processBurnDownForecast(tickets), [tickets]);
    
    const summaryMetrics = useMemo(() => {
        const lastBurn = burnDown[burnDown.length - 1];
        const isClearing = lastBurn?.trend === 'Improving';
        return {
             burnDownTrend: lastBurn?.trend || 'Unknown',
             projectedBacklogIn21Days: lastBurn?.backlog || 0,
             volumeForecastTrend: forecast[forecast.length - 1]?.forecast > forecast[0]?.opened ? 'Increasing' : 'Decreasing'
        };
    }, [burnDown, forecast]);

    return (
        <div className="space-y-6 animate-in fade-in">
             <ExecutiveSummary tabName="Planning & Forecasting" metrics={summaryMetrics} />

            <div className="bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-500 p-4 rounded shadow-sm">
                <div className="flex">
                    <div className="flex-shrink-0"><Target className="h-5 w-5 text-blue-500" /></div>
                    <div className="ml-3"><p className="text-sm text-blue-700 dark:text-blue-200">Advanced forecasting models using linear regression on historical data.</p></div>
                </div>
            </div>
            
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <ScenarioPlayground tickets={tickets} />
            </div>

            <div className="grid grid-cols-1 gap-6">
                <ChartWrapper rawTickets={tickets} filterOptions={filterOptions} processData={processBurnDownForecast} renderChart={(data) => <BurnDownChart data={data} />} title="Backlog Burn-Down Forecast" />
            </div>
            <div className="grid grid-cols-1 gap-6">
                <ChartWrapper rawTickets={tickets} filterOptions={filterOptions} processData={processForecast} renderChart={(data) => <ForecastChart data={data} />} title="Overall Volume Forecast (Next 3 Months)" />
                <ChartWrapper rawTickets={tickets} filterOptions={filterOptions} processData={processEfficiencyTrend} renderChart={(data) => <EfficiencyTrendChart data={data} />} title="Efficiency Trend Forecast (Avg Resolution Time)" />
            </div>
            <div className="grid grid-cols-1 gap-6">
                <ChartWrapper rawTickets={tickets} filterOptions={filterOptions} processData={processPriorityForecast} renderChart={(data) => <PriorityForecastChart data={data} />} title="High Priority Volume Forecast" />
                <ChartWrapper rawTickets={tickets} filterOptions={filterOptions} processData={processSlaRiskForecast} renderChart={(data) => <SlaRiskChart data={data} />} title="SLA Breach Risk Index" />
            </div>
        </div>
    );
});

export default PlanningTab;
