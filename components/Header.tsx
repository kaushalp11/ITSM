
import React from 'react';
import { Search, Printer, FileSpreadsheet, Loader2, Upload, Sun, Moon, Sparkles, ShieldAlert } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.tsx';

interface HeaderProps {
  fileName: string | null;
  rowCount: number;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  handlePrint: () => void;
  isGeneratingReport: boolean;
  handleFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onOpenAISummary: () => void;
  onOpenWatchlist: () => void;
  watchlistCount: number;
}

const Header: React.FC<HeaderProps> = ({ 
  fileName, 
  rowCount, 
  searchQuery, 
  setSearchQuery, 
  handlePrint, 
  isGeneratingReport,
  handleFileUpload,
  onOpenAISummary,
  onOpenWatchlist,
  watchlistCount
}) => {
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-40 w-full transition-all duration-200">
        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-white/20 dark:border-slate-800 shadow-sm px-6 h-16 flex items-center justify-between">
            {/* Left: Breadcrumbs or Status */}
            <div className="flex items-center gap-4">
                {fileName ? (
                    <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300 bg-white/50 dark:bg-slate-800/50 px-3 py-1.5 rounded-full border border-gray-200/50 dark:border-slate-700 shadow-sm backdrop-blur-sm">
                        <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
                        <span className="font-medium">{fileName}</span>
                        <span className="h-4 w-px bg-gray-300 dark:bg-slate-600 mx-1"></span>
                        <span className="font-mono text-xs">{rowCount.toLocaleString()} rows</span>
                    </div>
                ) : (
                   <span className="text-gray-400 dark:text-gray-500 text-sm font-medium">No Data Loaded</span>
                )}
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-3">
                {/* Search */}
                {rowCount > 0 && (
                    <div className="relative group">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <Search className="h-4 w-4 text-gray-400 dark:text-gray-500 group-focus-within:text-indigo-500 transition-colors" />
                        </div>
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="block w-64 pl-10 pr-3 py-1.5 border border-gray-200 dark:border-slate-700 rounded-full leading-5 bg-white/50 dark:bg-slate-800/50 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 sm:text-sm transition-all shadow-sm"
                            placeholder="Search tickets, accounts..."
                        />
                    </div>
                )}

                <button
                    onClick={toggleTheme}
                    className="p-2 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
                    title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
                >
                    {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
                </button>

                {/* Upload Action */}
                 <label className="cursor-pointer p-2 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 hover:text-indigo-600 transition-colors" title="Upload New File">
                    <Upload className="w-5 h-5" />
                    <input type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleFileUpload} />
                </label>
                
                {rowCount > 0 && (
                  <>
                     {/* Risk Watchlist */}
                     <button
                        onClick={onOpenWatchlist}
                        className="relative p-2 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 hover:text-amber-600 transition-colors"
                        title="Risk Watchlist"
                     >
                        <ShieldAlert className="w-5 h-5" />
                        {watchlistCount > 0 && (
                            <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                                {watchlistCount > 99 ? '99+' : watchlistCount}
                            </span>
                        )}
                     </button>

                     <div className="h-6 w-px bg-gray-200 dark:bg-slate-700 mx-1"></div>

                     {/* AI Summary Button */}
                     <button
                        onClick={onOpenAISummary}
                        className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white text-sm font-medium px-4 py-1.5 rounded-full shadow-md shadow-purple-200/50 dark:shadow-none hover:shadow-lg transition-all"
                     >
                        <Sparkles className="w-4 h-4" />
                        <span>AI Summary</span>
                     </button>

                    {/* Print Action */}
                    <button
                        onClick={handlePrint}
                        disabled={isGeneratingReport}
                        className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-1.5 rounded-full shadow-md shadow-indigo-200/50 dark:shadow-none hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-wait"
                    >
                        {isGeneratingReport ? <Loader2 className="w-4 h-4 animate-spin" /> : <Printer className="w-4 h-4" />}
                        <span>Export Report</span>
                    </button>
                  </>
                )}
            </div>
        </div>
    </header>
  );
};

export default Header;
