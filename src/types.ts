export type UserRole = 'ADMIN' | 'GUEST';

export interface SessionUser {
  username: string;
  role: UserRole;
  loggedInAt: string;
  authMode: 'online' | 'offline';
}

export interface MaintenanceItem {
  rowId: string | number;
  date: string; // YYYY-MM-DD
  busNo: string;
  remarks: string;
  isPendingSync?: boolean;
}

export interface HistoryItem {
  id: string;
  busNo: string;
  dateEntered: string; // YYYY-MM-DD
  dateRepaired: string; // YYYY-MM-DD
  totalDays: number;
  remarks: string;
  isPendingSync?: boolean;
}

export interface IdleBusItem {
  busNo: string;
  lastDateRepaired: string;
  lastRemarks: string;
}

export interface MaintenanceCounts {
  activeMaintenance: number;
  totalRepaired: number;
  idleBuses: number;
}

export interface MaintenanceData {
  maintenance: MaintenanceItem[];
  maintenanceHistory: HistoryItem[];
  idleBuses: IdleBusItem[];
  counts: MaintenanceCounts;
  busList: string[];
}

export interface AppData {
  maintenanceData: MaintenanceData;
  lists: {
    buses: string[];
  };
}

export type QueueActionType = 'saveMaintenance' | 'deleteMaintenance';

export interface SaveMaintenancePayload {
  date: string;
  busNo: string;
  remarks: string;
  tempRowId?: string;
}

export interface DeleteMaintenancePayload {
  rowId: string | number;
  busNo?: string;
  dateEntered?: string;
  remarks?: string;
}

export interface PendingAction {
  id: string;
  action: QueueActionType;
  payload: SaveMaintenancePayload | DeleteMaintenancePayload;
  createdAt: string;
  summary: string;
  lastError?: string;
}

export type ActiveTab = 'shop' | 'idle' | 'history' | 'sync';
