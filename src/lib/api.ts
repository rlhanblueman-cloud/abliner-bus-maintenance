import {
  AppData,
  DeleteMaintenancePayload,
  HistoryItem,
  IdleBusItem,
  MaintenanceItem,
  PendingAction,
  QueueActionType,
  SaveMaintenancePayload,
  SessionUser,
  UserRole,
} from '../types';
import {
  DEFAULT_API_URL,
  STORAGE_KEYS,
  computeDaysInRepair,
  getTodayYMD,
  normalizeDateYMD,
} from './constants';

export function getStoredApiUrl(): string {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.API_URL);
    if (stored && stored.trim().length > 0) {
      return stored.trim();
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_API_URL;
}

export function setStoredApiUrl(url: string): string {
  const trimmed = url.trim() || DEFAULT_API_URL;
  localStorage.setItem(STORAGE_KEYS.API_URL, trimmed);
  return trimmed;
}

export function resetStoredApiUrl(): string {
  localStorage.removeItem(STORAGE_KEYS.API_URL);
  return DEFAULT_API_URL;
}

export function getStoredSession(): SessionUser | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SESSION);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SessionUser;
    if (parsed && (parsed.role === 'ADMIN' || parsed.role === 'GUEST') && parsed.username) {
      return parsed;
    }
  } catch {
    // ignore parse error
  }
  return null;
}

export function saveSession(session: SessionUser): void {
  localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session));
}

export function clearSession(): void {
  localStorage.removeItem(STORAGE_KEYS.SESSION);
}

export function createEmptyAppData(): AppData {
  return {
    maintenanceData: {
      maintenance: [],
      maintenanceHistory: [],
      idleBuses: [],
      counts: {
        activeMaintenance: 0,
        totalRepaired: 0,
        idleBuses: 0,
      },
      busList: [],
    },
    lists: {
      buses: [],
    },
  };
}

function extractBusString(item: unknown): string {
  if (typeof item === 'string' || typeof item === 'number') {
    return String(item).trim();
  }
  if (item && typeof item === 'object') {
    const obj = item as Record<string, unknown>;
    const candidate = obj.busNo ?? obj.bus ?? obj.name ?? obj.label ?? obj.value ?? obj.id;
    return candidate ? String(candidate).trim() : '';
  }
  return '';
}

function normalizeMaintenanceItem(raw: Record<string, unknown>, idx: number): MaintenanceItem {
  const rowId =
    (raw.rowId as string | number | undefined) ??
    (raw.rowIndex as string | number | undefined) ??
    (raw.row as string | number | undefined) ??
    (raw.id as string | number | undefined) ??
    `row_${idx}`;
  const dateRaw = raw.date ?? raw.dateEntered ?? raw.Date ?? raw.enteredDate ?? getTodayYMD();
  const busRaw = raw.busNo ?? raw.bus ?? raw.BusNo ?? raw.unit ?? '';
  const remarksRaw = raw.remarks ?? raw.details ?? raw.Remarks ?? raw.repairDetails ?? '';
  return {
    rowId,
    date: normalizeDateYMD(dateRaw),
    busNo: String(busRaw).trim(),
    remarks: String(remarksRaw).trim(),
  };
}

function normalizeHistoryItem(raw: Record<string, unknown>, idx: number): HistoryItem {
  const dateEntered = normalizeDateYMD(
    raw.dateEntered ?? raw.date ?? raw.DateEntered ?? raw.enteredDate ?? getTodayYMD()
  );
  const dateRepaired = normalizeDateYMD(
    raw.dateRepaired ?? raw.repairedDate ?? raw.DateRepaired ?? raw.dateOut ?? dateEntered
  );
  const parsedDays = Number(raw.totalDays ?? raw.days ?? raw.daysInRepair);
  const totalDays =
    Number.isFinite(parsedDays) && parsedDays >= 0
      ? parsedDays
      : computeDaysInRepair(dateEntered, dateRepaired);
  const busNo = String(raw.busNo ?? raw.bus ?? raw.BusNo ?? '').trim();
  const remarks = String(raw.remarks ?? raw.details ?? raw.Remarks ?? '').trim();
  const id = String(raw.id ?? raw.rowId ?? `hist_${busNo}_${dateRepaired}_${idx}`);
  return {
    id,
    busNo,
    dateEntered,
    dateRepaired,
    totalDays,
    remarks,
  };
}

function normalizeIdleBus(raw: Record<string, unknown>): IdleBusItem {
  const busNo = String(raw.busNo ?? raw.bus ?? raw.BusNo ?? '').trim();
  const lastDateRepaired = normalizeDateYMD(
    raw.lastDateRepaired ?? raw.dateRepaired ?? raw.repairedDate ?? raw.lastRepaired ?? ''
  );
  const lastRemarks = String(
    raw.lastRemarks ?? raw.remarks ?? raw.details ?? raw.lastRepairRemarks ?? ''
  ).trim();
  return {
    busNo,
    lastDateRepaired,
    lastRemarks,
  };
}

export function normalizeAppData(payload: unknown): AppData {
  if (!payload || typeof payload !== 'object') {
    return createEmptyAppData();
  }
  const root = payload as Record<string, unknown>;
  const md = (root.maintenanceData && typeof root.maintenanceData === 'object'
    ? root.maintenanceData
    : root) as Record<string, unknown>;

  const rawMaintenance = Array.isArray(md.maintenance) ? md.maintenance : [];
  const rawHistory = Array.isArray(md.maintenanceHistory) ? md.maintenanceHistory : [];
  const rawIdle = Array.isArray(md.idleBuses) ? md.idleBuses : [];
  const rawBusList = Array.isArray(md.busList) ? md.busList : [];

  const listsObj = (root.lists && typeof root.lists === 'object' ? root.lists : {}) as Record<
    string,
    unknown
  >;
  const rawListsBuses = Array.isArray(listsObj.buses) ? listsObj.buses : [];

  const maintenance = rawMaintenance
    .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
    .map(normalizeMaintenanceItem)
    .filter((item) => item.busNo.length > 0);

  const maintenanceHistory = rawHistory
    .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
    .map(normalizeHistoryItem)
    .filter((item) => item.busNo.length > 0);

  const activeSet = new Set(maintenance.map((m) => m.busNo.toUpperCase()));

  let idleBuses = rawIdle
    .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
    .map(normalizeIdleBus)
    .filter((item) => item.busNo.length > 0 && !activeSet.has(item.busNo.toUpperCase()));

  // Fallback derive idleBuses if backend didn't populate it but history exists
  if (idleBuses.length === 0 && maintenanceHistory.length > 0) {
    idleBuses = deriveIdleBuses(maintenance, maintenanceHistory);
  }

  const busList = Array.from(
    new Set(rawBusList.map(extractBusString).filter((b) => b.length > 0))
  );
  const listsBuses = Array.from(
    new Set(rawListsBuses.map(extractBusString).filter((b) => b.length > 0))
  );

  const rawCounts = (md.counts && typeof md.counts === 'object' ? md.counts : {}) as Record<
    string,
    unknown
  >;

  const activeMaintenance = Number.isFinite(Number(rawCounts.activeMaintenance ?? rawCounts.active))
    ? Number(rawCounts.activeMaintenance ?? rawCounts.active)
    : maintenance.length;
  const totalRepaired = Number.isFinite(Number(rawCounts.totalRepaired ?? rawCounts.repaired))
    ? Number(rawCounts.totalRepaired ?? rawCounts.repaired)
    : maintenanceHistory.length;
  const idleCount = Number.isFinite(Number(rawCounts.idleBuses ?? rawCounts.idle))
    ? Number(rawCounts.idleBuses ?? rawCounts.idle)
    : idleBuses.length;

  return {
    maintenanceData: {
      maintenance,
      maintenanceHistory,
      idleBuses,
      counts: {
        activeMaintenance,
        totalRepaired,
        idleBuses: idleCount,
      },
      busList,
    },
    lists: {
      buses: listsBuses,
    },
  };
}

function deriveIdleBuses(
  active: MaintenanceItem[],
  history: HistoryItem[]
): IdleBusItem[] {
  const activeSet = new Set(active.map((m) => m.busNo.toUpperCase()));
  const latestMap = new Map<string, IdleBusItem>();
  for (const h of history) {
    const key = h.busNo.toUpperCase();
    if (activeSet.has(key)) continue;
    const existing = latestMap.get(key);
    if (!existing || h.dateRepaired >= existing.lastDateRepaired) {
      latestMap.set(key, {
        busNo: h.busNo,
        lastDateRepaired: h.dateRepaired,
        lastRemarks: h.remarks,
      });
    }
  }
  return Array.from(latestMap.values()).sort((a, b) =>
    b.lastDateRepaired.localeCompare(a.lastDateRepaired)
  );
}

export function applyOptimisticAction(
  current: AppData,
  action: QueueActionType,
  payload: SaveMaintenancePayload | DeleteMaintenancePayload,
  markPending = false
): AppData {
  const md = current.maintenanceData;
  let maintenance = [...md.maintenance];
  let maintenanceHistory = [...md.maintenanceHistory];
  let idleBuses = [...md.idleBuses];
  let busList = [...md.busList];

  if (action === 'saveMaintenance') {
    const p = payload as SaveMaintenancePayload;
    const busNo = p.busNo.trim();
    const date = normalizeDateYMD(p.date);
    const remarks = p.remarks.trim();
    const rowId = p.tempRowId || `pending_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    const newItem: MaintenanceItem = {
      rowId,
      date,
      busNo,
      remarks,
      isPendingSync: markPending,
    };
    maintenance = [newItem, ...maintenance];
    idleBuses = idleBuses.filter((b) => b.busNo.toUpperCase() !== busNo.toUpperCase());
    if (!busList.some((b) => b.toUpperCase() === busNo.toUpperCase())) {
      busList = [...busList, busNo];
    }
  } else if (action === 'deleteMaintenance') {
    const p = payload as DeleteMaintenancePayload;
    const targetIdx = maintenance.findIndex(
      (item) => String(item.rowId) === String(p.rowId)
    );
    const matched = targetIdx >= 0 ? maintenance[targetIdx] : null;
    if (targetIdx >= 0) {
      maintenance.splice(targetIdx, 1);
    }
    const busNo = matched?.busNo || p.busNo || '';
    const dateEntered = matched?.date || p.dateEntered || getTodayYMD();
    const remarks = matched?.remarks || p.remarks || '';
    const dateRepaired = getTodayYMD();
    const totalDays = computeDaysInRepair(dateEntered, dateRepaired);

    if (busNo) {
      const historyEntry: HistoryItem = {
        id: `hist_opt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        busNo,
        dateEntered,
        dateRepaired,
        totalDays,
        remarks,
        isPendingSync: markPending,
      };
      maintenanceHistory = [historyEntry, ...maintenanceHistory];

      const stillActive = maintenance.some(
        (m) => m.busNo.toUpperCase() === busNo.toUpperCase()
      );
      if (!stillActive) {
        idleBuses = [
          {
            busNo,
            lastDateRepaired: dateRepaired,
            lastRemarks: remarks,
          },
          ...idleBuses.filter((b) => b.busNo.toUpperCase() !== busNo.toUpperCase()),
        ];
      }
    }
  }

  return {
    maintenanceData: {
      maintenance,
      maintenanceHistory,
      idleBuses,
      counts: {
        activeMaintenance: maintenance.length,
        totalRepaired: maintenanceHistory.length,
        idleBuses: idleBuses.length,
      },
      busList,
    },
    lists: current.lists,
  };
}

export function applyPendingQueueToData(base: AppData, queue: PendingAction[]): AppData {
  let result = base;
  for (const item of queue) {
    result = applyOptimisticAction(result, item.action, item.payload, true);
  }
  return result;
}

export async function fetchMaintenanceData(apiUrl: string): Promise<AppData> {
  const response = await fetch(apiUrl, {
    method: 'GET',
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} while fetching data`);
  }
  const json = await response.json();
  return normalizeAppData(json);
}

export async function postAppsScriptAction(
  apiUrl: string,
  action: string,
  payload: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({action, payload}),
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} from server`);
  }
  const text = await response.text();
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    return {success: true, raw: text};
  }
}

export function verifyOfflineCredentials(username: string, password: string): UserRole | null {
  const u = username.trim().toLowerCase();
  const p = password;
  if (u === 'admin' && p === 'admin88') return 'ADMIN';
  if (u === 'guest' && p === 'guest') return 'GUEST';
  return null;
}

export async function authenticateUser(
  apiUrl: string,
  username: string,
  password: string,
  isOnline: boolean
): Promise<SessionUser> {
  const cleanUser = username.trim();
  if (!cleanUser || !password) {
    throw new Error('Please enter both username and password.');
  }

  if (isOnline) {
    try {
      const res = await postAppsScriptAction(apiUrl, 'login', {
        username: cleanUser,
        password,
      });

      const explicitFail =
        res.success === false ||
        res.ok === false ||
        res.authenticated === false ||
        res.status === 'error';

      if (explicitFail) {
        // Still allow exact offline demo credentials if server explicitly rejects?
        // No: if server explicitly says wrong password, surface message unless offline fallback matches?
        // Wait: Apps Script might validate the same admin/admin88 & guest/guest, or custom users.
        // If server explicitly returns an error message, throw it so wrong passwords fail properly.
        const errMsg =
          typeof res.message === 'string'
            ? res.message
            : typeof res.error === 'string'
            ? res.error
            : 'Invalid username or password.';
        throw new Error(errMsg);
      }

      const rawRole = String(res.role ?? res.userRole ?? res.access ?? '').toUpperCase();
      let role: UserRole = 'GUEST';
      if (rawRole.includes('ADMIN')) {
        role = 'ADMIN';
      } else if (rawRole.includes('GUEST')) {
        role = 'GUEST';
      } else {
        const offlineRole = verifyOfflineCredentials(cleanUser, password);
        if (offlineRole) {
          role = offlineRole;
        }
      }

      return {
        username: cleanUser,
        role,
        loggedInAt: new Date().toISOString(),
        authMode: 'online',
      };
    } catch (err) {
      // If it was an explicit invalid credentials error from server, rethrow it
      if (err instanceof Error && err.message !== 'Failed to fetch' && !err.message.startsWith('HTTP ')) {
        // Check if network/CORS issue or explicit server rejection
        const lower = err.message.toLowerCase();
        if (lower.includes('invalid') || lower.includes('wrong') || lower.includes('password') || lower.includes('unauthorized')) {
          throw err;
        }
      }
      // Network/CORS fallback to offline credentials
      const fallbackRole = verifyOfflineCredentials(cleanUser, password);
      if (fallbackRole) {
        return {
          username: cleanUser,
          role: fallbackRole,
          loggedInAt: new Date().toISOString(),
          authMode: 'offline',
        };
      }
      throw new Error('Unable to reach server and credentials did not match offline accounts.');
    }
  }

  // Offline login path
  const offlineRole = verifyOfflineCredentials(cleanUser, password);
  if (!offlineRole) {
    throw new Error('Offline login failed. Use admin / admin88 or guest / guest.');
  }
  return {
    username: cleanUser,
    role: offlineRole,
    loggedInAt: new Date().toISOString(),
    authMode: 'offline',
  };
}
