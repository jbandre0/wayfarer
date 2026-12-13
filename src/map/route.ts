// A trip's route on the chart: dashed ink line between numbered stops, on the moving layer.
import * as d3 from 'd3';
import { placeById, S } from '../state/state';
import { routeLegs } from '../state/route';
import type { Place, Trip } from '../types';
import { Geo } from './geo';
import { M } from './mapState';

export interface Stop {
  lon: number;
  lat: number;
  /** No pin on the place: drawn at its region or capital. */
  approx: boolean;
}

function stopAt(p: Place): Stop | null {
  if (p.lon != null && p.lat != null) return { lon: p.lon, lat: p.lat, approx: false };
  const region = p.regionKey ? Geo.a1ByK.get(p.regionKey) : undefined;
  const cap = Geo.atlas[p.country]?.cap;
  const country = Geo.a0ByC.get(p.country);
  const at: [number, number] | null = region ? d3.geoCentroid(region) : cap ? [cap[1], cap[2]] : country ? d3.geoCentroid(country) : null;
  return at ? { lon: at[0], lat: at[1], approx: true } : null;
}

export const tripStops = (t: Trip): Stop[] =>
  (t.placeIds || []).map((id) => placeById(id)).filter((p) => !!p).map(stopAt).filter((s) => !!s);

/** Keep the shown route in step with edits; drop it when its trip is gone. */
export function refreshRoute() {
  if (!M.route) return;
  const t = S.trips.find((x) => x.id === M.route!.tripId);
  M.route = t ? { tripId: t.id, name: t.name, stops: tripStops(t) } : null;
}

const RED = '#8e2d24';

export function drawRoute(g: CanvasRenderingContext2D, T: number) {
  const r = M.route;
  if (!r || !M.proj) return;
  const t = M.t;
  const sx = (x: number) => t.x + x * t.k;
  const sy = (y: number) => t.y + y * t.k;
  const pts = r.stops.map((s) => {
    const q = M.proj!([s.lon, s.lat])!;
    return { x: q[0], y: q[1], lon: s.lon };
  });
  const n = M.neat;
  g.save();
  g.beginPath();
  g.rect(sx(n.x0), sy(n.y0), (n.x1 - n.x0) * t.k, (n.y1 - n.y0) * t.k);
  g.clip();
  g.lineCap = 'round';
  const legs = routeLegs(pts, n.x1 - n.x0);
  const trace = () => {
    g.beginPath();
    for (const [a, b] of legs) {
      g.moveTo(sx(a.x), sy(a.y));
      g.lineTo(sx(b.x), sy(b.y));
    }
  };
  // A pale bed under the ink, so the line reads over any colour.
  trace();
  g.strokeStyle = 'rgba(246,236,203,.9)';
  g.lineWidth = 6;
  g.stroke();
  trace();
  g.strokeStyle = RED;
  g.lineWidth = 2.6;
  g.setLineDash([9, 7]);
  g.lineDashOffset = -T * 14;
  g.stroke();
  g.setLineDash([]);
  g.restore();

  // Numbered stops; ones on top of each other share a marker ("1, 4").
  const marks: { x: number; y: number; n: number[] }[] = [];
  pts.forEach((p, i) => {
    const x = sx(p.x);
    const y = sy(p.y);
    const near = marks.find((m) => Math.hypot(m.x - x, m.y - y) < 18);
    if (near) near.n.push(i + 1);
    else marks.push({ x, y, n: [i + 1] });
  });
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '13px "IM Fell English SC",Georgia,serif';
  for (const m of marks) {
    const label = m.n.length > 3 ? m.n.slice(0, 2).join(', ') + '…' : m.n.join(', ');
    const w = Math.max(20, g.measureText(label).width + 12);
    g.beginPath();
    g.roundRect(m.x - w / 2, m.y - 10, w, 20, 10);
    g.fillStyle = '#f6eccb';
    g.fill();
    g.strokeStyle = RED;
    g.lineWidth = 2;
    g.stroke();
    g.fillStyle = '#2e2217';
    g.fillText(label, m.x, m.y + 1);
  }
  g.textBaseline = 'alphabetic';
}
