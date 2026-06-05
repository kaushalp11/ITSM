
import React from 'react';
import { ShieldAlert, Check } from 'lucide-react';

interface Props {
  onClose: () => void;
}

const DisclaimerModal: React.FC<Props> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm transition-opacity animate-in fade-in duration-300">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-gray-100 dark:border-slate-800 transform transition-all animate-in slide-in-from-bottom-8 duration-500 scale-100">
        
        {/* Header Icon Area */}
        <div className="bg-gradient-to-br from-indigo-600 to-violet-700 p-6 flex flex-col items-center justify-center relative overflow-hidden">
            {/* Background decoration */}
            <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white to-transparent"></div>
            
            {/* Mastek Logo centered in a white circle */}
            <div className="relative z-10 bg-white p-4 rounded-full shadow-xl">
                <img 
                    src="./components/logo/logo.png" 
                    alt="Mastek" 
                    className="w-12 h-12 object-contain"
                    onError={(e) => {
                        // Fallback text if logo fails
                        e.currentTarget.style.display = 'none';
                        e.currentTarget.parentElement!.innerHTML = '<span class="text-xs font-bold text-indigo-800">MASTEK</span>';
                    }} 
                />
            </div>
        </div>
        
        {/* Content */}
        <div className="p-8 text-center space-y-5">
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Confidential Report</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Internal Analysis Only</p>
          </div>
          
          <div className="space-y-3 text-left">
            <div className="flex gap-3 items-start bg-indigo-50 dark:bg-indigo-900/30 p-3 rounded-lg border border-indigo-100 dark:border-indigo-800">
                <ShieldAlert className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                <p className="text-xs text-indigo-900 dark:text-indigo-200 leading-relaxed">
                   <strong>Company Confidential.</strong> This dashboard contains sensitive operational data. Do not distribute externally.
                </p>
            </div>

            <div className="flex gap-3 items-start bg-amber-50 dark:bg-amber-900/30 p-3 rounded-lg border border-amber-100 dark:border-amber-800">
                <div className="shrink-0 mt-1.5 w-1.5 h-1.5 bg-amber-500 rounded-full"></div>
                <p className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed font-medium">
                   AI insights generated on this platform are experimental. They may not be accurate and require human review before business decisions are made.
                </p>
            </div>
          </div>
          
          <button
            onClick={onClose}
            className="w-full mt-2 bg-gray-900 dark:bg-slate-800 hover:bg-gray-800 dark:hover:bg-slate-700 text-white font-semibold py-3.5 px-6 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 group shadow-lg hover:shadow-xl hover:-translate-y-0.5"
          >
            <span>I Acknowledge & Understand</span>
            <Check className="w-4 h-4 text-gray-400 group-hover:text-white transition-colors" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default DisclaimerModal;
