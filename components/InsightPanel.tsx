
import React, { useState } from 'react';
import { Loader2, AlertCircle, ShieldAlert, RefreshCw } from 'lucide-react';
import { generateChartInsight } from '../services/azureService';
import { LoadingState } from '../types';

interface InsightPanelProps {
  chartTitle: string;
  data: any[];
}

const InsightPanel: React.FC<InsightPanelProps> = ({ chartTitle, data }) => {
  const [status, setStatus] = useState<LoadingState>(LoadingState.IDLE);
  const [insight, setInsight] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const getErrorDetails = (msg: string | null) => {
    if (!msg) return { title: 'Unknown Error', tip: 'An unexpected issue occurred.', icon: AlertCircle, color: 'amber' };
    const lowerMsg = msg.toLowerCase();

    if (lowerMsg.includes('404')) return { title: 'Model Not Found', tip: 'Check Azure Deployment Name.', icon: ShieldAlert, color: 'red' };
    if (lowerMsg.includes('401') || lowerMsg.includes('permission')) return { title: 'Azure Auth Issue', tip: 'Check API Key or Endpoint.', icon: ShieldAlert, color: 'red' };
    if (lowerMsg.includes('429')) return { title: 'Rate Limited', tip: 'Azure OpenAI Quota Exceeded.', icon: RefreshCw, color: 'amber' };
    
    return { title: 'Azure AI Error', tip: msg, icon: AlertCircle, color: 'amber' };
  };

  const handleGenerate = async () => {
    setStatus(LoadingState.LOADING);
    setError(null);
    try {
      const result = await generateChartInsight(chartTitle, data);
      setInsight(result);
      setStatus(LoadingState.SUCCESS);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Service error';
      setError(msg);
      setStatus(LoadingState.ERROR);
    }
  };

  const errorDetails = getErrorDetails(error);
  const ErrorIcon = errorDetails.icon;

  return (
    <div className="mt-4 pt-4 border-t border-gray-100 dark:border-slate-700">
      <div className="flex items-center justify-end mb-3">
        {(status === LoadingState.IDLE || status === LoadingState.ERROR || status === LoadingState.SUCCESS) && (
          <button
            onClick={handleGenerate}
            className={`text-xs px-3 py-1.5 rounded-full font-bold transition-all border flex items-center gap-1.5 
              ${status === LoadingState.ERROR 
                ? 'bg-red-50 text-red-600 border-red-200' 
                : 'bg-indigo-50 text-indigo-700 border-indigo-200'
              }`}
          >
            {status === LoadingState.ERROR && <RefreshCw className="w-3 h-3" />}
            {status === LoadingState.SUCCESS ? 'Refresh Insight' : status === LoadingState.ERROR ? 'Retry' : 'AI Analysis'}
          </button>
        )}
      </div>

      {status === LoadingState.LOADING && (
        <div className="flex items-center gap-3 text-sm text-gray-500 bg-slate-50 dark:bg-slate-900/50 p-4 rounded-lg border border-dashed border-slate-200">
          <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
          Identifying patterns...
        </div>
      )}

      {status === LoadingState.ERROR && (
        <div className={`flex items-start gap-3 text-sm p-4 rounded-lg border ${errorDetails.color === 'red' ? 'text-red-800 bg-red-50' : 'text-amber-800 bg-amber-50'}`}>
          <ErrorIcon className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
             <p className="font-bold">{errorDetails.title}</p>
             <p className="text-xs mt-1">{errorDetails.tip}</p>
          </div>
        </div>
      )}

      {status === LoadingState.SUCCESS && (
        <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-gray-100 dark:border-slate-800 text-sm text-gray-700 dark:text-gray-300 leading-relaxed animate-in fade-in">
          <div className="whitespace-pre-line font-medium">{insight}</div>
          <div className="mt-4 pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center gap-1 text-[10px] text-gray-400 font-mono">
            <span className="bg-gray-200 dark:bg-slate-800 px-1 rounded uppercase">Verified</span>
            <span>GPT-5 Turbo Analysis</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default InsightPanel;
