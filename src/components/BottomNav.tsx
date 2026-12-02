import React from 'react';
import {CheckCircle2, History, RefreshCw, Wrench} from 'lucide-react';
import {ActiveTab} from '../types';

interface BottomNavProps {
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
  pendingCount: number;
}

const NAV_ITEMS: Array<{
  id: ActiveTab;
  label: string;
  Icon: React.FC<{className?: string}>;
}> = [
  {id: 'shop', label: 'Active Shop', Icon: Wrench},
  {id: 'idle', label: 'Idle / Repaired', Icon: CheckCircle2},
  {id: 'history', label: 'History', Icon: History},
  {id: 'sync', label: 'Sync & Setup', Icon: RefreshCw},
];

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onChangeTab,
  pendingCount,
}) => {
  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#233554] bg-[#0A192F]/95 backdrop-blur-md pb-safe"
    >
      <div className="mx-auto grid h-16 max-w-6xl grid-cols-4 items-center">
        {NAV_ITEMS.map(({id, label, Icon}) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChangeTab(id)}
              className={`relative flex h-full min-h-[44px] flex-col items-center justify-center gap-1 px-1 transition-colors ${
                isActive ? 'text-[#64FFDA]' : 'text-[#8892B0] hover:text-[#CCD6F6]'
              }`}
            >
              {isActive && (
                <span className="absolute top-0 h-0.5 w-10 rounded-b-full bg-[#64FFDA]" />
              )}
              <div className="relative">
                <Icon className="h-5 w-5" />
                {id === 'sync' && pendingCount > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-extrabold text-[#0A192F] tabular-nums">
                    {pendingCount}
                  </span>
                )}
              </div>
              <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
