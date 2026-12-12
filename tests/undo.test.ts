import { beforeEach, describe, expect, it } from 'vitest';
import { removeItem, S, setState } from '../src/state/state';
import type { Experience, Place, Trip, Visit } from '../src/types';

const place = (id: string): Place => ({ id, type: 'place', name: id, country: 'SWE', regionKey: '', regionName: '', lon: null, lat: null, wishlist: false, tier: '', firstVisit: '', lastVisit: '', nights: '', ratings: {}, notes: '', tags: [], elo: 1500, matches: 0 });
const visit = (id: string, placeId: string, tripId = ''): Visit => ({ id, type: 'visit', placeId, tripId, tier: 'stay', start: '2026-01-01', end: '2026-01-03', nights: 2, monthsLived: '', notes: '' });
const exp = (id: string, placeId: string): Experience => ({ id, type: 'exp', title: id, cat: 'Food', placeId, date: '', time: '', rating: 5, score: '', notes: '', tags: [] });
const trip = (id: string): Trip => ({ id, type: 'trip', name: id, start: '', end: '', placeIds: [], transport: '', cost: '', currency: 'USD', languages: [], words: '', notes: '' });

describe('undoing a delete', () => {
  beforeEach(() => {
    setState({ places: [place('a'), place('b')], visits: [visit('v1', 'a'), visit('v2', 'b', 't1')], exps: [exp('e1', 'a')], trips: [trip('t1')] });
  });

  it('brings a place back with its visits and experiences', () => {
    const undo = removeItem('places', 'a');
    expect(S.places.map((p) => p.id)).toEqual(['b']);
    expect(S.visits.map((v) => v.id)).toEqual(['v2']);
    undo();
    expect(S.places.map((p) => p.id).sort()).toEqual(['a', 'b']);
    expect(S.visits.map((v) => v.id).sort()).toEqual(['v1', 'v2']);
    expect(S.exps.find((x) => x.id === 'e1')?.placeId).toBe('a');
  });

  it('brings a trip back and re-links its visits', () => {
    const undo = removeItem('trips', 't1');
    expect(S.visits.find((v) => v.id === 'v2')?.tripId).toBe('');
    undo();
    expect(S.trips.map((t) => t.id)).toEqual(['t1']);
    expect(S.visits.find((v) => v.id === 'v2')?.tripId).toBe('t1');
  });

  it('undo twice does not duplicate', () => {
    const undo = removeItem('exps', 'e1');
    undo();
    undo();
    expect(S.exps.filter((x) => x.id === 'e1')).toHaveLength(1);
  });
});
