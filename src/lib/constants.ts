export const DEFAULT_API_URL =
  'https://script.google.com/macros/s/AKfycby_Ql2c4cvuYVzneDsIF-T1GbwObV6dw0r1t-gPK8-oyj_QDpHXctolQItXA0xmSWOB/exec';

export const STORAGE_KEYS = {
  SESSION: 'ab_liner_session_v1',
  API_URL: 'ab_liner_api_url_v1',
} as const;

export function getTodayYMD(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function normalizeDateYMD(raw: unknown): string {
  if (!raw) return getTodayYMD();
  const str = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return str;
  }
  // Handle ISO strings like 2026-12-01T16:00:00.000Z or MM/DD/YYYY
  const isoMatch = str.match(/^(\d{4}-\d{2}-\d{2})T/);
  if (isoMatch) {
    const parsed = new Date(str);
    if (!Number.isNaN(parsed.getTime())) {
      const y = parsed.getFullYear();
      const m = String(parsed.getMonth() + 1).padStart(2, '0');
      const d = String(parsed.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
    return isoMatch[1];
  }
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return str;
}

export function computeDaysInRepair(dateEnteredYMD: string, referenceYMD?: string): number {
  const startStr = normalizeDateYMD(dateEnteredYMD);
  const endStr = referenceYMD ? normalizeDateYMD(referenceYMD) : getTodayYMD();
  const [sy, sm, sd] = startStr.split('-').map(Number);
  const [ey, em, ed] = endStr.split('-').map(Number);
  if (!sy || !sm || !sd || !ey || !em || !ed) return 0;
  const startUtc = Date.UTC(sy, sm - 1, sd);
  const endUtc = Date.UTC(ey, em - 1, ed);
  const diff = Math.floor((endUtc - startUtc) / (1000 * 60 * 60 * 24));
  return Math.max(0, diff);
}

export interface DaysBadgeMeta {
  label: string;
  className: string;
  dotColor: string;
}

export function getDaysBadgeMeta(days: number): DaysBadgeMeta {
  if (days <= 0) {
    return {
      label: 'Today',
      className: 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40',
      dotColor: 'bg-emerald-400',
    };
  }
  if (days <= 2) {
    return {
      label: `${days} ${days === 1 ? 'day' : 'days'}`,
      className: 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40',
      dotColor: 'bg-emerald-400',
    };
  }
  if (days <= 5) {
    return {
      label: `${days} days`,
      className: 'bg-amber-400/15 text-amber-300 border border-amber-400/40',
      dotColor: 'bg-amber-400',
    };
  }
  return {
    label: `${days} days`,
    className: 'bg-[#EF5350]/20 text-[#FF8A80] border border-[#EF5350]/50',
    dotColor: 'bg-[#EF5350]',
  };
}

export function formatTimestamp(isoString: string | null): string {
  if (!isoString) return 'Never synced';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
