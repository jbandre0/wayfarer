import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COUNTRIES } from '../src/data/countries';

describe('built-in country names', () => {
  it('match the map data (else run: node scripts/build-countries.mjs)', () => {
    const t = JSON.parse(readFileSync('public/data/a0.topo.json', 'utf8'));
    const geoms = (Object.values(t.objects)[0] as { geometries: { type: string | null; properties: { c: string; n?: string; s?: number; ct?: string } }[] }).geometries;
    const fromMap = geoms.filter((g) => g.type).map((g) => [g.properties.c, g.properties.n || 'Unnamed', g.properties.s ? 1 : 0, g.properties.ct || '']);
    const byCode = (a: unknown[], b: unknown[]) => String(a[0]).localeCompare(String(b[0]));
    expect([...COUNTRIES].sort(byCode)).toEqual(fromMap.sort(byCode));
  });
});
