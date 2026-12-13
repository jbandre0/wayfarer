import { describe, expect, it } from 'vitest';
import { routeBox, routeLegs } from '../src/state/route';
import { tripDays, tripWhen } from '../src/state/trips';
import type { Trip } from '../src/types';

const trip = (start = '', end = ''): Trip => ({ id: 't', type: 'trip', name: 't', start, end, placeIds: [], transport: '', cost: '', currency: 'USD', languages: [], words: '', notes: '' });

describe('tripWhen', () => {
  const today = '2026-12-13';
  it('counts down to an upcoming trip, across years', () => {
    expect(tripWhen(trip('2026-12-14'), today)).toBe('Tomorrow');
    expect(tripWhen(trip('2027-01-02', '2027-01-09'), today)).toBe('In 20 days');
  });
  it('says which day of a trip you are on', () => {
    expect(tripWhen(trip('2026-12-11', '2026-12-20'), today)).toBe('Day 3 of 10');
    expect(tripWhen(trip('2026-12-13'), today)).toBe('Today');
  });
  it('is empty for past and undated trips', () => {
    expect(tripWhen(trip('2026-11-01', '2026-11-03'), today)).toBe('');
    expect(tripWhen(trip(), today)).toBe('');
  });
  it('counts both ends', () => {
    expect(tripDays(trip('2026-12-30', '2027-01-02'))).toBe(4);
    expect(tripDays(trip())).toBe(0);
  });
});

describe('route geometry', () => {
  it('joins stops in order', () => {
    const legs = routeLegs([{ x: 0, y: 0, lon: -10 }, { x: 5, y: 1, lon: 0 }, { x: 9, y: 2, lon: 8 }], 360);
    expect(legs).toEqual([[{ x: 0, y: 0 }, { x: 5, y: 1 }], [{ x: 5, y: 1 }, { x: 9, y: 2 }]]);
  });
  it('goes the short way across the date line, from both edges', () => {
    // Los Angeles (-118) to Tokyo (140): west over the Pacific, not east over Europe.
    const legs = routeLegs([{ x: 62, y: 0, lon: -118 }, { x: 320, y: 0, lon: 140 }], 360);
    expect(legs).toEqual([[{ x: 62, y: 0 }, { x: -40, y: 0 }], [{ x: 422, y: 0 }, { x: 320, y: 0 }]]);
  });
  it('keeps room around a single stop', () => {
    expect(routeBox([{ lon: 10, lat: 50 }])).toEqual([6, 47.5, 14, 52.5]);
  });
});
