
import React, { useState, useEffect } from 'react';
import { Sparkles, Loader2, Quote } from 'lucide-react';
import { generateExecutiveSummary } from '../services/azureService';

interface Props {
  tabName: string;
  metrics: any;
}

const ExecutiveSummary: React.FC<Props> = ({ tabName, metrics }) => {
  const [summary, setSummary] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;
    const fetchSummary = async () => {
      setIsLoading(true);
      setError(false);
      try {
        const result = await generateExecutiveSummary(tabName, metrics);
        if (isMounted) setSummary(result);
      } catch (err) {
        if (isMounted) setError(true);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };
    fetchSummary();
    return () => { isMounted = false; };
  }, [tabName, JSON.stringify(metrics)]);

  return (
    <div className="relative overflow-hidden rounded-2xl p-6 mb-8 shadow-sm border border-indigo-100 dark:border-slate-800 bg-gradient-to-r from-indigo-50/50 via-white to-white dark:from-slate-900 dark:to-slate-900">
      <div className="absolute top-0 right-0 p-4 opacity-[0.03]">
        <Quote className="w-24 h-24 text-indigo-600" />
      </div>
      <div className="relative z-10 flex flex-col md:flex-row gap-8 items-start">
        <div className="md:w-1/4 shrink-0 md:border-r border-indigo-100 dark:border-slate-800 md:pr-8">
           <h2 className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest mb-2">
             Executive Analysis
           </h2>
           <p className="text-2xl font-black text-gray-900 dark:text-white tracking-tight leading-none">{tabName}</p>
           <div className="mt-4 flex items-center gap-2 text-xs text-gray-400 font-bold">
             <Sparkles className="w-3 h-3 text-indigo-400" />
             <span>GPT-5 Synthesized</span>
           </div>
        </div>
        <div className="flex-1">
          {isLoading ? (
            <div className="flex flex-col gap-3 animate-pulse">
               <div className="h-4 bg-indigo-50 dark:bg-slate-800 rounded w-3/4"></div>
               <div className="h-4 bg-indigo-50 dark:bg-slate-800 rounded w-full"></div>
               <div className="h-4 bg-indigo-50 dark:bg-slate-800 rounded w-2/3"></div>
            </div>
          ) : error ? (
            <p className="text-sm text-gray-400 italic font-medium">Strategic narrative temporarily unavailable.</p>
          ) : (
            <div className="max-w-none">
              <p className="text-gray-700 dark:text-gray-300 text-lg leading-relaxed font-semibold italic">
                "{summary}"
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ExecutiveSummary;
