
import React, { useMemo } from 'react';
import { UserCheck } from 'lucide-react';
import DataQualityTable from '../DataQualityTable';
import ExecutiveSummary from '../ExecutiveSummary';
import { RawTicket } from '../../types';
import { processDataQuality } from '../../services/dataProcessor';

interface QualityTabProps {
    allTickets: RawTicket[];
}

const QualityTab: React.FC<QualityTabProps> = React.memo(({ allTickets }) => {
    const dataQualityMetrics = useMemo(() => processDataQuality(allTickets), [allTickets]);
    
    const summaryMetrics = useMemo(() => {
        const criticalFields = dataQualityMetrics.filter(m => m.status === 'Critical').map(m => m.field);
        return {
             overallCompleteness: (dataQualityMetrics.reduce((a,b) => a + b.completeness, 0) / dataQualityMetrics.length).toFixed(1) + "%",
             criticalMissingFields: criticalFields.length > 0 ? criticalFields.join(', ') : 'None',
             unassignedTickets: allTickets.filter(t => !t.assigned_to).length
        };
    }, [dataQualityMetrics, allTickets]);

    return (
        <div className="space-y-6 animate-in fade-in">
            <ExecutiveSummary tabName="Data Health" metrics={summaryMetrics} />

            <div className="grid grid-cols-1 gap-6">
                <DataQualityTable metrics={dataQualityMetrics} />
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700">
                    <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2"><UserCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400"/> Agent Assignment Health</h3>
                    <div className="text-sm text-gray-600 dark:text-gray-300">
                        <p className="mb-2"><strong>Unassigned Tickets:</strong> {allTickets.filter(t => !t.assigned_to || t.assigned_to === 'Unassigned' || t.assigned_to === 'UNK').length}</p>
                        <p><strong>Unknown Accounts:</strong> {allTickets.filter(t => !t.account || t.account === 'Unknown').length}</p>
                    </div>
                </div>
            </div>
        </div>
    );
});

export default QualityTab;
