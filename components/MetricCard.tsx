
import React, { useEffect, useState } from 'react';
import { LucideIcon, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { ChartInfoTooltip } from './CustomTooltip';

interface MetricCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  color: 'blue' | 'green' | 'red' | 'purple' | 'amber' | 'indigo' | 'emerald' | 'slate';
  subtext?: string;
  onClick?: () => void;
  tooltip?: string;
  // Period-over-period delta chip. `delta` is a signed number; null/undefined hides the chip.
  delta?: number | null;
  deltaLabel?: string;            // e.g. "vs 2025"
  deltaUnit?: '%' | 'pts';        // '%' = relative change, 'pts' = absolute percentage points. Default '%'.
  deltaGoodWhen?: 'up' | 'down' | 'neutral'; // which direction is "good" (controls color). Default 'up'.
}

const colorMap = {
  blue: 'bg-blue-50/80 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border-blue-100 dark:border-blue-900/50',
  green: 'bg-green-50/80 dark:bg-green-900/20 text-green-600 dark:text-green-400 border-green-100 dark:border-green-900/50',
  red: 'bg-red-50/80 dark:bg-red-900/20 text-red-600 dark:text-red-400 border-red-100 dark:border-red-900/50',
  purple: 'bg-purple-50/80 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 border-purple-100 dark:border-purple-900/50',
  amber: 'bg-amber-50/80 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-900/50',
  indigo: 'bg-indigo-50/80 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 border-indigo-100 dark:border-indigo-900/50',
  emerald: 'bg-emerald-50/80 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/50',
  slate: 'bg-slate-50/80 dark:bg-slate-700/50 text-slate-600 dark:text-slate-300 border-slate-100 dark:border-slate-600/50',
};

const MetricCard: React.FC<MetricCardProps> = ({
  label, value, icon: Icon, color, subtext, onClick, tooltip,
  delta, deltaLabel, deltaUnit = '%', deltaGoodWhen = 'up',
}) => {
  const colorClasses = colorMap[color] || colorMap.slate;
  const textColorClass = colorClasses.split(' ').find(c => c.startsWith('text-')) || 'text-gray-900';

  // Delta chip rendering. Near-zero (<0.05) shows a neutral "flat" indicator.
  const hasDelta = typeof delta === 'number' && Number.isFinite(delta);
  let deltaNode: React.ReactNode = null;
  if (hasDelta) {
    const d = delta as number;
    const isFlat = Math.abs(d) < 0.05;
    const DeltaIcon = isFlat ? Minus : d > 0 ? TrendingUp : TrendingDown;
    const goodDirection =
      deltaGoodWhen === 'neutral' ? null
      : (d > 0 && deltaGoodWhen === 'up') || (d < 0 && deltaGoodWhen === 'down');
    const chipColor =
      isFlat || goodDirection === null ? 'text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-slate-700/60'
      : goodDirection ? 'text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-900/30'
      : 'text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-900/30';
    const formatted = `${d > 0 ? '+' : ''}${d.toFixed(1)}${deltaUnit === 'pts' ? ' pts' : '%'}`;
    deltaNode = (
      <div className="flex items-center gap-1.5 mt-2">
        <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-bold ${chipColor}`}>
          <DeltaIcon className="w-3 h-3" />
          {formatted}
        </span>
        {deltaLabel && <span className="text-[10px] text-gray-400 dark:text-gray-500 font-medium">{deltaLabel}</span>}
      </div>
    );
  }
  
  const [displayValue, setDisplayValue] = useState(0);
  const isNumber = typeof value === 'number';

  useEffect(() => {
      if (!isNumber) return;
      const end = value as number;
      const start = 0;

      // Respect reduced-motion, and skip the animation when the page is backgrounded
      // (requestAnimationFrame is throttled when hidden, which would otherwise leave
      // the card stuck at 0). In those cases jump straight to the final value.
      const prefersReduced = typeof window !== 'undefined'
          && typeof window.matchMedia === 'function'
          && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced || (typeof document !== 'undefined' && document.hidden) || start === end) {
          setDisplayValue(end);
          return;
      }

      const duration = 1000;
      const startTime = performance.now();
      let rafId = 0;

      const animate = (currentTime: number) => {
          const elapsed = currentTime - startTime;
          const progress = Math.min(elapsed / duration, 1);
          const ease = 1 - Math.pow(1 - progress, 4);
          setDisplayValue(start + (end - start) * ease);
          if (progress < 1) rafId = requestAnimationFrame(animate);
      };
      rafId = requestAnimationFrame(animate);

      // Safety net: guarantee the final value lands even if rAF is throttled/never
      // completes (e.g. inactive tab). Also cancel the loop on unmount to avoid leaks.
      const safety = setTimeout(() => setDisplayValue(end), duration + 150);
      return () => { cancelAnimationFrame(rafId); clearTimeout(safety); };
  }, [value, isNumber]);

  const formattedValue = isNumber ? Math.round(displayValue).toLocaleString() : value;

  return (
    <div 
      className={`
        bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm p-5 rounded-2xl shadow-sm border border-white/40 dark:border-slate-700
        flex items-start justify-between 
        transition-all duration-300 hover:shadow-lg hover:-translate-y-1 hover:border-indigo-100 dark:hover:border-indigo-900/50
        ${onClick ? 'cursor-pointer active:scale-95' : ''}
      `}
      onClick={onClick}
    >
      <div>
        <div className="flex items-center gap-1 mb-1.5">
            <p className="text-[11px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">{label}</p>
            {tooltip && <ChartInfoTooltip content={tooltip} />}
        </div>
        <h3 className={`text-3xl font-bold font-mono tracking-tight ${color === 'slate' ? 'text-gray-900 dark:text-white' : textColorClass.replace('dark:text-slate-300', 'dark:text-white')}`}>
            {formattedValue}
        </h3>
        {subtext && <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 font-medium">{subtext}</p>}
        {deltaNode}
      </div>
      <div className={`p-3.5 rounded-xl shadow-inner ${colorClasses}`}>
        <Icon className="w-6 h-6" />
      </div>
    </div>
  );
};

export default MetricCard;
