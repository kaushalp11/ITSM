
import React, { useEffect, useState, useMemo } from 'react';
import { X, Copy, Check, Loader2, Sparkles, RefreshCw, FileText } from 'lucide-react';
import { RawTicket, FilterState, FilterOptions } from '../types';
import { prepareReportContext } from '../services/dataProcessor';
import { generateComprehensiveReport } from '../services/azureService';
import { filterTickets } from '../services/filterService';
import FilterBar from './FilterBar';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  allTickets: RawTicket[];
  initialFilters: FilterState;
  filterOptions: FilterOptions;
}

const AISummaryModal: React.FC<Props> = ({ isOpen, onClose, allTickets, initialFilters, filterOptions }) => {
  const [report, setReport] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [localFilters, setLocalFilters] = useState<FilterState>(initialFilters);

  useEffect(() => {
      if (isOpen) {
          setLocalFilters(initialFilters);
          setReport('');
          setError(null);
      }
  }, [isOpen, initialFilters]);

  const filteredTickets = useMemo(() => filterTickets(allTickets, localFilters), [allTickets, localFilters]);

  const generateReport = async () => {
    setLoading(true);
    setError(null);
    try {
      const context = prepareReportContext(filteredTickets);
      const text = await generateComprehensiveReport(context, "Applied View Filters");
      setReport(text);
    } catch (err) {
      setError("Failed to communicate with Azure OpenAI. Check your API configuration.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!report) return;
    try {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(report);
        } else {
            const textArea = document.createElement("textarea");
            textArea.value = report;
            textArea.style.position = "fixed";
            textArea.style.left = "-9999px";
            textArea.style.top = "0";
            document.body.appendChild(textArea);
            textArea.focus();
            textArea.select();
            document.execCommand('copy');
            textArea.remove();
        }
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    } catch (err) {
        console.error("Copy failed", err);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-4xl w-full flex flex-col max-h-[95vh] border border-gray-100 dark:border-slate-800">
        <div className="p-5 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center">
          <div className="flex items-center gap-4">
             <div className="w-32">
                <img src="./components/logo/logo.png" alt="Mastek" className="h-8 object-contain" onError={(e) => { e.currentTarget.style.display='none'; }} />
             </div>
             <div className="h-8 w-px bg-gray-200 dark:bg-slate-700 mx-2"></div>
             <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-600" />
                Executive Operational Briefing
             </h2>
          </div>
          <div className="flex items-center gap-3">
              <button 
                onClick={handleCopy} 
                disabled={!report || loading} 
                className={`flex items-center gap-2 px-4 py-1.5 text-sm font-semibold rounded-lg transition-all border shadow-sm ${
                    copied 
                    ? 'bg-green-50 text-green-700 border-green-200' 
                    : 'bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-700 disabled:opacity-50'
                }`}
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? "Copied" : "Copy Report"}
              </button>
              <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"><X className="w-5 h-5" /></button>
          </div>
        </div>

        <div className="bg-slate-50 dark:bg-slate-800/50 p-4 border-b border-gray-200 dark:border-slate-800 flex flex-col md:flex-row gap-4 items-center justify-between">
             <div className="flex-1 w-full">
                  <FilterBar options={filterOptions} filters={localFilters} onFilterChange={(f) => setLocalFilters(prev => ({...prev, ...f}))} title="Focus Area" compact />
             </div>
             <button onClick={generateReport} disabled={loading} className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold px-8 py-3 rounded-xl shadow-lg shadow-indigo-200 dark:shadow-none transition-all hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                Synthesize Report
             </button>
        </div>

        <div className="flex-1 overflow-y-auto p-8 sm:p-12 bg-white dark:bg-slate-900 relative min-h-[400px]">
           {loading && (
             <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/95 dark:bg-slate-900/95 z-10 backdrop-blur-sm">
                <Loader2 className="w-12 h-12 text-indigo-600 animate-spin mb-4" />
                <p className="text-base font-bold text-gray-900 dark:text-white">Synthesizing Operational Data...</p>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">Azure OpenAI (GPT-5) is drafting the narrative</p>
             </div>
           )}
           
           {error ? (
             <div className="max-w-md mx-auto text-center py-20">
                <div className="bg-red-50 text-red-600 p-4 rounded-xl border border-red-100 font-medium">
                    {error}
                </div>
                <button onClick={generateReport} className="mt-4 text-indigo-600 font-bold hover:underline">Try again</button>
             </div>
           ) : (
             <div className="max-w-3xl mx-auto">
                {!report && !loading && (
                    <div className="flex flex-col items-center justify-center py-20 text-gray-400">
                        <FileText className="w-16 h-16 mb-4 opacity-20" />
                        <p className="text-lg font-medium">No Analysis Generated</p>
                        <p className="text-sm text-center max-w-xs mt-2">Adjust your parameters and click "Synthesize Report" to begin AI-powered pattern discovery.</p>
                    </div>
                )}
                {report && (
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 font-sans">
                        <div className="mb-12 text-center">
                            <h1 className="text-4xl font-black text-gray-900 dark:text-white tracking-tight mb-4 uppercase">ITSM Operational Review</h1>
                            <div className="flex items-center justify-center gap-4 text-sm font-semibold text-gray-400 uppercase tracking-widest">
                                <span>Confidential</span>
                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                                <span>{new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
                            </div>
                        </div>
                        <div className="text-gray-800 dark:text-gray-200 whitespace-pre-line text-lg leading-loose tracking-normal selection:bg-indigo-100 dark:selection:bg-indigo-900">
                            {report}
                        </div>
                        <div className="mt-16 pt-8 border-t border-gray-100 dark:border-slate-800 flex justify-between items-end">
                            <div className="space-y-1">
                                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Authorized By</p>
                                <p className="text-sm font-bold text-gray-900 dark:text-white">Mastek Analytics Intelligence</p>
                            </div>
                            <div className="text-right">
                                <p className="text-[10px] font-mono text-gray-400 uppercase">Engine: GPT-5-TURBO</p>
                            </div>
                        </div>
                    </div>
                )}
             </div>
           )}
        </div>
      </div>
    </div>
  );
};

export default AISummaryModal;
