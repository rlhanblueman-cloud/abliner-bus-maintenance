import React, {useEffect, useState} from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  CloudDownload,
  Link2,
  LogOut,
  RefreshCw,
  RotateCcw,
  UploadCloud,
} from 'lucide-react';
import {
  DEFAULT_API_URL,
  formatTimestamp,
} from '../lib/constants';
import {
  PendingAction,
  SaveMaintenancePayload,
  SessionUser,
} from '../types';
import {ConfirmModal} from './ConfirmModal';
import {PWAInstallButton} from './PWAInstallButton';

interface SyncSetupTabProps {
  session: SessionUser;
  apiUrl: string;
  lastSynced: string | null;
  pendingQueue: PendingAction[];
  isOnline: boolean;
  isSyncing: boolean;
  syncMessage: {type: 'success' | 'error' | 'info'; text: string} | null;
  onPullLatest: () => Promise<void>;
  onFlushQueue: () => Promise<void>;
  onSaveApiUrl: (url: string) => Promise<void>;
  onResetApiUrl: () => void;
  onLogout: () => void;
}

export const SyncSetupTab: React.FC<SyncSetupTabProps> = ({
  session,
  apiUrl,
  lastSynced,
  pendingQueue,
  isOnline,
  isSyncing,
  syncMessage,
  onPullLatest,
  onFlushQueue,
  onSaveApiUrl,
  onResetApiUrl,
  onLogout,
}) => {
  const [urlInput, setUrlInput] = useState(apiUrl);
  const [urlStatus, setUrlStatus] = useState<{type: 'success' | 'error'; text: string} | null>(
    null
  );
  const [isTestingUrl, setIsTestingUrl] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  useEffect(() => {
    setUrlInput(apiUrl);
  }, [apiUrl]);

  const handleSaveAndTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setUrlStatus(null);
    const trimmed = urlInput.trim();
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
      setUrlStatus({
        type: 'error',
        text: 'Please enter a valid https:// Apps Script Web App URL.',
      });
      return;
    }
    setIsTestingUrl(true);
    try {
      await onSaveApiUrl(trimmed);
      setUrlStatus({
        type: 'success',
        text: 'URL saved and connection verified.',
      });
    } catch (err) {
      setUrlStatus({
        type: 'error',
        text:
          err instanceof Error
            ? `Saved URL, but test failed: ${err.message}`
            : 'Saved URL, but connection test failed.',
      });
    } finally {
      setIsTestingUrl(false);
    }
  };

  const handleReset = () => {
    onResetApiUrl();
    setUrlInput(DEFAULT_API_URL);
    setUrlStatus({
      type: 'success',
      text: 'Reset to default A&B LINER INC. Web App URL.',
    });
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Sync Status & Actions Card */}
        <section className="rounded-2xl border border-[#233554] bg-[#112240] p-5 shadow-md">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Sync Status &amp; Controls
              </h2>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-[#8892B0]">
                <Clock className="h-3.5 w-3.5 text-[#64FFDA]" />
                <span>Last Synced: {formatTimestamp(lastSynced)}</span>
              </p>
            </div>
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                isOnline
                  ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border border-amber-400/40 bg-amber-400/15 text-amber-300'
              }`}
            >
              {isOnline ? 'Online' : 'Offline'}
            </span>
          </div>

          {syncMessage && (
            <div
              role="status"
              className={`mt-4 flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-medium ${
                syncMessage.type === 'error'
                  ? 'border-[#EF5350]/50 bg-[#EF5350]/15 text-[#FF8A80]'
                  : syncMessage.type === 'success'
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-[#64FFDA]/40 bg-[#64FFDA]/10 text-[#64FFDA]'
              }`}
            >
              {syncMessage.type === 'error' ? (
                <AlertCircle className="h-4 w-4 shrink-0" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              )}
              <span>{syncMessage.text}</span>
            </div>
          )}

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={onPullLatest}
              disabled={!isOnline || isSyncing}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#64FFDA] px-4 py-3 text-sm font-bold text-[#0A192F] shadow transition hover:bg-[#52e8c4] active:scale-[0.98] disabled:opacity-50"
            >
              <CloudDownload className="h-4 w-4" />
              <span>{isSyncing ? 'Syncing...' : 'Pull Latest Data'}</span>
            </button>

            <button
              type="button"
              onClick={onFlushQueue}
              disabled={!isOnline || isSyncing || pendingQueue.length === 0}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#64FFDA]/50 bg-[#1D2D50] px-4 py-3 text-sm font-bold text-[#64FFDA] transition hover:bg-[#233554] active:scale-[0.98] disabled:opacity-45"
            >
              <UploadCloud className="h-4 w-4" />
              <span>Sync Offline Queue Now ({pendingQueue.length})</span>
            </button>
          </div>

          {/* Pending Offline Actions Queue */}
          <div className="mt-5 border-t border-[#233554] pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                Pending Offline Queue ({pendingQueue.length})
              </h3>
              {isSyncing && (
                <span className="inline-flex items-center gap-1 text-xs text-[#64FFDA]">
                  <RefreshCw className="h-3 w-3 animate-spin" />
                  <span>Processing</span>
                </span>
              )}
            </div>

            {pendingQueue.length === 0 ? (
              <p className="mt-2 rounded-xl border border-[#1E3A5F] bg-[#0A192F]/70 p-3 text-xs text-[#8892B0]">
                No pending offline actions. All changes are synchronized with Google Sheets.
              </p>
            ) : (
              <ul className="mt-2.5 space-y-2">
                {pendingQueue.map((item, index) => {
                  const savePayload =
                    item.action === 'saveMaintenance'
                      ? (item.payload as SaveMaintenancePayload)
                      : null;
                  return (
                    <li
                      key={item.id}
                      className="rounded-xl border border-amber-400/35 bg-[#0A192F]/90 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-tabular text-xs font-bold text-amber-300">
                          #{index + 1} ·{' '}
                          {item.action === 'saveMaintenance'
                            ? 'Add Maintenance'
                            : 'Mark Repaired'}
                        </span>
                        <span className="text-[11px] text-[#8892B0]">
                          {formatTimestamp(item.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-medium text-[#E6F1FF]">{item.summary}</p>
                      {savePayload?.remarks && (
                        <p className="mt-0.5 text-xs text-[#8892B0]">{savePayload.remarks}</p>
                      )}
                      {item.lastError && (
                        <p className="mt-1 text-xs text-[#FF8A80]">
                          Last error: {item.lastError}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        {/* Backend URL Configuration & Account Card */}
        <div className="space-y-5">
          <section className="rounded-2xl border border-[#233554] bg-[#112240] p-5 shadow-md">
            <div className="flex items-center gap-2">
              <Link2 className="h-5 w-5 text-[#64FFDA]" />
              <h2 className="font-display text-lg font-bold text-white">
                Apps Script Web App URL
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#8892B0]">
              Pre-configured to A&amp;B LINER INC. backend. Override or test URL below if needed.
            </p>

            <form onSubmit={handleSaveAndTest} className="mt-4 space-y-3">
              <div>
                <label htmlFor="apps-script-url" className="sr-only">
                  Apps Script Web App URL
                </label>
                <textarea
                  id="apps-script-url"
                  rows={3}
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  className="w-full rounded-xl border border-[#233554] bg-[#FFF9C4] p-3 font-mono-tabular text-xs font-semibold text-[#1a1a1a] focus:border-[#64FFDA] focus:outline-none focus:ring-2 focus:ring-[#64FFDA]/40"
                />
              </div>

              {urlStatus && (
                <p
                  className={`rounded-xl px-3 py-2 text-xs font-medium ${
                    urlStatus.type === 'error'
                      ? 'border border-[#EF5350]/50 bg-[#EF5350]/15 text-[#FF8A80]'
                      : 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  }`}
                >
                  {urlStatus.text}
                </p>
              )}

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="submit"
                  disabled={isTestingUrl}
                  className="min-h-[48px] rounded-xl bg-[#64FFDA] px-4 py-2.5 text-sm font-bold text-[#0A192F] transition hover:bg-[#52e8c4] active:scale-[0.98] disabled:opacity-60"
                >
                  {isTestingUrl ? 'Testing URL...' : 'Save & Test URL'}
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-[#233554] bg-[#0A192F] px-4 py-2.5 text-sm font-semibold text-[#CCD6F6] transition hover:border-[#64FFDA]/50 hover:text-white active:scale-[0.98]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Reset to Default</span>
                </button>
              </div>
            </form>
          </section>

          {/* Session, Install & Logout Card */}
          <section className="rounded-2xl border border-[#233554] bg-[#112240] p-5 shadow-md">
            <h2 className="font-display text-lg font-bold text-white">
              Device &amp; Session
            </h2>
            <div className="mt-2 rounded-xl border border-[#1E3A5F] bg-[#0A192F]/70 p-3.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#8892B0]">Signed in user</span>
                <span className="font-mono-tabular font-bold text-white">
                  {session.username} ({session.role})
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between">
                <span className="text-[#8892B0]">Session login mode</span>
                <span className="capitalize text-[#64FFDA]">{session.authMode}</span>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <PWAInstallButton variant="full" />

              <button
                type="button"
                onClick={() => setShowLogoutConfirm(true)}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#EF5350]/50 bg-[#EF5350]/15 px-4 py-3 text-sm font-bold text-[#FF8A80] transition hover:bg-[#EF5350] hover:text-white active:scale-[0.98]"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
            </div>
          </section>
        </div>
      </div>

      <ConfirmModal
        isOpen={showLogoutConfirm}
        title="Logout of Shop Session?"
        message={
          pendingQueue.length > 0
            ? `You currently have ${pendingQueue.length} unsynced offline action(s) in the local queue. They will remain saved on this device until synced.`
            : 'You will be returned to the login screen.'
        }
        confirmLabel="Logout"
        tone="danger"
        onConfirm={() => {
          setShowLogoutConfirm(false);
          onLogout();
        }}
        onCancel={() => setShowLogoutConfirm(false)}
      />
    </div>
  );
};
