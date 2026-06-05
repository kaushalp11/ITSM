
import React from 'react';
import { FileText, Sparkles, X, Loader2 } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (withAI: boolean) => void;
  isProcessing: boolean;
  progress?: string;
}

const ExportModal: React.FC<Props> = ({ isOpen, onClose, onConfirm, isProcessing, progress }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-gray-100 dark:border-slate-800 transform transition-all scale-100">
        
        <div className="p-6 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">Export Report</h3>
            {!isProcessing && (
                <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                    <X className="w-5 h-5" />
                </button>
            )}
        </div>

        <div className="p-6 space-y-4">
            {isProcessing ? (
                <div className="flex flex-col items-center justify-center py-8 space-y-4">
                    <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
                    <div className="text-center">
                        <p className="text-lg font-semibold text-gray-800 dark:text-gray-200">Generating Report</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{progress || 'Initializing...'}</p>
                    </div>
                </div>
            ) : (
                <>
                    <p className="text-sm text-gray-600 dark:text-gray-300">
                        Select how you would like to generate your Word document.
                    </p>

                    <button 
                        onClick={() => onConfirm(false)}
                        className="w-full flex items-center gap-4 p-4 rounded-xl border border-gray-200 dark:border-slate-700 hover:border-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-all group text-left"
                    >
                        <div className="bg-gray-100 dark:bg-slate-800 p-3 rounded-lg group-hover:bg-white dark:group-hover:bg-slate-700">
                            <FileText className="w-6 h-6 text-gray-600 dark:text-gray-300 group-hover:text-indigo-600" />
                        </div>
                        <div>
                            <h4 className="font-bold text-gray-800 dark:text-white">Standard Report</h4>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Contains all charts and metrics from every dashboard tab.</p>
                        </div>
                    </button>

                    <button 
                        onClick={() => onConfirm(true)}
                        className="w-full flex items-center gap-4 p-4 rounded-xl border border-purple-200 dark:border-purple-900/50 bg-purple-50/50 dark:bg-purple-900/10 hover:bg-purple-50 dark:hover:bg-purple-900/30 hover:border-purple-500 transition-all group text-left relative overflow-hidden"
                    >
                         <div className="absolute top-0 right-0 p-2 opacity-10">
                            <Sparkles className="w-24 h-24 text-purple-600" />
                        </div>
                        <div className="bg-white dark:bg-slate-800 p-3 rounded-lg shadow-sm">
                            <Sparkles className="w-6 h-6 text-purple-600" />
                        </div>
                        <div className="relative z-10">
                            <h4 className="font-bold text-gray-800 dark:text-white">Report with AI Insights</h4>
                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">
                                Generates deeper analysis and findings for <span className="font-bold">every chart</span> using AI.
                            </p>
                        </div>
                    </button>
                </>
            )}
        </div>
      </div>
    </div>
  );
};

export default ExportModal;
