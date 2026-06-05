import React, { useState, useMemo, useRef } from 'react';
import { RawTicket, FilterOptions, FilterState, INITIAL_FILTER_STATE } from '../types';
import { filterTickets } from '../services/filterService';
import { useComparison } from '../context/ComparisonContext.tsx';
import FilterBar from './FilterBar';
import { Filter, Download, Loader2 } from 'lucide-react';
import html2canvas from 'html2canvas';
import saveAs from 'file-saver';

interface Props {
  rawTickets: RawTicket[];
  filterOptions: FilterOptions;
  processData: (tickets: RawTicket[], secondary?: RawTicket[]) => any;
  renderChart: (data: any) => React.ReactNode;
  title?: string;
  // Optional secondary dataset (e.g. Incident table when primary is Task SLA rows).
  // Filtered with the SAME local filter state so denominators stay scope-aligned.
  secondaryTickets?: RawTicket[];
  // Which dataset `rawTickets` came from. Used to pick the matching previous-period
  // dataset in compare mode. SLA-sourced charts pair primary=prevSlaRows + secondary=prevTickets.
  source?: 'incident' | 'sla';
}

const ChartWrapper: React.FC<Props> = ({ rawTickets, filterOptions, processData, renderChart, title, secondaryTickets, source = 'incident' }) => {
  const [localFilters, setLocalFilters] = useState<FilterState>(INITIAL_FILTER_STATE);
  const [showFilters, setShowFilters] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const { compareMode, prevTickets, prevSlaRows, label } = useComparison();

  const filteredData = useMemo(() => {
     return filterTickets(rawTickets, localFilters);
  }, [rawTickets, localFilters]);

  const filteredSecondary = useMemo(() => {
     return secondaryTickets ? filterTickets(secondaryTickets, localFilters) : undefined;
  }, [secondaryTickets, localFilters]);

  const chartData = useMemo(() => {
      return processData(filteredData, filteredSecondary);
  }, [filteredData, filteredSecondary, processData]);

  // --- Compare mode: build the previous-period chart from the matching prev dataset ---
  const prevPrimarySrc = source === 'sla' ? prevSlaRows : prevTickets;
  const prevSecondarySrc = source === 'sla' ? prevTickets : null; // SLA charts use incidents as denominator
  const showCompare = compareMode && !!prevPrimarySrc;

  const prevChartData = useMemo(() => {
      if (!showCompare || !prevPrimarySrc) return null;
      const prevPrimary = filterTickets(prevPrimarySrc, localFilters);
      const prevSecondary = prevSecondarySrc ? filterTickets(prevSecondarySrc, localFilters) : undefined;
      return processData(prevPrimary, prevSecondary);
  }, [showCompare, prevPrimarySrc, prevSecondarySrc, localFilters, processData]);

  const previousLabel = label.startsWith('vs ') ? `Previous · ${label.slice(3)}` : 'Previous period';

  const handleFilterChange = (newFilters: Partial<FilterState>) => {
      setLocalFilters(prev => ({ ...prev, ...newFilters }));
  };
  
  const clearFilters = () => setLocalFilters(INITIAL_FILTER_STATE);
  
  const activeCount = 
    localFilters.timeValues.length + 
    localFilters.regions.length + 
    localFilters.accounts.length;

  const handleExport = async () => {
    if (!wrapperRef.current) return;
    setIsExporting(true);
    const exportTitle = title || 'Chart';
    
    try {
        const canvas = await html2canvas(wrapperRef.current, {
            scale: 2, // High resolution
            backgroundColor: null, // Transparent to handle rounded corners correctly
            ignoreElements: (element) => element.classList.contains('chart-controls')
        });
        
        canvas.toBlob((blob) => {
            if (blob) {
                saveAs(blob, `${exportTitle.replace(/\s+/g, '_')}.png`);
            }
        });
    } catch (error) {
        console.error("Export failed:", error);
    } finally {
        setIsExporting(false);
    }
  };

  return (
    <div ref={wrapperRef} className="h-full flex flex-col relative group">
       {/* Note: Removed card styles (bg-white, border) from here to avoid double-borders with inner charts */}
       
       <div className="absolute top-4 right-4 z-10 flex gap-2 chart-controls">
            <button 
                onClick={handleExport}
                disabled={isExporting}
                className="p-2 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-indigo-600 transition-all opacity-0 group-hover:opacity-100 focus:opacity-100 bg-white/90 backdrop-blur-sm shadow-sm border border-gray-200"
                title="Export Chart as PNG"
            >
                {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            </button>

            <button 
                onClick={() => setShowFilters(!showFilters)}
                className={`p-2 rounded-lg transition-all border ${showFilters || activeCount > 0 ? 'bg-indigo-50 text-indigo-600 border-indigo-100' : 'text-gray-400 hover:bg-gray-100 hover:text-gray-600 bg-white/90 backdrop-blur-sm border-gray-200 opacity-0 group-hover:opacity-100 focus:opacity-100'}`}
                title="Chart Specific Filters"
            >
                <Filter className="w-4 h-4" />
                {activeCount > 0 && !showFilters && (
                    <span className="absolute -top-1 -right-1 h-3 w-3 bg-red-500 rounded-full border border-white"></span>
                )}
            </button>
       </div>

       {showFilters && (
           <div className="p-4 mb-4 bg-white border border-gray-200 rounded-xl shadow-lg animate-in slide-in-from-top-2 duration-200 z-20 relative mx-1 mt-1">
               <FilterBar 
                  options={filterOptions} 
                  filters={localFilters} 
                  onFilterChange={handleFilterChange} 
                  onClear={clearFilters}
                  title={`${title || 'Chart'} Filters`}
                  compact={true}
               />
           </div>
       )}

       {showCompare ? (
           <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 flex-grow">
               <div className="flex flex-col">
                   <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-1 px-1">Current</div>
                   <div className="flex-grow">{renderChart(chartData)}</div>
               </div>
               <div className="flex flex-col">
                   <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1 px-1">{previousLabel}</div>
                   <div className="flex-grow opacity-90">{renderChart(prevChartData)}</div>
               </div>
           </div>
       ) : (
           <div className="flex-grow">
               {renderChart(chartData)}
           </div>
       )}
    </div>
  );
};

export default React.memo(ChartWrapper);
