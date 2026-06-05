import React, { useState } from 'react';
import { 
  Layers, AlertTriangle, Clock, TrendingUp, Target, ShieldCheck, 
  ChevronLeft, ChevronRight, Users
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: any) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const menuItems = [
    { id: 'volume', name: 'Volume & Workload', icon: Layers },
    { id: 'sla', name: 'SLA Performance', icon: AlertTriangle },
    { id: 'efficiency', name: 'Efficiency', icon: Clock },
    { id: 'team', name: 'Team Performance', icon: Users },
    { id: 'trends', name: 'Trends', icon: TrendingUp },
    { id: 'planning', name: 'Planning & Forecast', icon: Target },
    { id: 'quality', name: 'Data Health', icon: ShieldCheck },
  ];

  const logoPath = "./components/logo/logo.png";

  return (
    <div 
      className={`h-screen bg-white dark:bg-slate-900 border-r border-gray-200 dark:border-slate-800 flex flex-col transition-all duration-300 z-50 shadow-xl ${collapsed ? 'w-20' : 'w-64'}`}
    >
      {/* Logo Area */}
      <div className="h-20 flex items-center justify-center px-4 border-b border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0 overflow-hidden">
        {collapsed ? (
           logoError ? (
             <div className="w-10 h-10 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold">M</div>
           ) : (
             <img 
               src={logoPath} 
               alt="M" 
               className="w-10 h-10 object-contain"
               onError={() => setLogoError(true)} 
             />
           )
        ) : (
           <div className="flex flex-col items-center animate-in fade-in duration-300 w-full">
             {!logoError ? (
               <img 
                 src={logoPath} 
                 alt="Mastek" 
                 className="h-10 w-auto object-contain mb-1"
                 onError={() => setLogoError(true)} 
               />
             ) : (
               <div className="text-xl font-black text-indigo-900 dark:text-white tracking-tighter">MASTEK</div>
             )}
             <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">
               Ops Analytics
             </span>
           </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto py-6 px-3 space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`
                w-full flex items-center px-3 py-3 rounded-lg transition-all duration-200 group
                ${isActive 
                  ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 shadow-sm' 
                  : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-gray-200'
                }
              `}
              title={collapsed ? item.name : ''}
            >
              <Icon className={`w-5 h-5 shrink-0 transition-colors ${isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-400 dark:text-slate-500 group-hover:text-gray-600 dark:group-hover:text-gray-300'} ${collapsed ? 'mx-auto' : ''}`} />
              {!collapsed && (
                <span className="ml-3 font-medium text-sm whitespace-nowrap">
                  {item.name}
                </span>
              )}
              {isActive && !collapsed && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400" />
              )}
            </button>
          );
        })}
      </div>

      {/* Footer Text */}
      {!collapsed && (
        <div className="px-4 pb-4">
            <p className="text-[10px] text-center text-gray-400 dark:text-gray-600 leading-tight">
                Mastek Confidential. Report generated for internal analysis purposes only.
            </p>
        </div>
      )}

      {/* Collapse Toggle */}
      <div className="p-4 border-t border-gray-100 dark:border-slate-800">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="w-full flex items-center justify-center p-2 rounded-lg text-gray-400 dark:text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-800 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
        >
          {collapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
        </button>
      </div>
    </div>
  );
};

export default Sidebar;