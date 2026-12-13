// Pure: splitting the trip list around today. Dates are YYYY-MM-DD strings.
import type { Trip } from '../types';

/** Upcoming: not over yet (soonest first). Past: the rest, newest first, undated ones last. */
export function splitTrips(trips: Trip[], today: string): { upcoming: Trip[]; past: Trip[] } {
  const last = (t: Trip) => t.end || t.start;
  const upcoming = trips.filter((t) => last(t) >= today).sort((a, b) => (a.start || a.end).localeCompare(b.start || b.end));
  const past = trips.filter((t) => !(last(t) >= today)).sort((a, b) => (b.start || '').localeCompare(a.start || ''));
  return { upcoming, past };
}
