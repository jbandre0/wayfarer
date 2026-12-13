// Pure: visits and trips as one list in date order, newest first, grouped by year.
import type { Trip, Visit } from '../types';

export type Entry = { date: string; trip: Trip; visit?: undefined } | { date: string; visit: Visit; trip?: undefined };

export function timeline(trips: Trip[], visits: Visit[]): { years: [string, Entry[]][]; undated: number } {
  const dated = trips.filter((t) => t.start || t.end);
  const inTrip = new Set(dated.map((t) => t.id));
  // A visit made on a dated trip is told by the trip's own line.
  const loose = visits.filter((v) => !inTrip.has(v.tripId));
  const all: Entry[] = [
    ...dated.map((t): Entry => ({ date: t.start || t.end, trip: t })),
    ...loose.filter((v) => v.start || v.end).map((v): Entry => ({ date: v.start || v.end, visit: v })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  const years: [string, Entry[]][] = [];
  for (const e of all) {
    const y = e.date.slice(0, 4);
    if (years[years.length - 1]?.[0] === y) years[years.length - 1][1].push(e);
    else years.push([y, [e]]);
  }
  return { years, undated: loose.filter((v) => !v.start && !v.end).length + trips.length - dated.length };
}
