
import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check, X, Search } from 'lucide-react';

interface MultiSelectProps {
  label: string;
  options: string[];
  selectedValues: string[];
  onChange: (values: string[]) => void;
}

const MultiSelect: React.FC<MultiSelectProps> = ({ label, options, selectedValues, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Close on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Reset search when closed
  useEffect(() => {
    if (!isOpen) {
      setSearchTerm('');
    } else {
      // Focus input when opened
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    }
  }, [isOpen]);

  const toggleOption = (option: string) => {
    if (selectedValues.includes(option)) {
      onChange(selectedValues.filter(v => v !== option));
    } else {
      onChange([...selectedValues, option]);
    }
  };

  const clearSelection = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange([]);
  };

  const selectAll = () => {
      // Only select visible options if searching, otherwise all
      if (searchTerm) {
          const visible = options.filter(opt => opt.toLowerCase().includes(searchTerm.toLowerCase()));
          // Merge visible with existing selected to avoid deselecting hidden items
          const newSelection = Array.from(new Set([...selectedValues, ...visible]));
          onChange(newSelection);
      } else {
          onChange(options);
      }
  };

  const displayValue = selectedValues.length === 0 
    ? 'All' 
    : selectedValues.length === options.length 
        ? 'All Selected'
        : `${selectedValues.length} selected`;

  const filteredOptions = options.filter(opt => 
      opt.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="relative" ref={containerRef}>
      <label className="block text-[10px] font-medium text-gray-500 uppercase mb-1 ml-1">{label}</label>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="relative w-full bg-gray-50 border border-gray-200 rounded-md py-2 pl-3 pr-8 text-left cursor-pointer focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm hover:bg-gray-100 transition-colors flex items-center justify-between"
      >
        <span className="block truncate text-gray-700">{displayValue}</span>
        <div className="flex items-center">
            {selectedValues.length > 0 && (
                <div 
                    onClick={clearSelection}
                    className="mr-1 p-0.5 hover:bg-gray-200 rounded-full text-gray-400 hover:text-gray-600 transition-colors"
                >
                    <X className="w-3 h-3" />
                </div>
            )}
            <ChevronDown className="h-4 w-4 text-gray-400" />
        </div>
      </button>

      {isOpen && (
        <div className="absolute z-20 mt-1 w-full bg-white shadow-lg max-h-80 rounded-md text-base ring-1 ring-black ring-opacity-5 overflow-hidden focus:outline-none sm:text-sm flex flex-col">
           
           {/* Search Input */}
           <div className="p-2 border-b border-gray-100 bg-gray-50/50 sticky top-0 z-10">
               <div className="relative">
                   <Search className="absolute left-2 top-2 h-3.5 w-3.5 text-gray-400" />
                   <input
                       ref={searchInputRef}
                       type="text"
                       className="w-full pl-8 pr-2 py-1 text-xs border border-gray-200 rounded-md focus:outline-none focus:border-indigo-500 bg-white"
                       placeholder={`Search ${label}...`}
                       value={searchTerm}
                       onChange={(e) => setSearchTerm(e.target.value)}
                       onClick={(e) => e.stopPropagation()} 
                   />
               </div>
           </div>

           {/* Actions */}
           <div className="px-3 py-2 border-b border-gray-100 flex justify-between bg-white shrink-0">
               <button onClick={selectAll} className="text-xs text-indigo-600 hover:text-indigo-800 font-medium">
                   {searchTerm ? 'Select Matches' : 'Select All'}
               </button>
               <button onClick={() => onChange([])} className="text-xs text-gray-500 hover:text-gray-700">Clear</button>
           </div>

           {/* Options List */}
           <div className="overflow-y-auto max-h-60">
              {filteredOptions.length > 0 ? (
                  filteredOptions.map((option) => {
                    const isSelected = selectedValues.includes(option);
                    return (
                      <div
                        key={option}
                        className={`cursor-pointer select-none relative py-2 pl-3 pr-9 hover:bg-indigo-50 transition-colors ${isSelected ? 'bg-indigo-50/50' : ''}`}
                        onClick={() => toggleOption(option)}
                      >
                        <span className={`block truncate ${isSelected ? 'font-semibold text-indigo-900' : 'font-normal text-gray-900'}`}>
                          {option}
                        </span>
                        {isSelected && (
                          <span className="absolute inset-y-0 right-0 flex items-center pr-4 text-indigo-600">
                            <Check className="h-4 w-4" aria-hidden="true" />
                          </span>
                        )}
                      </div>
                    );
                  })
              ) : (
                  <div className="py-3 px-3 text-center text-gray-400 italic text-xs">No matching options</div>
              )}
           </div>
        </div>
      )}
    </div>
  );
};

export default MultiSelect;
