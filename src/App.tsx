import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ActiveTab,
  AppData,
  DeleteMaintenancePayload,
  MaintenanceItem,
  PendingAction,
  SaveMaintenancePayload,
  SessionUser,
} from './types';
import {
  applyOptimisticAction,
  applyPendingQueueToData,
  authenticateUser,
  clearSession,
  createEmptyAppData,
  fetchMaintenanceData,
  getStoredApiUrl,
  getStoredSession,
  postAppsScriptAction,
  resetStoredApiUrl,
  saveSession,
  setStoredApiUrl,
} from './lib/api';
import {
  enqueuePendingAction,
  getCachedState,
  getPendingQueue,
  removePendingAction,
  saveCachedState,
  updatePendingActionError,
} from './lib/db';
import {useOnlineStatus} from './hooks/useOnlineStatus';
import {LoginScreen} from './components/LoginScreen';
import {Header} from './components/Header';
import {BottomNav} from './components/BottomNav';
import {ActiveShopTab} from './components/ActiveShopTab';
import {IdleRepairedTab} from './components/IdleRepairedTab';
import {HistoryTab} from './components/HistoryTab';
import {SyncSetupTab} from './components/SyncSetupTab';

export default function App() {
  const isOnline = useOnlineStatus();

  const [session, setSession] = useState<SessionUser | null>(() => getStoredSession());
  const [apiUrl, setApiUrl] = useState<string>(() => getStoredApiUrl());
  const [activeTab, setActiveTab] = useState<ActiveTab>('shop');

  const [baseData, setBaseData] = useState<AppData>(() => createEmptyAppData());
  const [lastSynced, setLastSynced] = useState<string | null>(null);
  const [pendingQueue, setPendingQueue] = useState<PendingAction[]>([]);
  const [inFlightOptimistic, setInFlightOptimistic] = useState<PendingAction | null>(null);

  const [isLoadingData, setIsLoadingData] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncMessage, setSyncMessage] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const syncLockRef = useRef(false);
  const wasOnlineRef = useRef(isOnline);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3500);
  }, []);

  // Load IndexedDB cache & pending queue on startup
  useEffect(() => {
    let mounted = true;
    (async () => {
      const [cached, queue] = await Promise.all([getCachedState(), getPendingQueue()]);
      if (!mounted) return;
      if (cached.data) {
        setBaseData(cached.data);
        setLastSynced(cached.lastSynced);
      }
      setPendingQueue(queue);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const pullLatestData = useCallback(
    async (targetUrl?: string) => {
      const url = targetUrl || apiUrl;
      setIsLoadingData(true);
      try {
        const fresh = await fetchMaintenanceData(url);
        const now = new Date().toISOString();
        setBaseData(fresh);
        setLastSynced(now);
        await saveCachedState(fresh, now);
        return fresh;
      } finally {
        setIsLoadingData(false);
      }
    },
    [apiUrl]
  );

  const flushPendingQueue = useCallback(
    async (silent = false) => {
      if (!navigator.onLine || syncLockRef.current) return;
      const queue = await getPendingQueue();
      if (queue.length === 0) {
        setPendingQueue([]);
        return;
      }

      syncLockRef.current = true;
      setIsSyncing(true);
      if (!silent) {
        setSyncMessage({type: 'info', text: `Syncing ${queue.length} queued action(s)...`});
      }

      let syncedCount = 0;
      try {
        for (const item of queue) {
          try {
            if (item.action === 'saveMaintenance') {
              const p = item.payload as SaveMaintenancePayload;
              await postAppsScriptAction(apiUrl, 'saveMaintenance', {
                date: p.date,
                busNo: p.busNo,
                remarks: p.remarks,
              });
            } else if (item.action === 'deleteMaintenance') {
              const p = item.payload as DeleteMaintenancePayload;
              let resolvedRowId: string | number | null = p.rowId;

              if (String(p.rowId).startsWith('pending_')) {
                const latest = await fetchMaintenanceData(apiUrl);
                const matched = latest.maintenanceData.maintenance.find(
                  (m) =>
                    m.busNo.toUpperCase() === (p.busNo || '').toUpperCase() &&
                    (!p.dateEntered || m.date === p.dateEntered)
                );
                resolvedRowId = matched ? matched.rowId : null;
              }

              if (resolvedRowId !== null) {
                await postAppsScriptAction(apiUrl, 'deleteMaintenance', {
                  rowId: resolvedRowId,
                });
              }
            }

            await removePendingAction(item.id);
            syncedCount += 1;
            const remaining = await getPendingQueue();
            setPendingQueue(remaining);
          } catch (err) {
            const errMsg = err instanceof Error ? err.message : 'Network error during sync';
            await updatePendingActionError(item.id, errMsg);
            const remaining = await getPendingQueue();
            setPendingQueue(remaining);
            setSyncMessage({
              type: 'error',
              text: `Synced ${syncedCount} item(s). Stopped on error: ${errMsg}`,
            });
            return;
          }
        }

        // Refresh latest server snapshot after all queued actions succeed
        await pullLatestData(apiUrl);
        const msg = `Synced ${syncedCount} offline action${syncedCount === 1 ? '' : 's'} successfully.`;
        setSyncMessage({type: 'success', text: msg});
        showToast(msg);
      } finally {
        syncLockRef.current = false;
        setIsSyncing(false);
      }
    },
    [apiUrl, pullLatestData, showToast]
  );

  // Automatically fetch initial data (and flush pending queue) when logged in & online
  useEffect(() => {
    if (!session || !isOnline) return;
    let cancelled = false;

    (async () => {
      const queue = await getPendingQueue();
      if (cancelled) return;
      if (queue.length > 0) {
        await flushPendingQueue(true);
      } else {
        try {
          await pullLatestData(apiUrl);
        } catch (err) {
          if (!cancelled) {
            setSyncMessage({
              type: 'error',
              text:
                err instanceof Error
                  ? `Could not pull latest data: ${err.message}`
                  : 'Could not reach server; showing cached data.',
            });
          }
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [session, isOnline, apiUrl, flushPendingQueue, pullLatestData]);

  // Flush queue automatically when transitioning offline -> online
  useEffect(() => {
    if (isOnline && !wasOnlineRef.current && session) {
      flushPendingQueue(false);
    }
    wasOnlineRef.current = isOnline;
  }, [isOnline, session, flushPendingQueue]);

  // Combined optimistic view: server snapshot + IndexedDB pending queue + transient in-flight action
  const displayData = useMemo(() => {
    let computed = applyPendingQueueToData(baseData, pendingQueue);
    if (inFlightOptimistic) {
      computed = applyOptimisticAction(
        computed,
        inFlightOptimistic.action,
        inFlightOptimistic.payload,
        false
      );
    }
    return computed;
  }, [baseData, pendingQueue, inFlightOptimistic]);

  const allKnownBuses = useMemo(() => {
    const combined = [
      ...displayData.maintenanceData.busList,
      ...displayData.lists.buses,
      ...displayData.maintenanceData.maintenance.map((m) => m.busNo),
      ...displayData.maintenanceData.idleBuses.map((b) => b.busNo),
    ];
    const uniqueMap = new Map<string, string>();
    for (const raw of combined) {
      const clean = raw.trim();
      if (!clean) continue;
      const upper = clean.toUpperCase();
      if (!uniqueMap.has(upper)) {
        uniqueMap.set(upper, clean);
      }
    }
    return Array.from(uniqueMap.values()).sort((a, b) =>
      a.localeCompare(b, undefined, {numeric: true, sensitivity: 'base'})
    );
  }, [displayData]);

  const handleLogin = async (username: string, password: string) => {
    const loggedInUser = await authenticateUser(apiUrl, username, password, isOnline);
    saveSession(loggedInUser);
    setSession(loggedInUser);
    setActiveTab('shop');
  };

  const handleLogout = () => {
    clearSession();
    setSession(null);
    setSyncMessage(null);
  };

  const queueOfflineAction = async (
    action: PendingAction['action'],
    payload: PendingAction['payload'],
    summary: string
  ) => {
    const queued: PendingAction = {
      id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      action,
      payload,
      createdAt: new Date().toISOString(),
      summary,
    };
    await enqueuePendingAction(queued);
    const updatedQueue = await getPendingQueue();
    setPendingQueue(updatedQueue);
  };

  const handleAddMaintenance = async (payload: SaveMaintenancePayload) => {
    const tempRowId = `pending_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const summary = `Bus ${payload.busNo} (${payload.date})`;

    if (!isOnline) {
      await queueOfflineAction(
        'saveMaintenance',
        {...payload, tempRowId},
        summary
      );
      showToast(`Saved offline: Bus ${payload.busNo} queued for sync.`);
      return;
    }

    const tempAction: PendingAction = {
      id: tempRowId,
      action: 'saveMaintenance',
      payload: {...payload, tempRowId},
      createdAt: new Date().toISOString(),
      summary,
    };
    setInFlightOptimistic(tempAction);

    try {
      await postAppsScriptAction(apiUrl, 'saveMaintenance', {
        date: payload.date,
        busNo: payload.busNo,
        remarks: payload.remarks,
      });
      await pullLatestData(apiUrl);
      showToast(`Bus ${payload.busNo} saved to Google Sheets.`);
    } catch {
      await queueOfflineAction(
        'saveMaintenance',
        {...payload, tempRowId},
        summary
      );
      showToast(`Network issue — Bus ${payload.busNo} queued for offline sync.`);
    } finally {
      setInFlightOptimistic(null);
    }
  };

  const handleMarkRepaired = async (item: MaintenanceItem) => {
    const payload: DeleteMaintenancePayload = {
      rowId: item.rowId,
      busNo: item.busNo,
      dateEntered: item.date,
      remarks: item.remarks,
    };
    const summary = `Mark Bus ${item.busNo} repaired`;

    if (!isOnline || String(item.rowId).startsWith('pending_')) {
      await queueOfflineAction('deleteMaintenance', payload, summary);
      showToast(`Bus ${item.busNo} marked repaired offline (queued for sync).`);
      return;
    }

    const tempAction: PendingAction = {
      id: `inflight_${Date.now()}`,
      action: 'deleteMaintenance',
      payload,
      createdAt: new Date().toISOString(),
      summary,
    };
    setInFlightOptimistic(tempAction);

    try {
      await postAppsScriptAction(apiUrl, 'deleteMaintenance', {
        rowId: item.rowId,
      });
      await pullLatestData(apiUrl);
      showToast(`Bus ${item.busNo} marked repaired.`);
    } catch {
      await queueOfflineAction('deleteMaintenance', payload, summary);
      showToast(`Network issue — Bus ${item.busNo} repair queued for sync.`);
    } finally {
      setInFlightOptimistic(null);
    }
  };

  const handleManualPull = async () => {
    setSyncMessage(null);
    try {
      await pullLatestData(apiUrl);
      setSyncMessage({type: 'success', text: 'Pulled latest maintenance data from server.'});
      showToast('Latest data pulled successfully.');
    } catch (err) {
      setSyncMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to pull latest data.',
      });
    }
  };

  const handleSaveApiUrl = async (newUrl: string) => {
    const saved = setStoredApiUrl(newUrl);
    setApiUrl(saved);
    await pullLatestData(saved);
  };

  const handleResetApiUrl = () => {
    const def = resetStoredApiUrl();
    setApiUrl(def);
  };

  if (!session) {
    return <LoginScreen isOnline={isOnline} onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-dvh bg-[#0A192F] text-[#E6F1FF] pb-24">
      <Header
        role={session.role}
        isOnline={isOnline}
        pendingCount={pendingQueue.length}
        isSyncing={isSyncing || isLoadingData}
        onSyncBadgeClick={() => setActiveTab('sync')}
      />

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-xl border border-[#64FFDA]/40 bg-[#112240] px-4 py-3 text-center text-sm font-semibold text-[#64FFDA] shadow-2xl"
        >
          {toastMessage}
        </div>
      )}

      <main className="mx-auto max-w-6xl px-3.5 py-4 sm:px-6 sm:py-6">
        {activeTab === 'shop' && (
          <ActiveShopTab
            role={session.role}
            maintenanceData={displayData.maintenanceData}
            allKnownBuses={allKnownBuses}
            isLoading={isLoadingData}
            onAddMaintenance={handleAddMaintenance}
            onMarkRepaired={handleMarkRepaired}
          />
        )}

        {activeTab === 'idle' && (
          <IdleRepairedTab
            idleBuses={displayData.maintenanceData.idleBuses}
            isLoading={isLoadingData}
          />
        )}

        {activeTab === 'history' && (
          <HistoryTab
            history={displayData.maintenanceData.maintenanceHistory}
            isLoading={isLoadingData}
          />
        )}

        {activeTab === 'sync' && (
          <SyncSetupTab
            session={session}
            apiUrl={apiUrl}
            lastSynced={lastSynced}
            pendingQueue={pendingQueue}
            isOnline={isOnline}
            isSyncing={isSyncing}
            syncMessage={syncMessage}
            onPullLatest={handleManualPull}
            onFlushQueue={() => flushPendingQueue(false)}
            onSaveApiUrl={handleSaveApiUrl}
            onResetApiUrl={handleResetApiUrl}
            onLogout={handleLogout}
          />
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        pendingCount={pendingQueue.length}
      />
    </div>
  );
}
