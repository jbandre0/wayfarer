import { describe, expect, it } from 'vitest';
import { placeCard, union } from '../src/ui/tourPlace';
import { iosWeb } from '../src/utils/install';

const view = { w: 1280, h: 800 };
const card = { w: 340, h: 220 };

describe('placeCard', () => {
  it('centres when there is nothing to point at', () => {
    expect(placeCard(null, card, view)).toEqual({ x: 470, y: 290, side: null, at: 0 });
  });
  it('goes right of a rail button, arrow level with it', () => {
    const p = placeCard({ x: 5, y: 300, w: 70, h: 60 }, card, view);
    expect(p).toMatchObject({ x: 91, side: 'left' });
    expect(p.y + p.at).toBe(330);
  });
  it('goes left of a button at the right edge', () => {
    expect(placeCard({ x: 1200, y: 40, w: 50, h: 50 }, card, view)).toMatchObject({ x: 844, y: 10, side: 'right' });
  });
  it('goes above a wide target along the bottom', () => {
    expect(placeCard({ x: 200, y: 600, w: 900, h: 180 }, card, view)).toMatchObject({ y: 364, side: 'bottom' });
  });
  it('goes below a wide target along the top', () => {
    expect(placeCard({ x: 200, y: 20, w: 900, h: 60 }, card, view)).toMatchObject({ y: 96, side: 'top' });
  });
  it('docks away from the target when no side has room', () => {
    const phone = { w: 375, h: 500 };
    expect(placeCard({ x: 60, y: 200, w: 300, h: 290 }, card, phone)).toMatchObject({ y: 10, side: null });
    expect(placeCard({ x: 60, y: 10, w: 300, h: 290 }, card, phone)).toMatchObject({ y: 270, side: null });
  });
});

describe('union', () => {
  it('surrounds every box', () => {
    expect(union([{ x: 10, y: 10, w: 10, h: 10 }, { x: 40, y: 5, w: 10, h: 10 }])).toEqual({ x: 10, y: 5, w: 40, h: 15 });
    expect(union([])).toBeNull();
  });
});

describe('iosWeb', () => {
  const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1';
  const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15';
  it('is on for an iPhone browser', () => {
    expect(iosWeb(iphone, false)).toBe(true);
  });
  it('is off once it is a home-screen app', () => {
    expect(iosWeb(iphone, true)).toBe(false);
  });
  it('is off on a desktop browser', () => {
    expect(iosWeb(mac, false)).toBe(false);
    expect(iosWeb('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131', false)).toBe(false);
    expect(iosWeb('Mozilla/5.0 (Linux; Android 14) Chrome/131 Mobile', false)).toBe(false);
  });
  it('catches an iPad, which claims to be a Mac with a touch screen', () => {
    expect(iosWeb(mac, false, 5)).toBe(true);
    expect(iosWeb(mac, true, 5)).toBe(false);
  });
});
