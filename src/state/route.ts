// Pure geometry for drawing a trip's route on the flat chart.

export interface XY {
  x: number;
  y: number;
}

/**
 * The lines to draw between stops, in projected (zoom 1) coordinates. A hop that is shorter across the date line
 * (more than 180° of longitude apart) leaves one edge of the chart and comes back in at the other: it is returned
 * twice, shifted by the chart's width, and the caller clips to the chart.
 */
export function routeLegs(stops: (XY & { lon: number })[], worldW: number): [XY, XY][] {
  const legs: [XY, XY][] = [];
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1];
    const b = stops[i];
    const d = b.lon - a.lon;
    const shift = d > 180 ? -worldW : d < -180 ? worldW : 0;
    legs.push([{ x: a.x, y: a.y }, { x: b.x + shift, y: b.y }]);
    if (shift) legs.push([{ x: a.x - shift, y: a.y }, { x: b.x, y: b.y }]);
  }
  return legs;
}

/** A box around the stops (lon0, lat0, lon1, lat1) with room around it, never tighter than a few degrees. */
export function routeBox(stops: { lon: number; lat: number }[]): [number, number, number, number] {
  const span = (v: number[], min: number, lo: number, hi: number): [number, number] => {
    const a = Math.min(...v);
    const b = Math.max(...v);
    const half = Math.max(min, (b - a) * 1.25) / 2;
    const mid = (a + b) / 2;
    return [Math.max(lo, mid - half), Math.min(hi, mid + half)];
  };
  const [x0, x1] = span(stops.map((s) => s.lon), 8, -180, 180);
  const [y0, y1] = span(stops.map((s) => s.lat), 5, -72, 84);
  return [x0, y0, x1, y1];
}
