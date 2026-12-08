// Food tried at a place (pure, tested). A dish is an ordinary experience with category "Food": the dish is its title,
// where you had it is its `score` ("Details") field, and "local specialty" is the tag "local". No columns of its own.
import type { Experience } from '../types';

export const LOCAL_TAG = 'local';

export const isFood = (x: Experience) => x.cat === 'Food';
export const isLocal = (x: Experience) => (x.tags || []).some((t) => t.toLowerCase() === LOCAL_TAG);

/** The tags with "local" on or off, leaving the others alone. */
export function withLocal(tags: string[], on: boolean): string[] {
  const rest = (tags || []).filter((t) => t.toLowerCase() !== LOCAL_TAG);
  return on ? [...rest, LOCAL_TAG] : rest;
}

/** Dishes tried at a place: best rated first, then by name. */
export function foodsAt(exps: Experience[], placeId: string): Experience[] {
  return exps.filter((x) => x.placeId === placeId && isFood(x)).sort((a, b) => (b.rating || 0) - (a.rating || 0) || a.title.localeCompare(b.title));
}
