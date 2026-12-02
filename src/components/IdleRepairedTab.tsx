import React, {useMemo, useState} from 'react';
import {CheckCircle2, Search, X} from 'lucide-react';
import {IdleBusItem} from '../types';

interface IdleRepairedTabProps {
  idleBuses: IdleBusItem[];
  isLoading: boolean;
}

export const IdleRepairedTab: React.FC<IdleRepairedTabProps> = ({
  idleBuses,
  isLoading,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return idleBuses;
    return idleBuses.filter(
      (b) =>
        b.busNo.toLowerCase().includes(q) ||
        b.lastRemarks.toLowerCase().includes(q) ||
        b.lastDateRepaired.includes(q)
    );
  }, [idleBuses, searchQuery]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-white">
            Idle / Repaired Buses
          </h2>
          <p className="text-xs text-[#8892B0]">
            Latest repair record per bus (excludes buses currently in Active Maintenance)
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4a4a4a]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search bus no. or remarks..."
            className="min-h-[48px] w-full rounded-xl border border-[#233554] bg-[#FFF9C4] pl-10 pr-10 text-sm font-semibold text-[#1a1a1a] placeholder:font-normal placeholder:text-[#5c5c5c] focus:border-[#64FFDA] focus:outline-none focus:ring-2 focus:ring-[#64FFDA]/40"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-1 top-1/2 flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center text-[#4a4a4a] hover:text-[#1a1a1a]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {isLoading && idleBuses.length === 0 ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-2xl border border-[#233554] bg-[#112240]/70 p-4"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#233554] bg-[#112240] p-8 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-[#64FFDA]/60" />
          <h3 className="mt-3 font-display text-base font-bold text-white">
            {searchQuery ? 'No matching idle buses' : 'No Idle / Repaired Records'}
          </h3>
          <p className="mt-1 text-sm text-[#8892B0]">
            {searchQuery
              ? 'Try another bus number or clear your search.'
              : 'Completed bus repairs will appear here once marked repaired.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((bus) => (
            <article
              key={bus.busNo}
              className="flex flex-col justify-between rounded-2xl border border-[#233554] bg-[#112240] p-4 shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="font-mono-tabular text-xl font-extrabold text-white">
                    Bus {bus.busNo}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-300 whitespace-nowrap">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Repaired / Idle</span>
                  </span>
                </div>

                <p className="mt-1 font-mono-tabular text-xs text-[#8892B0]">
                  Last Date Repaired: {bus.lastDateRepaired || 'N/A'}
                </p>
              </div>

              <div className="mt-3 rounded-xl border border-[#1E3A5F] bg-[#0A192F]/80 p-3">
                <p className="text-[11px] font-semibold text-[#8892B0]">Last Remarks</p>
                <p className="mt-1 text-sm text-[#E6F1FF]">
                  {bus.lastRemarks || 'No remarks recorded'}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
