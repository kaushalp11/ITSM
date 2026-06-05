
import React, { useState, useMemo, useCallback, Suspense, useTransition, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { Layers, AlertTriangle, Columns2 } from 'lucide-react';
import { ComparisonProvider } from './context/ComparisonContext.tsx';

import DrillDownTable from './components/DrillDownTable.tsx';
import FilterBar from './components/FilterBar.tsx';
import ActiveFilterPills from './components/ActiveFilterPills.tsx';
import Sidebar from './components/Sidebar.tsx';
import Header from './components/Header.tsx';
import DisclaimerModal from './components/DisclaimerModal.tsx';
import LoadingFallback from './components/LoadingFallback.tsx';
import DashboardSkeleton from './components/DashboardSkeleton.tsx';
import ExportModal from './components/ExportModal.tsx';
import HiddenReportView from './components/HiddenReportView.tsx';
import AISummaryModal from './components/AISummaryModal.tsx';
import ToastContainer from './components/ToastContainer.tsx';
import EntityDetailModal from './components/EntityDetailModal.tsx';
import RiskWatchlistPanel from './components/RiskWatchlistPanel.tsx';

import { RawTicket, FilterState, INITIAL_FILTER_STATE, EntityType } from './types.ts';
import {
    parseDate, isClosed, generateMockData, normalizeTicketData,
    normalizeIncidentData, normalizeSlaData, getUniqueTickets, processEntityProfile,
    processRiskWatch
} from './services/dataProcessor.ts';
import {
    extractFilterOptions, filterTickets,
    getPreviousPeriodFilters, describePreviousPeriod
} from './services/filterService.ts';
import { parseStateFromUrl, writeStateToUrl, TabId } from './services/urlState.ts';
import { generateWordReport } from './services/reportGenerator.ts';
import { usageLogger } from './services/usageLogger.ts';
import { toastBus } from './services/toastBus.ts';

// Lazy Load Tabs with relative paths
const VolumeTab = React.lazy(() => import('./components/tabs/VolumeTab.tsx'));
const SlaTab = React.lazy(() => import('./components/tabs/SlaTab.tsx'));
const EfficiencyTab = React.lazy(() => import('./components/tabs/EfficiencyTab.tsx'));
const TrendsTab = React.lazy(() => import('./components/tabs/TrendsTab.tsx'));
const PlanningTab = React.lazy(() => import('./components/tabs/PlanningTab.tsx'));
const QualityTab = React.lazy(() => import('./components/tabs/QualityTab.tsx'));
const TeamTab = React.lazy(() => import('./components/tabs/TeamTab.tsx'));

const App: React.FC = () => {
  // Primary dataset (Incident table) - feeds Volume tab and all non-SLA tabs.
  const [tickets, setTickets] = useState<RawTicket[]>([]);
  // SLA dataset (Task SLA table) - feeds SLA tab. Empty if SLA file is missing or
  // when the user manually uploads (upload populates incidents only).
  const [slaRows, setSlaRows] = useState<RawTicket[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDataLoading, setIsDataLoading] = useState<boolean>(true);
  // True when the SLA file failed to load / was empty at startup — drives a banner.
  const [slaUnavailable, setSlaUnavailable] = useState<boolean>(false);

  // Initial tab + filters are restored from the URL so the view is shareable/refresh-safe.
  const [activeTab, setActiveTab] = useState<TabId>(() => parseStateFromUrl().tab || 'volume');
  const [isPending, startTransition] = useTransition();

  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState('');
  const [isAISummaryOpen, setIsAISummaryOpen] = useState(false);
  const [showDisclaimer, setShowDisclaimer] = useState(true);
  
  const [globalFilters, setGlobalFilters] = useState<FilterState>(() => parseStateFromUrl().filters);
  const [drillDownData, setDrillDownData] = useState<RawTicket[] | null>(null);
  const [drillFilter, setDrillFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  // Entity drill-down modal (agent / account / group).
  const [selectedEntity, setSelectedEntity] = useState<{ name: string; type: EntityType } | null>(null);
  // Risk watchlist slide-over.
  const [isWatchlistOpen, setIsWatchlistOpen] = useState(false);
  // Side-by-side period comparison mode.
  const [compareMode, setCompareMode] = useState(false);

  useEffect(() => {
    usageLogger.initSession();
    usageLogger.logEvent('tab', activeTab);
  }, []);

  // Keep the URL in sync with tab + filters so refresh/share restores the exact view.
  useEffect(() => {
    writeStateToUrl(activeTab, globalFilters);
  }, [activeTab, globalFilters]);

  useEffect(() => {
    const loadDefaultData = async () => {
        try {
            setIsDataLoading(true);

            const [incRes, slaRes] = await Promise.allSettled([
                fetch('/api/incident-data'),
                fetch('/api/sla-data'),
            ]);

            // Incident data is required for Volume tab + most charts.
            // NOTE: filters are intentionally NOT reset here so URL-restored filters survive load.
            if (incRes.status === 'fulfilled' && incRes.value.ok) {
                const rawInc = await incRes.value.json() as any[];
                if (rawInc.length > 0) {
                    setTickets(normalizeIncidentData(rawInc));
                    setFileName('Incident + SLA (Server Managed)');
                } else {
                    toastBus.emit('warning', 'Incident data file is empty.');
                }
            } else {
                console.warn('Incident data unavailable.', incRes);
                toastBus.emit('error', 'Could not load Incident data from the server.');
            }

            // SLA data feeds the SLA tab specifically. Missing -> SLA charts will be empty.
            if (slaRes.status === 'fulfilled' && slaRes.value.ok) {
                const rawSla = await slaRes.value.json() as any[];
                if (rawSla.length > 0) {
                    setSlaRows(normalizeSlaData(rawSla));
                    setSlaUnavailable(false);
                } else {
                    setSlaRows([]);
                    setSlaUnavailable(true);
                    toastBus.emit('warning', 'SLA data file is empty — SLA charts will be blank.');
                }
            } else {
                console.warn('SLA data unavailable.', slaRes);
                setSlaUnavailable(true);
                toastBus.emit('warning', 'SLA data unavailable — SLA-based charts will be blank.');
            }
        } catch (err) {
            console.warn("Default data load failed.", err);
            toastBus.emit('error', 'Failed to load dashboard data.');
        } finally {
            setIsDataLoading(false);
        }
    };
    loadDefaultData();
  }, []);

  // Filter options derived from the incident set (primary).
  const filterOptions = useMemo(() => extractFilterOptions(tickets), [tickets]);

  const globalFilteredTickets = useMemo(() => {
      let result = filterTickets(tickets, globalFilters);
      if (searchQuery.trim()) {
          const query = searchQuery.toLowerCase();
          result = result.filter(t =>
              (t.number && t.number.toLowerCase().includes(query)) ||
              (t.account && t.account.toLowerCase().includes(query)) ||
              (t.assigned_to && t.assigned_to.toLowerCase().includes(query))
          );
      }
      return result;
  }, [tickets, globalFilters, searchQuery]);

  // Apply the SAME global filters to SLA rows so SLA-tab numerators stay aligned
  // with Incident denominators. Search is intentionally not applied to SLA rows
  // (search is incident-centric: number/account/assignee).
  const globalFilteredSlaRows = useMemo(
      () => filterTickets(slaRows, globalFilters),
      [slaRows, globalFilters]
  );

  // --- Period-over-period deltas ---
  // Derive the comparable prior period (previous year for single-year, preceding
  // window for Custom). Suppressed when a search is active, since search changes
  // what "current" means and would make a delta misleading.
  const prevPeriodFilters = useMemo(() => getPreviousPeriodFilters(globalFilters), [globalFilters]);
  const deltaLabel = useMemo(() => describePreviousPeriod(globalFilters), [globalFilters]);
  const deltasEnabled = !!prevPeriodFilters && !searchQuery.trim();
  const prevTickets = useMemo(
      () => (deltasEnabled ? filterTickets(tickets, prevPeriodFilters!) : null),
      [tickets, prevPeriodFilters, deltasEnabled]
  );
  const prevSlaRows = useMemo(
      () => (deltasEnabled ? filterTickets(slaRows, prevPeriodFilters!) : null),
      [slaRows, prevPeriodFilters, deltasEnabled]
  );

  const handleTabChange = (tabId: any) => {
      startTransition(() => {
          setActiveTab(tabId);
          usageLogger.logEvent('tab', tabId);
      });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setError(null);
    setIsDataLoading(true);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rawData = XLSX.utils.sheet_to_json(ws, { defval: "" }) as any[];
        if (rawData.length === 0) throw new Error("Empty file.");
        const mapped = normalizeTicketData(rawData);
        setTickets(mapped);
        setGlobalFilters(INITIAL_FILTER_STATE);
        usageLogger.logEvent('upload');
      } catch (err) {
        console.error(err);
        setError("Failed to parse file. Please ensure it is a valid Excel/CSV file.");
      } finally {
        setIsDataLoading(false);
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleDrillDown = useCallback((key: string, value: any) => {
      setDrillDownData(prev => {
          let filtered = globalFilteredTickets; 
          const sVal = String(value).toLowerCase();

          if (key === 'state') filtered = filtered.filter(t => (t.state||'').toLowerCase() === sVal);
          else if (key === 'priority') filtered = filtered.filter(t => (t.priority||'').toLowerCase().includes(sVal));
          else if (key === 'generic_name') {
              filtered = filtered.filter(t => 
                 (t.account||'').includes(value) || 
                 (t.region||'').includes(value) || 
                 (t.assignment_group||'').includes(value) ||
                 (t.assigned_to||'').includes(value)
              );
          }
          else if (key === 'breach_status') {
              const isBreached = sVal.includes('breached');
              filtered = filtered.filter(t => t.has_breached === isBreached);
          }
          else if (key === 'aging_bucket') {
             filtered = filtered.filter(t => !['closed','resolved','completed','cancelled'].some(s => (t.state||'').toLowerCase().includes(s)));
          }
          else if (key === 'trend_date') {
              const targetYM = String(value); 
              filtered = filtered.filter(t => {
                  const dOpen = t.opened_at instanceof Date ? t.opened_at : parseDate(t.opened_at);
                  const dClose = t.closed_at instanceof Date ? t.closed_at : parseDate(t.closed_at);
                  const kOpen = dOpen ? `${dOpen.getFullYear()}-${String(dOpen.getMonth() + 1).padStart(2, '0')}` : '';
                  const kClose = dClose ? `${dClose.getFullYear()}-${String(dClose.getMonth() + 1).padStart(2, '0')}` : '';
                  return kOpen === targetYM || kClose === targetYM;
              });
          }
          setDrillFilter(`${key}: ${value}`);
          return getUniqueTickets(filtered);
      });
  }, [globalFilteredTickets]);

  const handleMetricClick = useCallback((type: 'open' | 'closed' | 'backlog' | 'breached') => {
      let filtered = globalFilteredTickets;
      let title = '';

      if (type === 'open') {
          title = 'Total Opened Tickets';
      } else if (type === 'closed') {
          filtered = filtered.filter(t => isClosed(t));
          title = 'Closed Tickets';
      } else if (type === 'backlog') {
          filtered = filtered.filter(t => !isClosed(t));
          title = 'Open Backlog';
      } else if (type === 'breached') {
          filtered = filtered.filter(t => t.has_breached);
          title = 'Breached Tickets';
      }
      setDrillFilter(title);
      setDrillDownData(getUniqueTickets(filtered));
  }, [globalFilteredTickets]);

  const handleGlobalFilterChange = useCallback((newFilters: Partial<FilterState>) => {
      setGlobalFilters(prev => ({ ...prev, ...newFilters }));
  }, []);

  const handleSelectEntity = useCallback((name: string, type: EntityType) => {
      setSelectedEntity({ name, type });
  }, []);

  // Build the drill-down profile for the selected entity from the current scope.
  const entityProfile = useMemo(
      () => selectedEntity ? processEntityProfile(selectedEntity.name, selectedEntity.type, globalFilteredTickets, globalFilteredSlaRows) : null,
      [selectedEntity, globalFilteredTickets, globalFilteredSlaRows]
  );

  // Risk watchlist alerts for the current scope.
  const riskWatch = useMemo(
      () => processRiskWatch(globalFilteredTickets, globalFilteredSlaRows),
      [globalFilteredTickets, globalFilteredSlaRows]
  );

  const onPrintClick = () => setIsExportModalOpen(true);
  const onAISummaryClick = () => setIsAISummaryOpen(true);

  const confirmExport = async (withAI: boolean) => {
      setIsExporting(true);
      setExportProgress('Preparing charts...');
      await new Promise(r => setTimeout(r, 2000));
      await generateWordReport(globalFilteredTickets, globalFilteredSlaRows, withAI, (msg) => setExportProgress(msg));
      usageLogger.logEvent('export');
      setIsExporting(false);
      setIsExportModalOpen(false);
      setExportProgress('');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-950 font-sans relative transition-colors duration-300">
      <ToastContainer />
      <EntityDetailModal isOpen={!!selectedEntity} profile={entityProfile} onClose={() => setSelectedEntity(null)} />
      <RiskWatchlistPanel isOpen={isWatchlistOpen} onClose={() => setIsWatchlistOpen(false)} data={riskWatch} onSelectEntity={handleSelectEntity} />
      {showDisclaimer && <DisclaimerModal onClose={() => setShowDisclaimer(false)} />}
      <ExportModal isOpen={isExportModalOpen} onClose={() => setIsExportModalOpen(false)} onConfirm={confirmExport} isProcessing={isExporting} progress={exportProgress} />
      <AISummaryModal isOpen={isAISummaryOpen} onClose={() => setIsAISummaryOpen(false)} allTickets={tickets} initialFilters={globalFilters} filterOptions={filterOptions} />
      <Sidebar activeTab={activeTab} setActiveTab={handleTabChange} />
      <div className="flex-1 flex flex-col overflow-hidden relative">
         <div className="absolute inset-0 bg-gradient-to-br from-indigo-50 via-white to-purple-50 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/20 z-0 opacity-80 pointer-events-none"></div>
         <Header fileName={fileName} rowCount={tickets.length} searchQuery={searchQuery} setSearchQuery={setSearchQuery} handlePrint={onPrintClick} isGeneratingReport={isExporting} handleFileUpload={handleFileUpload} onOpenAISummary={onAISummaryClick} onOpenWatchlist={() => setIsWatchlistOpen(true)} watchlistCount={riskWatch.total} />
         <main className="flex-1 overflow-y-auto z-10 p-6 relative scroll-smooth">
            {isDataLoading ? (
                <DashboardSkeleton />
            ) : tickets.length === 0 ? (
                <div className="max-w-2xl mx-auto mt-20 bg-white/80 dark:bg-slate-800/80 backdrop-blur-lg rounded-3xl shadow-xl p-12 text-center border border-white/50 dark:border-slate-700">
                    <div className="bg-indigo-100 dark:bg-indigo-900/50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6"><Layers className="w-10 h-10 text-indigo-600 dark:text-indigo-400" /></div>
                    <h2 className="text-4xl font-extrabold text-gray-900 dark:text-white mb-4 tracking-tight">Data File Required</h2>
                    <p className="text-gray-500 dark:text-gray-400 mb-10 text-lg leading-relaxed">To view your KPIs, please ensure the Incident Dump and SLA Excel files are present in <code>/Data/</code> on the server, or upload an Incident file manually below.</p>
                    <div className="flex justify-center gap-4">
                        <label className="cursor-pointer bg-indigo-600 text-white font-semibold py-4 px-8 rounded-2xl shadow-lg hover:bg-indigo-700 hover:shadow-indigo-500/30 transition-all transform hover:-translate-y-1">
                            <span>Upload File</span>
                            <input type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleFileUpload} />
                        </label>
                        <button onClick={() => { setTickets(generateMockData()); setFileName('Demo.xlsx'); }} className="bg-white dark:bg-slate-700 text-gray-700 dark:text-white border border-gray-200 dark:border-slate-600 font-semibold py-4 px-8 rounded-2xl hover:bg-gray-50 dark:hover:bg-slate-600 shadow-sm transition-all transform hover:-translate-y-1">Demo Data</button>
                    </div>
                    {error && <div className="mt-6 text-red-600 bg-red-50 dark:bg-red-900/20 dark:text-red-300 p-4 rounded-xl border border-red-100 dark:border-red-800 flex items-center justify-center gap-2"><AlertTriangle className="w-5 h-5"/> {error}</div>}
                </div>
            ) : drillDownData ? (
                <DrillDownTable data={drillDownData} filterTitle={drillFilter} onBack={() => setDrillDownData(null)} />
            ) : (
                <ComparisonProvider value={{ compareMode: compareMode && deltasEnabled, prevTickets, prevSlaRows, label: deltaLabel }}>
                <div className="space-y-6 max-w-[1600px] mx-auto pb-20">
                    <div className="animate-in slide-in-from-top-4 duration-500 space-y-3">
                        <FilterBar options={filterOptions} filters={globalFilters} onFilterChange={handleGlobalFilterChange} onClear={() => setGlobalFilters(INITIAL_FILTER_STATE)} title="Global Filters" />
                        <div className="flex items-center justify-between gap-3 flex-wrap">
                            <ActiveFilterPills filters={globalFilters} onChange={handleGlobalFilterChange} onClear={() => setGlobalFilters(INITIAL_FILTER_STATE)} />
                            <button
                                onClick={() => setCompareMode(m => !m)}
                                disabled={!deltasEnabled}
                                title={deltasEnabled ? 'Toggle side-by-side comparison with the previous period' : 'Select a single Year or a Custom date range to compare periods'}
                                className={`ml-auto flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                                    !deltasEnabled
                                        ? 'opacity-40 cursor-not-allowed border-gray-200 dark:border-slate-700 text-gray-400'
                                        : compareMode
                                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                                            : 'bg-white dark:bg-slate-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-slate-700 hover:border-indigo-300'
                                }`}
                            >
                                <Columns2 className="w-3.5 h-3.5" />
                                Compare {deltaLabel ? deltaLabel.replace('vs ', 'vs ') : 'periods'}
                            </button>
                        </div>
                    </div>

                    {slaUnavailable && activeTab === 'sla' && (
                        <div className="flex items-center gap-2 text-sm text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl px-4 py-3">
                            <AlertTriangle className="w-4 h-4 shrink-0" />
                            SLA data is unavailable, so SLA-based charts on this tab will be blank. Check that the SLA Excel file is present on the server.
                        </div>
                    )}

                    <div id="dashboard-container" className={`transition-opacity duration-300 ${isPending ? 'opacity-50' : 'opacity-100'}`}>
                        <Suspense fallback={<LoadingFallback />}>
                            {activeTab === 'volume' && <VolumeTab tickets={globalFilteredTickets} prevTickets={prevTickets} deltaLabel={deltaLabel} filterOptions={filterOptions} onDrillDown={handleDrillDown} handleMetricClick={handleMetricClick} />}
                            {activeTab === 'sla' && <SlaTab tickets={globalFilteredTickets} slaRows={globalFilteredSlaRows} prevTickets={prevTickets} prevSlaRows={prevSlaRows} deltaLabel={deltaLabel} filterOptions={filterOptions} onDrillDown={handleDrillDown} handleMetricClick={handleMetricClick} onSelectEntity={handleSelectEntity} />}
                            {activeTab === 'efficiency' && <EfficiencyTab tickets={globalFilteredTickets} slaRows={globalFilteredSlaRows} filterOptions={filterOptions} onDrillDown={handleDrillDown} />}
                            {activeTab === 'team' && <TeamTab tickets={globalFilteredTickets} slaRows={globalFilteredSlaRows} filterOptions={filterOptions} onDrillDown={handleDrillDown} onSelectEntity={handleSelectEntity} />}
                            {activeTab === 'trends' && <TrendsTab tickets={globalFilteredTickets} filterOptions={filterOptions} onDrillDown={handleDrillDown} />}
                            {activeTab === 'planning' && <PlanningTab tickets={globalFilteredTickets} filterOptions={filterOptions} />}
                            {activeTab === 'quality' && <QualityTab allTickets={tickets} />}
                        </Suspense>
                    </div>
                </div>
                </ComparisonProvider>
            )}
         </main>
         {isExporting && <HiddenReportView tickets={globalFilteredTickets} slaRows={globalFilteredSlaRows} />}
      </div>
    </div>
  );
};

export default App;
