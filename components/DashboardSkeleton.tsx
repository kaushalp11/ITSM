
import React from 'react';

// Dashboard-shaped skeleton shown during the initial data fetch — communicates
// the page structure immediately instead of a bare centered spinner.
const Block: React.FC<{ className?: string }> = ({ className = '' }) => (
    <div className={`bg-gray-200/70 dark:bg-slate-700/50 rounded-2xl animate-pulse ${className}`} />
);

const DashboardSkeleton: React.FC = () => {
    return (
        <div className="space-y-6 max-w-[1600px] mx-auto pb-20" aria-hidden="true">
            {/* Filter bar */}
            <Block className="h-20 rounded-lg" />

            {/* Executive summary banner */}
            <Block className="h-28" />

            {/* 4 metric cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {Array.from({ length: 4 }).map((_, i) => (
                    <Block key={i} className="h-28" />
                ))}
            </div>

            {/* Chart rows */}
            <div className="grid grid-cols-1 gap-6">
                <Block className="h-80" />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Block className="h-72" />
                <Block className="h-72" />
            </div>
        </div>
    );
};

export default DashboardSkeleton;
