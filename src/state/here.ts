// Pure: what is near a point, for "I'm here now".
import type { Place } from '../types';
import { fold } from './search';

/** [name, country, region name, lon, lat, population], as in cities.json. */
type City = [string, string, string, number, number, number];

export function km(lon1: number, lat1: number, lon2: number, lat2: number): number {
  const r = Math.PI / 180;
  const a = Math.sin(((lat2 - lat1) * r) / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(((lon2 - lon1) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** The closest listed city of this country within `maxKm`. */
export function nearestCity(cities: City[], lon: number, lat: number, country: string, maxKm = 40): City | undefined {
  let best = maxKm;
  let found: City | undefined;
  for (const c of cities) {
    if (c[1] !== country) continue;
    const d = km(lon, lat, c[3], c[4]);
    if (d <= best) {
      best = d;
      found = c;
    }
  }
  return found;
}

/**
 * Places you already have that are probably here: pinned within 25 km (nearest first), or without a pin but named
 * like the city you are in.
 */
export function nearbyPlaces(places: Place[], lon: number, lat: number, country: string, city: string): Place[] {
  const name = fold(city);
  return places
    .map((p): [Place, number] => {
      if (p.lon != null && p.lat != null) return [p, km(lon, lat, p.lon, p.lat)];
      return [p, name && p.country === country && fold(p.name) === name ? 0 : Infinity];
    })
    .filter(([, d]) => d <= 25)
    .sort((a, b) => a[1] - b[1])
    .map(([p]) => p)
    .slice(0, 4);
}
