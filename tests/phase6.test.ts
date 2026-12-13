import { describe, expect, it } from 'vitest';
import { backupDue } from '../src/state/backupDue';
import { continentProgress } from '../src/state/continents';
import { km, nearbyPlaces, nearestCity } from '../src/state/here';
import { timeline } from '../src/state/timeline';
import type { Place, Trip, Visit } from '../src/types';

const place = (id: string, name: string, country: string, lon: number | null, lat: number | null) => ({ id, name, country, lon, lat }) as Place;

describe("I'm here now", () => {
  const cities: [string, string, string, number, number, number][] = [
    ['Lisbon', 'PRT', 'Lisboa', -9.14, 38.72, 500000],
    ['Porto', 'PRT', 'Porto', -8.61, 41.15, 200000],
    ['Badajoz', 'ESP', 'Extremadura', -6.97, 38.88, 150000],
  ];
  it('measures distance', () => {
    expect(Math.round(km(-9.14, 38.72, -8.61, 41.15))).toBeGreaterThan(270);
    expect(km(0, 0, 0, 0)).toBe(0);
  });
  it('takes the closest city of the same country, or none', () => {
    expect(nearestCity(cities, -9.2, 38.7, 'PRT')?.[0]).toBe('Lisbon');
    expect(nearestCity(cities, -7.2, 38.88, 'PRT')).toBeUndefined();
  });
  it('offers places pinned nearby, and unpinned ones named like the city', () => {
    const places = [place('far', 'Porto', 'PRT', -8.61, 41.15), place('near', 'Belém', 'PRT', -9.21, 38.7), place('nopin', 'lisbon', 'PRT', null, null), place('other', 'Lisbon', 'USA', null, null)];
    expect(nearbyPlaces(places, -9.14, 38.72, 'PRT', 'Lisbon').map((p) => p.id)).toEqual(['nopin', 'near']);
  });
});

describe('timeline', () => {
  const trip = (id: string, start: string) => ({ id, start, end: '', placeIds: [] }) as unknown as Trip;
  const visit = (id: string, start: string, tripId = '') => ({ id, start, end: '', tripId }) as Visit;
  it('lists newest first by year, a trip standing for its own visits', () => {
    const r = timeline([trip('t', '2026-05-01'), trip('undatedTrip', '')], [visit('onTrip', '2026-05-02', 't'), visit('old', '2024-03-01'), visit('new', '2026-09-01'), visit('nodate', ''), visit('onUndated', '2025-01-01', 'undatedTrip')]);
    expect(r.years.map(([y, e]) => [y, e.map((x) => x.trip?.id ?? x.visit?.id)])).toEqual([
      ['2026', ['new', 't']],
      ['2025', ['onUndated']],
      ['2024', ['old']],
    ]);
    expect(r.undated).toBe(2);
  });
});

describe('continent progress', () => {
  it('counts sovereign countries only, furthest along first', () => {
    const r = continentProgress(
      [['PRT', 'Portugal', 1, 'Europe'], ['ESP', 'Spain', 1, 'Europe'], ['JPN', 'Japan', 1, 'Asia'], ['XXX', 'Rock', 0, 'Asia'], ['MDV', 'Maldives', 1, 'Seven seas (open ocean)']],
      (c) => c === 'JPN' || c === 'PRT',
    );
    expect(r).toEqual([
      { name: 'Asia', visited: 1, total: 1 },
      { name: 'Europe', visited: 1, total: 2 },
      { name: 'Ocean islands', visited: 0, total: 1 },
    ]);
  });
});

describe('backup reminder', () => {
  const today = '2026-12-13';
  it('waits until there is something to lose', () => {
    expect(backupDue({}, today, 4)).toBe(false);
    expect(backupDue({}, today, 5)).toBe(true);
  });
  it('asks again after 90 days, and keeps quiet while snoozed', () => {
    expect(backupDue({ last: '2026-12-01' }, today, 9)).toBe(false);
    expect(backupDue({ last: '2026-09-01' }, today, 9)).toBe(true);
    expect(backupDue({ snooze: '2027-01-01' }, today, 9)).toBe(false);
  });
});
