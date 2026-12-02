import React from 'react';
import {Bus, RefreshCw, Wifi, WifiOff} from 'lucide-react';
import {UserRole} from '../types';
import {PWAInstallButton} from './PWAInstallButton';

interface HeaderProps {
  role: UserRole;
  isOnline: boolean;
  pendingCount: number;
  isSyncing: boolean;
  onSyncBadgeClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  role,
  isOnline,
  pendingCount,
  isSyncing,
  onSyncBadgeClick,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-[#233554] bg-[#0A192F]/95 backdrop-blur-md pt-safe">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2 sm:px-6 sm:py-2.5">
        {/* Brand Title */}
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#64FFDA]/35 bg-[#112240]">
            <Bus className="h-4 w-4 text-[#64FFDA]" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate font-display text-sm font-extrabold tracking-tight text-white sm:text-base">
              A&amp;B LINER INC. - Bus Maintenance
            </h1>
          </div>
        </div>

        {/* Status Cluster */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <PWAInstallButton variant="compact" />

          {/* Role Badge */}
          <span
            className={`inline-flex items-center rounded-md px-2 py-1 text-[11px] font-bold tracking-wide whitespace-nowrap shrink-0 ${
              role === 'ADMIN'
                ? 'border border-[#EF5350]/50 bg-[#EF5350]/20 text-[#FF8A80]'
                : 'border border-[#64FFDA]/40 bg-[#64FFDA]/15 text-[#64FFDA]'
            }`}
          >
            {role}
          </span>

          {/* Online / Offline Pill */}
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold whitespace-nowrap shrink-0 ${
              isOnline
                ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border border-amber-400/40 bg-amber-400/15 text-amber-300'
            }`}
          >
            {isOnline ? (
              <Wifi className="h-3 w-3 shrink-0" />
            ) : (
              <WifiOff className="h-3 w-3 shrink-0" />
            )}
            <span>{isOnline ? 'Online' : 'Offline'}</span>
          </span>

          {/* Pending Sync Counter Badge */}
          <button
            type="button"
            onClick={onSyncBadgeClick}
            title="View Sync & Queue"
            className={`inline-flex min-h-[30px] items-center gap-1 rounded-full px-2 py-1 text-[11px] font-bold tabular-nums transition whitespace-nowrap shrink-0 ${
              pendingCount > 0
                ? 'border border-amber-400/60 bg-amber-400/20 text-amber-200 hover:bg-amber-400/30'
                : 'border border-[#233554] bg-[#112240] text-[#8892B0] hover:text-white'
            }`}
          >
            <RefreshCw className={`h-3 w-3 shrink-0 ${isSyncing ? 'animate-spin text-[#64FFDA]' : ''}`} />
            <span className="hidden sm:inline">Pending Sync:</span>
            <span>{pendingCount}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
