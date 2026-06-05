
import React from 'react';
import { FilterOptions, FilterState, TimeDimension } from '../types';
import { Filter, X, Trash2 } from 'lucide-react';
import MultiSelect from './MultiSelect';

interface Props {
  options: FilterOptions;
  filters: FilterState;
  onFilterChange: (newFilters: Partial<FilterState>) => void;
  onClear?: () => void;
  title?: string;
  compact?: boolean;
}

const FilterBar: React.FC<Props> = ({ options, filters, onFilterChange, onClear, title, compact = false }) => {
  
  const isCustom = filters.timeDimension === 'Custom';
  const customActive = isCustom && (!!filters.dateFrom || !!filters.dateTo) ? 1 : 0;

  const activeCount =
    filters.timeValues.length +
    customActive +
    filters.regions.length +
    filters.accounts.length;

  // Dynamically determine options for the 2nd dropdown based on 1st dropdown
  let timeOptions: string[] = [];
  let timeLabel = "Time Values";
  
  switch (filters.timeDimension) {
      case 'Year':
          timeOptions = options.years;
          timeLabel = "Select Years";
          break;
      case 'Quarter':
          timeOptions = options.quarters;
          timeLabel = "Select Quarters";
          break;
      case 'Month':
          timeOptions = options.months;
          timeLabel = "Select Months";
          break;
      case 'Week':
          timeOptions = options.weeks;
          timeLabel = "Select Weeks";
          break;
  }

  return (
    <div className={`bg-white border border-gray-200 rounded-lg ${compact ? 'p-3 text-xs' : 'p-4 shadow-sm mb-6'}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 text-gray-700 font-semibold">
          <Filter className={compact ? "w-3 h-3" : "w-4 h-4"} />
          <span>{title || 'Filters'}</span>
          {activeCount > 0 && (
              <span className="bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full text-xs">
                  {activeCount} active
              </span>
          )}
        </div>
        {onClear && activeCount > 0 && (
            <button 
                onClick={onClear} 
                className="flex items-center gap-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-100 px-3 py-1.5 rounded-md text-xs font-medium transition-colors"
            >
                <Trash2 className="w-3.5 h-3.5" /> 
                Clear All Filters
            </button>
        )}
      </div>
      
      <div className={`grid gap-3 ${compact ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4'}`}>
        
        {/* 1. Time Dimension Selector (Single Select) */}
        <div className="relative">
            <label className="block text-[10px] font-medium text-gray-500 uppercase mb-1 ml-1">Time By</label>
            <select
              value={filters.timeDimension}
              onChange={(e) => onFilterChange({ timeDimension: e.target.value as TimeDimension, timeValues: [] })} // Reset values on dim change
              className="block w-full pl-3 pr-8 py-2 text-sm text-gray-900 bg-gray-50 border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 hover:bg-gray-100 transition-colors"
            >
              <option value="Year">Year</option>
              <option value="Quarter">Quarter</option>
              <option value="Month">Month</option>
              <option value="Week">Week</option>
              <option value="Custom">Custom Range</option>
            </select>
        </div>

        {/* 2. Time Values (Multi Select) OR Custom date range */}
        {isCustom ? (
            <div className="grid grid-cols-2 gap-2">
                <div>
                    <label className="block text-[10px] font-medium text-gray-500 uppercase mb-1 ml-1">From</label>
                    <input
                        type="date"
                        value={filters.dateFrom || ''}
                        max={filters.dateTo || undefined}
                        onChange={(e) => onFilterChange({ dateFrom: e.target.value || undefined })}
                        className="block w-full pl-2 pr-1 py-2 text-sm text-gray-900 bg-gray-50 border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 hover:bg-gray-100 transition-colors"
                    />
                </div>
                <div>
                    <label className="block text-[10px] font-medium text-gray-500 uppercase mb-1 ml-1">To</label>
                    <input
                        type="date"
                        value={filters.dateTo || ''}
                        min={filters.dateFrom || undefined}
                        onChange={(e) => onFilterChange({ dateTo: e.target.value || undefined })}
                        className="block w-full pl-2 pr-1 py-2 text-sm text-gray-900 bg-gray-50 border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 hover:bg-gray-100 transition-colors"
                    />
                </div>
            </div>
        ) : (
            <MultiSelect
                label={timeLabel}
                options={timeOptions}
                selectedValues={filters.timeValues}
                onChange={(vals) => onFilterChange({ timeValues: vals })}
            />
        )}

        {/* 3. Region (Multi Select) */}
        <MultiSelect 
            label="Regions"
            options={options.regions}
            selectedValues={filters.regions}
            onChange={(vals) => onFilterChange({ regions: vals })}
        />

        {/* 4. Account (Multi Select) */}
        <MultiSelect 
            label="Accounts"
            options={options.accounts}
            selectedValues={filters.accounts}
            onChange={(vals) => onFilterChange({ accounts: vals })}
        />
      </div>
    </div>
  );
};

export default FilterBar;
