import React, {useMemo, useState} from 'react';
import {Calendar, Clock, History, Search, X} from 'lucide-react';
import {HistoryItem} from '../types';

interface HistoryTabProps {
  history: HistoryItem[];
  isLoading: boolean;
}

export const HistoryTab: React.FC<HistoryTabProps> = ({history, isLoading}) => {
  const [busFilter, setBusFilter] = useState('');

  const filteredHistory = useMemo(() => {
    const q = busFilter.trim().toLowerCase();
    if (!q) return history;
    return history.filter(
      (item) =>
        item.busNo.toLowerCase().includes(q) ||
        item.remarks.toLowerCase().includes(q) ||
        item.dateEntered.includes(q) ||
        item.dateRepaired.includes(q)
    );
  }, [history, busFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-white">
            Maintenance History
          </h2>
          <p className="text-xs text-[#8892B0]">
            Showing {filteredHistory.length} of {history.length} completed repair records
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4a4a4a]" />
          <input
            type="search"
            value={busFilter}
            onChange={(e) => setBusFilter(e.target.value)}
            placeholder="Filter by Bus No. or details..."
            className="min-h-[48px] w-full rounded-xl border border-[#233554] bg-[#FFF9C4] pl-10 pr-10 text-sm font-semibold text-[#1a1a1a] placeholder:font-normal placeholder:text-[#5c5c5c] focus:border-[#64FFDA] focus:outline-none focus:ring-2 focus:ring-[#64FFDA]/40"
          />
          {busFilter && (
            <button
              type="button"
              onClick={() => setBusFilter('')}
              aria-label="Clear filter"
              className="absolute right-1 top-1/2 flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center text-[#4a4a4a] hover:text-[#1a1a1a]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {isLoading && history.length === 0 ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-36 animate-pulse rounded-2xl border border-[#233554] bg-[#112240]/70 p-4"
            />
          ))}
        </div>
      ) : filteredHistory.length === 0 ? (
        <div className="rounded-2xl border border-[#233554] bg-[#112240] p-8 text-center">
          <History className="mx-auto h-10 w-10 text-[#64FFDA]/60" />
          <h3 className="mt-3 font-display text-base font-bold text-white">
            {busFilter ? 'No matching history records' : 'No Repair History Yet'}
          </h3>
          <p className="mt-1 text-sm text-[#8892B0]">
            {busFilter
              ? 'Try searching for a different Bus No.'
              : 'Completed maintenance jobs will be archived here.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filteredHistory.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-[#233554] bg-[#112240] p-4 shadow-md"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono-tabular text-xl font-extrabold text-white">
                    Bus {item.busNo}
                  </span>
                  {item.isPendingSync && (
                    <span className="rounded-md border border-amber-400/50 bg-amber-400/15 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                      Pending Sync
                    </span>
                  )}
                </div>

                <span className="inline-flex items-center gap-1 rounded-full border border-[#64FFDA]/40 bg-[#64FFDA]/10 px-2.5 py-1 font-mono-tabular text-xs font-bold text-[#64FFDA]">
                  <Clock className="h-3.5 w-3.5" />
                  <span>
                    {item.totalDays} {item.totalDays === 1 ? 'day' : 'days'}
                  </span>
                </span>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono-tabular text-xs text-[#CCD6F6]">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-[#8892B0]" />
                  <span>In: {item.dateEntered}</span>
                </span>
                <span className="inline-flex items-center gap-1 text-emerald-300">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Repaired: {item.dateRepaired}</span>
                </span>
              </div>

              <div className="mt-3 rounded-xl border border-[#1E3A5F] bg-[#0A192F]/80 p-3">
                <p className="text-[11px] font-semibold text-[#8892B0]">Remarks</p>
                <p className="mt-1 text-sm text-[#E6F1FF]">
                  {item.remarks || 'No remarks recorded'}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
