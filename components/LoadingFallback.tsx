import React from 'react';
import { Loader2 } from 'lucide-react';

const LoadingFallback: React.FC = () => {
  return (
    <div className="flex flex-col items-center justify-center h-96 w-full animate-in fade-in duration-300">
      <div className="relative">
          <div className="absolute inset-0 bg-indigo-200 rounded-full blur-xl opacity-50 animate-pulse"></div>
          <Loader2 className="w-10 h-10 text-indigo-600 animate-spin relative z-10" />
      </div>
      <p className="mt-4 text-sm font-medium text-gray-500 dark:text-gray-400">Loading Dashboard Module...</p>
    </div>
  );
};

export default LoadingFallback;