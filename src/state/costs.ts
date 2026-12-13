// Pure: trip costs. A trip has one total (`cost`) in its own currency; nothing is converted. Budgets and itemised
// expenses were removed from the app: what is stored in those columns is only read and written back untouched.

import type { Expense, Trip } from '../types';
import { days } from '../utils/format';

const COST_CATS = ['Transport', 'Lodging', 'Food', 'Activities', 'Other'] as const;
const CAT_SET = new Set<string>(COST_CATS);

const amount = (v: unknown): number => {
  const n = typeof v === 'string' ? Number(v.trim()) : typeof v === 'number' ? v : NaN;
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0;
};
const cat = (v: unknown): string => (typeof v === 'string' && CAT_SET.has(v) ? v : 'Other');

/** Anything -> `{category: amount}` with known categories and positive amounts only. */
export function cleanBudget(v: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
  for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
    const n = amount(x);
    if (n && CAT_SET.has(k)) out[k] = n;
  }
  return out;
}

/** Anything -> a clean expense list (positive amounts, known categories, valid dates, ids kept or made). */
export function cleanExpenses(v: unknown): Expense[] {
  if (!Array.isArray(v)) return [];
  const out: Expense[] = [];
  v.forEach((x, i) => {
    if (!x || typeof x !== 'object') return;
    const r = x as Record<string, unknown>;
    const n = amount(r.amount);
    if (!n) return;
    out.push({
      id: typeof r.id === 'string' && r.id ? r.id : 'x' + i,
      date: typeof r.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.date) ? r.date : '',
      cat: cat(r.cat),
      note: typeof r.note === 'string' ? r.note.trim().slice(0, 200) : '',
      amount: n,
    });
  });
  return out;
}

export interface TripCost {
  currency: string;
  actual: number;
  /** Days the trip lasts (0 without dates). */
  days: number;
  /** Actual per day of the trip (0 without dates). */
  perDay: number;
}

export function tripCost(t: Pick<Trip, 'cost' | 'currency' | 'start' | 'end'>): TripCost {
  const actual = amount(t.cost);
  const d = days(t.start, t.end);
  return { currency: (t.currency || '').trim(), actual, days: d, perDay: d && actual ? actual / d : 0 };
}

export interface CurrencyTotal {
  currency: string;
  actual: number;
  /** Days of the trips that have spending (for cost per day). */
  days: number;
}

/** Spending summed per currency (never mixed). Largest first. */
export function spendByCurrency(trips: Trip[]): CurrencyTotal[] {
  const m = new Map<string, CurrencyTotal>();
  for (const t of trips) {
    const c = tripCost(t);
    if (!c.actual) continue;
    const cur = m.get(c.currency) || { currency: c.currency, actual: 0, days: 0 };
    cur.actual += c.actual;
    cur.days += c.days;
    m.set(c.currency, cur);
  }
  return [...m.values()].sort((a, b) => b.actual - a.actual);
}

export const money = (n: number, currency: string) => (currency ? currency + ' ' : '') + Math.round(n).toLocaleString();
