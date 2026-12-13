// Pure: how many of each continent's countries you have been to.
export interface Continent {
  name: string;
  visited: number;
  total: number;
}

/** Sovereign countries only (the same ones as the "countries of 204" count); the furthest along comes first. */
export function continentProgress(countries: [string, string, number, string][], visited: (code: string) => boolean): Continent[] {
  const m = new Map<string, Continent>();
  for (const [code, , sovereign, continent] of countries) {
    if (!sovereign) continue;
    const name = continent === 'Seven seas (open ocean)' ? 'Ocean islands' : continent;
    const c = m.get(name) ?? { name, visited: 0, total: 0 };
    c.total++;
    if (visited(code)) c.visited++;
    m.set(name, c);
  }
  return [...m.values()].sort((a, b) => b.visited / b.total - a.visited / a.total || a.name.localeCompare(b.name));
}
