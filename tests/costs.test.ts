import { describe, expect, it } from 'vitest';
import { cleanBudget, cleanExpenses, spendByCurrency, tripCost } from '../src/state/costs';
import { rowToTrip, tripToRow } from '../src/state/rows';
import { yearReview } from '../src/state/review';
import type { Trip } from '../src/types';

const trip = (o: Partial<Trip> = {}): Trip => ({ id: '11111111-1111-4111-8111-111111111111', type: 'trip', name: 'T', start: '2024-03-01', end: '2024-03-10', placeIds: [], transport: '', cost: '', currency: 'SEK', languages: [], words: '', notes: '', ...o });

describe('cleaning', () => {
  it('keeps only known categories and positive amounts', () => {
    expect(cleanBudget({ Food: '300', Lodging: 0, Bogus: 5, Other: -2, Transport: 'x' })).toEqual({ Food: 300 });
    expect(cleanBudget(null)).toEqual({});
    expect(cleanBudget([1])).toEqual({});
  });
  it('cleans expenses', () => {
    const x = cleanExpenses([{ id: 'a', date: '2024-03-02', cat: 'Food', note: ' lunch ', amount: '12.345' }, { cat: 'Weird', amount: 5 }, { amount: 0 }, null, 'x']);
    expect(x).toEqual([
      { id: 'a', date: '2024-03-02', cat: 'Food', note: 'lunch', amount: 12.35 },
      { id: 'x1', date: '', cat: 'Other', note: '', amount: 5 },
    ]);
    expect(cleanExpenses(undefined)).toEqual([]);
  });
});

describe('tripCost', () => {
  it('is the single total, divided by days', () => {
    expect(tripCost(trip({ cost: '1250.5' }))).toEqual({ currency: 'SEK', actual: 1250.5, days: 10, perDay: 125.05 });
    expect(tripCost(trip({ cost: 50, start: '', end: '' })).perDay).toBe(0);
  });
  it('leaves stored itemised expenses out', () => {
    expect(tripCost(trip({ expenses: [{ id: '1', date: '', cat: 'Food', note: '', amount: 10 }] })).actual).toBe(0);
  });
});

describe('totals per currency', () => {
  it('never mixes currencies', () => {
    const r = spendByCurrency([trip({ cost: 100 }), trip({ cost: 50 }), trip({ cost: 70, currency: 'EUR', end: '2024-03-01' }), trip()]);
    expect(r).toEqual([{ currency: 'SEK', actual: 150, days: 20 }, { currency: 'EUR', actual: 70, days: 1 }]);
  });
  it('shows up in the year review', () => {
    const r = yearReview({ places: [], visits: [], exps: [], trips: [trip({ cost: 100 })] }, '2024');
    expect(r.spend).toEqual([{ currency: 'SEK', actual: 100, days: 10 }]);
    expect(yearReview({ places: [], visits: [], exps: [], trips: [trip({ cost: 100 })] }, '2023').spend).toEqual([]);
  });
});

describe('rows', () => {
  it('round-trips budget and expenses; empty ones are stored as null', () => {
    const t = trip({ budget: { Food: 100 }, expenses: [{ id: 'a', date: '2024-03-02', cat: 'Food', note: 'n', amount: 5 }] });
    const row = tripToRow(t, 'u');
    expect(row.budget).toEqual({ Food: 100 });
    expect(rowToTrip(row).expenses).toEqual(t.expenses);
    const bare = tripToRow(trip(), 'u');
    expect(bare.budget).toBeNull();
    expect(bare.expenses).toBeNull();
    expect(rowToTrip(bare).budget).toEqual({});
  });
});
