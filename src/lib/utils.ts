import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, startOfWeek, addDays, differenceInCalendarDays } from 'date-fns';
import type { SecondaryCurrency, StageDefinition, UserProfile } from '../types/diary';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function uid(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`;
}

export function todayKey(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export function getWeekStartKey(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return format(startOfWeek(dt, { weekStartsOn: 1 }), 'yyyy-MM-dd');
}

export function getWeekDates(weekStartStr: string): string[] {
  const [y, m, d] = weekStartStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return Array.from({ length: 7 }, (_, i) => format(addDays(dt, i), 'yyyy-MM-dd'));
}

export function formatReadableDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return format(new Date(y, m - 1, d), 'EEEE, MMM d, yyyy');
}

export function formatShortDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return format(new Date(y, m - 1, d), 'MMM d');
}

export function getActiveStage(dateStr: string, stages: StageDefinition[]): StageDefinition | undefined {
  if (stages.length === 0) return undefined;
  const exact = stages.find((s) => dateStr >= s.startDate && dateStr <= s.endDate);
  if (exact) return exact;
  if (dateStr < stages[0].startDate) return stages[0];
  return stages[stages.length - 1];
}

export function formatUsd(amount: number, showDecimals = false): string {
  const abs = Math.abs(amount);
  const formatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(abs);
  return amount < 0 ? `-${formatted}` : formatted;
}

export function formatSecondaryCurrency(
  amountUsd: number,
  currency: SecondaryCurrency,
  usdToInr: number,
  usdToPkr: number
): string | null {
  if (currency === 'NONE') return null;
  if (currency === 'INR') {
    const val = amountUsd * usdToInr;
    return `₹${Math.round(val).toLocaleString('en-IN')}`;
  }
  const val = amountUsd * usdToPkr;
  return `Rs ${Math.round(val).toLocaleString('en-PK')}`;
}

export function formatCurrencyPair(amountUsd: number, profile: UserProfile): {
  primary: string;
  secondary: string | null;
} {
  return {
    primary: formatUsd(amountUsd),
    secondary: formatSecondaryCurrency(
      amountUsd,
      profile.secondaryCurrency,
      profile.usdToInr,
      profile.usdToPkr
    ),
  };
}

export function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function computeDaysLeftIn2027(fromDateStr: string): number {
  const [y, m, d] = fromDateStr.split('-').map(Number);
  const from = new Date(y, m - 1, d);
  const end = new Date(2027, 11, 31);
  return Math.max(0, differenceInCalendarDays(end, from));
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}
