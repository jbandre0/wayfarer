import { describe, expect, it } from 'vitest';
import { foodsAt, isLocal, withLocal } from '../src/state/food';
import type { Experience } from '../src/types';

const x = (title: string, over: Partial<Experience> = {}): Experience => ({ id: title, type: 'exp', title, cat: 'Food', placeId: 'p1', date: '', time: '', rating: 0, score: '', notes: '', tags: [], ...over });

describe('food tried', () => {
  it('lists only food at that place, best first then by name', () => {
    const exps = [x('Msemen', { rating: 8 }), x('Hike', { cat: 'Hike' }), x('Elsewhere', { placeId: 'p2' }), x('Tagine', { rating: 9 }), x('Harira', { rating: 8 }), x('Bread')];
    expect(foodsAt(exps, 'p1').map((f) => f.title)).toEqual(['Tagine', 'Harira', 'Msemen', 'Bread']);
  });
  it('turns the local tag on and off without touching others', () => {
    expect(withLocal(['spicy'], true)).toEqual(['spicy', 'local']);
    expect(withLocal(['Local', 'spicy'], true)).toEqual(['spicy', 'local']);
    expect(withLocal(['spicy', 'local'], false)).toEqual(['spicy']);
    expect(isLocal(x('a', { tags: ['Local'] }))).toBe(true);
    expect(isLocal(x('a'))).toBe(false);
  });
});
