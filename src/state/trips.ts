// Pure: splitting the trip list around today. Dates are YYYY-MM-DD strings.
import type { Trip } from '../types';

const dayNo = (d: string) => Math.round(Date.parse(d + 'T00:00:00Z') / 86400000);

/** Days on the trip, counting both ends; 0 without a start. */
export const tripDays = (t: Trip) => (t.start ? Math.max(1, dayNo(t.end || t.start) - dayNo(t.start) + 1) : 0);

/** The countdown: "In 12 days", "Tomorrow", "Today", "Day 3 of 10". Empty for past and undated trips. */
export function tripWhen(t: Trip, today: string): string {
  if (!t.start) return '';
  const until = dayNo(t.start) - dayNo(today);
  if (until > 0) return until === 1 ? 'Tomorrow' : 'In ' + until + ' days';
  if (today > (t.end || t.start)) return '';
  const total = tripDays(t);
  return total > 1 ? 'Day ' + (1 - until) + ' of ' + total : 'Today';
}

/** Upcoming: not over yet (soonest first). Past: the rest, newest first, undated ones last. */
export function splitTrips(trips: Trip[], today: string): { upcoming: Trip[]; past: Trip[] } {
  const last = (t: Trip) => t.end || t.start;
  const upcoming = trips.filter((t) => last(t) >= today).sort((a, b) => (a.start || a.end).localeCompare(b.start || b.end));
  const past = trips.filter((t) => !(last(t) >= today)).sort((a, b) => (b.start || '').localeCompare(a.start || ''));
  return { upcoming, past };
}
