import { describe, expect, it } from 'vitest';
import { reviewBanner } from '../src/state/review';
import { splitTrips } from '../src/state/trips';
import type { Trip } from '../src/types';

const trip = (id: string, start = '', end = ''): Trip => ({ id, type: 'trip', name: id, start, end, placeIds: [], transport: '', cost: '', currency: 'USD', languages: [], words: '', notes: '' });

describe('splitTrips', () => {
  it('puts trips not over yet first, soonest first; undated ones last in the past', () => {
    const r = splitTrips([trip('old', '2024-01-01', '2024-01-05'), trip('later', '2027-06-01'), trip('now', '2026-12-10', '2026-12-20'), trip('none'), trip('recent', '2026-11-01', '2026-11-03')], '2026-12-13');
    expect(r.upcoming.map((t) => t.id)).toEqual(['now', 'later']);
    expect(r.past.map((t) => t.id)).toEqual(['recent', 'old', 'none']);
  });
});

describe('reviewBanner', () => {
  const d = (...dates: string[]) => ({ places: [], visits: [], exps: [], trips: dates.map((x, i) => trip('t' + i, x)) });
  it('is prominent in December (this year) and January (last year)', () => {
    expect(reviewBanner(d('2026-03-01'), '2026-12-13')).toEqual({ year: '2026', prominent: true });
    expect(reviewBanner(d('2026-03-01'), '2027-01-05')).toEqual({ year: '2026', prominent: true });
  });
  it('otherwise offers the latest past year quietly, and nothing without data', () => {
    expect(reviewBanner(d('2024-03-01', '2028-01-01'), '2026-07-01')).toEqual({ year: '2024', prominent: false });
    expect(reviewBanner(d(), '2026-12-13')).toBeNull();
  });
  it('follows the year picked on Stats', () => {
    expect(reviewBanner(d('2024-03-01', '2026-01-01'), '2026-07-01', '2024')).toEqual({ year: '2024', prominent: false });
  });
});
