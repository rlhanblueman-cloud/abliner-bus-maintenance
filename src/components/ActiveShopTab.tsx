import React, {useMemo, useState} from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  PlusCircle,
  Search,
  Wrench,
} from 'lucide-react';
import {
  MaintenanceData,
  MaintenanceItem,
  SaveMaintenancePayload,
  UserRole,
} from '../types';
import {
  computeDaysInRepair,
  getDaysBadgeMeta,
  getTodayYMD,
} from '../lib/constants';
import {ConfirmModal} from './ConfirmModal';

interface ActiveShopTabProps {
  role: UserRole;
  maintenanceData: MaintenanceData;
  allKnownBuses: string[];
  isLoading: boolean;
  onAddMaintenance: (payload: SaveMaintenancePayload) => Promise<void>;
  onMarkRepaired: (item: MaintenanceItem) => Promise<void>;
}

export const ActiveShopTab: React.FC<ActiveShopTabProps> = ({
  role,
  maintenanceData,
  allKnownBuses,
  isLoading,
  onAddMaintenance,
  onMarkRepaired,
}) => {
  const [dateEntered, setDateEntered] = useState<string>(getTodayYMD());
  const [busNo, setBusNo] = useState<string>('');
  const [remarks, setRemarks] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [shopFilter, setShopFilter] = useState('');
  const [confirmItem, setConfirmItem] = useState<MaintenanceItem | null>(null);
  const [isConfirmingRepair, setIsConfirmingRepair] = useState(false);

  const isAdmin = role === 'ADMIN';

  const activeBusSet = useMemo(
    () => new Set(maintenanceData.maintenance.map((m) => m.busNo.toUpperCase())),
    [maintenanceData.maintenance]
  );

  const filteredBusChips = useMemo(() => {
    const q = busNo.trim().toLowerCase();
    const matches = q
      ? allKnownBuses.filter((b) => b.toLowerCase().includes(q))
      : allKnownBuses;
    return matches.slice(0, 16);
  }, [allKnownBuses, busNo]);

  const filteredMaintenance = useMemo(() => {
    const q = shopFilter.trim().toLowerCase();
    if (!q) return maintenanceData.maintenance;
    return maintenanceData.maintenance.filter(
      (item) =>
        item.busNo.toLowerCase().includes(q) ||
        item.remarks.toLowerCase().includes(q) ||
        item.date.includes(q)
    );
  }, [maintenanceData.maintenance, shopFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setFormError(null);
    setFormSuccess(null);

    const cleanBus = busNo.trim();
    const cleanRemarks = remarks.trim();
    if (!dateEntered) {
      setFormError('Please select a date entered.');
      return;
    }
    if (!cleanBus) {
      setFormError('Please enter or select a Bus No.');
      return;
    }
    if (!cleanRemarks) {
      setFormError('Please enter repair remarks or details.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onAddMaintenance({
        date: dateEntered,
        busNo: cleanBus,
        remarks: cleanRemarks,
      });
      setBusNo('');
      setRemarks('');
      setDateEntered(getTodayYMD());
      setFormSuccess(`Bus ${cleanBus} added to Active Maintenance.`);
      setTimeout(() => setFormSuccess(null), 3500);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save record.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmRepair = async () => {
    if (!confirmItem || !isAdmin) return;
    setIsConfirmingRepair(true);
    try {
      await onMarkRepaired(confirmItem);
      setConfirmItem(null);
    } finally {
      setIsConfirmingRepair(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Guest Mode Banner */}
      {!isAdmin && (
        <div className="flex items-center gap-3 rounded-2xl border border-[#64FFDA]/40 bg-[#64FFDA]/10 px-4 py-3 text-sm font-semibold text-[#64FFDA]">
          <Eye className="h-5 w-5 shrink-0" />
          <div>
            <span>View-only Guest Mode</span>
            <p className="text-xs font-normal text-[#CCD6F6]">
              Editing, adding buses, and marking repairs are disabled for Guest accounts.
            </p>
          </div>
        </div>
      )}

      {/* Top 3 Summary Stat Cards */}
      <section aria-label="Shop summary metrics" className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="rounded-2xl border border-[#EF5350]/35 bg-[#112240] p-3.5 sm:p-4">
          <p className="text-[11px] font-semibold text-[#8892B0] sm:text-xs">
            Active Maintenance
          </p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-[#EF5350] sm:text-3xl">
            {maintenanceData.counts.activeMaintenance}
          </p>
        </div>

        <div className="rounded-2xl border border-[#233554] bg-[#112240] p-3.5 sm:p-4">
          <p className="text-[11px] font-semibold text-[#8892B0] sm:text-xs">
            Total Repaired Records
          </p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-[#64FFDA] sm:text-3xl">
            {maintenanceData.counts.totalRepaired}
          </p>
        </div>

        <div className="rounded-2xl border border-[#233554] bg-[#112240] p-3.5 sm:p-4">
          <p className="text-[11px] font-semibold text-[#8892B0] sm:text-xs">
            Idle / Repaired Buses
          </p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-emerald-400 sm:text-3xl">
            {maintenanceData.counts.idleBuses}
          </p>
        </div>
      </section>

      {/* Main Content Grid (stacks on mobile, 2 columns on desktop) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* Add Bus to Maintenance Card (Admin only) */}
        {isAdmin && (
          <section className="rounded-2xl border border-[#233554] bg-[#112240] p-4 sm:p-5 lg:col-span-5 lg:sticky lg:top-20">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EF5350]/15 text-[#EF5350]">
                <PlusCircle className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  Add Bus to Maintenance
                </h2>
                <p className="text-xs text-[#8892B0]">
                  Log a unit entering the repair bay
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              {/* Date Entered */}
              <div>
                <label
                  htmlFor="date-entered"
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#CCD6F6]"
                >
                  <Calendar className="h-3.5 w-3.5 text-[#64FFDA]" />
                  <span>Date Entered</span>
                </label>
                <input
                  id="date-entered"
                  type="date"
                  value={dateEntered}
                  onChange={(e) => setDateEntered(e.target.value)}
                  className="min-h-[48px] w-full rounded-xl border border-[#233554] bg-[#FFF9C4] px-3.5 py-2.5 font-mono-tabular text-base font-bold text-[#1a1a1a] focus:border-[#64FFDA] focus:outline-none focus:ring-2 focus:ring-[#64FFDA]/40"
                />
              </div>

              {/* Bus No. + Autocomplete Chips */}
              <div>
                <label
                  htmlFor="bus-no-input"
                  className="mb-1.5 block text-xs font-semibold text-[#CCD6F6]"
                >
                  Bus No.
                </label>
                <input
                  id="bus-no-input"
                  type="text"
                  value={busNo}
                  onChange={(e) => setBusNo(e.target.value)}
                  placeholder="Type or tap a bus number (e.g. 108)"
                  autoComplete="off"
                  className="min-h-[48px] w-full rounded-xl border border-[#233554] bg-[#FFF9C4] px-3.5 py-2.5 font-mono-tabular text-base font-bold text-[#1a1a1a] placeholder:font-sans placeholder:font-normal placeholder:text-[#5c5c5c] focus:border-[#64FFDA] focus:outline-none focus:ring-2 focus:ring-[#64FFDA]/40"
                />

                {filteredBusChips.length > 0 && (
                  <div className="mt-2.5">
                    <p className="mb-1.5 text-[11px] font-medium text-[#8892B0]">
                      Quick Select Fleet Bus ({filteredBusChips.length})
                    </p>
                    <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto pr-1">
                      {filteredBusChips.map((bus) => {
                        const isSelected = busNo.trim().toUpperCase() === bus.toUpperCase();
                        const alreadyInShop = activeBusSet.has(bus.toUpperCase());
                        return (
                          <button
                            key={bus}
                            type="button"
                            onClick={() => setBusNo(bus)}
                            className={`min-h-[36px] rounded-lg px-2.5 py-1 font-mono-tabular text-xs font-bold transition active:scale-[0.97] ${
                              isSelected
                                ? 'bg-[#64FFDA] text-[#0A192F]'
                                : alreadyInShop
                                ? 'border border-[#EF5350]/40 bg-[#EF5350]/10 text-[#FF8A80] hover:bg-[#EF5350]/20'
                                : 'border border-[#233554] bg-[#0A192F] text-[#CCD6F6] hover:border-[#64FFDA]/50 hover:text-[#64FFDA]'
                            }`}
                          >
                            {bus}
                            {alreadyInShop ? ' (Shop)' : ''}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Remarks / Repair Details */}
              <div>
                <label
                  htmlFor="repair-remarks"
                  className="mb-1.5 block text-xs font-semibold text-[#CCD6F6]"
                >
                  Remarks / Repair Details
                </label>
                <textarea
                  id="repair-remarks"
                  rows={3}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Engine repair, change oil, brake check..."
                  className="min-h-[92px] w-full rounded-xl border border-[#233554] bg-[#FFF9C4] px-3.5 py-2.5 text-base font-medium text-[#1a1a1a] placeholder:text-[#5c5c5c] focus:border-[#64FFDA] focus:outline-none focus:ring-2 focus:ring-[#64FFDA]/40"
                />
              </div>

              {formError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-xl border border-[#EF5350]/50 bg-[#EF5350]/15 px-3 py-2.5 text-sm font-medium text-[#FF8A80]"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {formSuccess && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2.5 text-sm font-medium text-emerald-300"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{formSuccess}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#EF5350] px-4 py-3 text-base font-bold text-white shadow-lg transition hover:bg-[#e53935] active:scale-[0.98] disabled:opacity-60"
              >
                <Wrench className="h-4 w-4" />
                <span>{isSubmitting ? 'Saving Record...' : 'Add Record'}</span>
              </button>
            </form>
          </section>
        )}

        {/* Buses Currently in Maintenance List */}
        <section className={isAdmin ? 'lg:col-span-7' : 'lg:col-span-12'}>
          <div className="mb-3 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Buses Currently in Maintenance
              </h2>
              <p className="text-xs text-[#8892B0]">
                {maintenanceData.maintenance.length} active{' '}
                {maintenanceData.maintenance.length === 1 ? 'unit' : 'units'} in repair bay
              </p>
            </div>

            {maintenanceData.maintenance.length > 0 && (
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4a4a4a]" />
                <input
                  type="search"
                  value={shopFilter}
                  onChange={(e) => setShopFilter(e.target.value)}
                  placeholder="Filter active buses..."
                  className="min-h-[44px] w-full rounded-xl border border-[#233554] bg-[#FFF9C4] pl-9 pr-3 text-sm font-semibold text-[#1a1a1a] placeholder:font-normal placeholder:text-[#5c5c5c] focus:border-[#64FFDA] focus:outline-none"
                />
              </div>
            )}
          </div>

          {isLoading && maintenanceData.maintenance.length === 0 ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-36 animate-pulse rounded-2xl border border-[#233554] bg-[#112240]/70 p-4"
                />
              ))}
            </div>
          ) : filteredMaintenance.length === 0 ? (
            <div className="rounded-2xl border border-[#233554] bg-[#112240] p-8 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-[#64FFDA]/70" />
              <h3 className="mt-3 font-display text-base font-bold text-white">
                {shopFilter ? 'No matching buses in shop' : 'Shop Bay Clear'}
              </h3>
              <p className="mt-1 text-sm text-[#8892B0]">
                {shopFilter
                  ? 'Try clearing your search filter.'
                  : 'All fleet buses are currently repaired and operational.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredMaintenance.map((item) => {
                const days = computeDaysInRepair(item.date);
                const badge = getDaysBadgeMeta(days);
                return (
                  <article
                    key={String(item.rowId)}
                    className="rounded-2xl border border-[#233554] bg-[#112240] p-4 shadow-md transition hover:border-[#64FFDA]/30"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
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
                        <p className="mt-0.5 font-mono-tabular text-xs text-[#8892B0]">
                          Entered: {item.date}
                        </p>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono-tabular text-xs font-bold ${badge.className}`}
                      >
                        <Clock className="h-3.5 w-3.5" />
                        <span>{badge.label}</span>
                      </span>
                    </div>

                    <div className="mt-3 rounded-xl border border-[#1E3A5F] bg-[#0A192F]/80 p-3">
                      <p className="text-[11px] font-semibold text-[#8892B0]">
                        Remarks / Repair Details
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-[#E6F1FF]">
                        {item.remarks || 'No remarks provided'}
                      </p>
                    </div>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => setConfirmItem(item)}
                        className="mt-3.5 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-base font-bold text-white shadow-md transition hover:bg-emerald-500 active:scale-[0.98]"
                      >
                        <CheckCircle2 className="h-5 w-5" />
                        <span>Mark Repaired</span>
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <ConfirmModal
        isOpen={Boolean(confirmItem)}
        title={`Mark Bus ${confirmItem?.busNo ?? ''} Repaired?`}
        message={
          confirmItem
            ? `This will move Bus ${confirmItem.busNo} (entered ${confirmItem.date}) out of Active Maintenance and record it in Maintenance History.`
            : ''
        }
        confirmLabel="Yes, Mark Repaired"
        tone="success"
        isBusy={isConfirmingRepair}
        onConfirm={handleConfirmRepair}
        onCancel={() => {
          if (!isConfirmingRepair) setConfirmItem(null);
        }}
      />
    </div>
  );
};
