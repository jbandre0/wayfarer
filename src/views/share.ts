// "Share my map": a picture of the countries you have been to, with the totals, to send to someone.
import * as d3 from 'd3';
import { html } from 'lit-html';
import { RANK } from '../constants';
import { COUNTRIES } from '../data/countries';
import { fitChart } from '../map/chart';
import { Geo, isSovereign } from '../map/geo';
import { continentProgress } from '../state/continents';
import { D, S } from '../state/state';
import { closeModal, modal } from '../ui/modal';
import { toast } from '../ui/toast';
import { whenGeo } from '../ui/whenGeo';
import { $ } from '../utils/dom';
import { todayStr } from '../utils/format';

const W = 1600;
const H = 1200;
const INK = '#2e2217';
/** By tier rank 1..4: layover, day trip, stayed, lived. */
const FILL = ['', '#a9cfae', '#7ab897', '#478f76', '#1f4f43'];
const NAME = 'wayfarer-map.png';

function paint(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#f1e4bd';
  g.fillRect(0, 0, W, H);
  g.strokeStyle = INK;
  g.lineWidth = 3;
  g.strokeRect(24, 24, W - 48, H - 48);
  g.lineWidth = 1;
  g.strokeRect(36, 36, W - 72, H - 72);

  g.fillStyle = INK;
  g.textAlign = 'center';
  g.font = '64px "IM Fell English SC",Georgia,serif';
  g.fillText('Where I Have Been', W / 2, 122);

  const fit = fitChart({ x: 60, y: 156, w: W - 120, h: 800 });
  const n = fit.neat;
  const path = d3.geoPath(d3.geoMercator().scale(fit.scale).translate(fit.translate).precision(0), g);
  g.fillStyle = '#cfd8c4';
  g.fillRect(n.x0, n.y0, n.x1 - n.x0, n.y1 - n.y0);
  g.save();
  g.beginPath();
  g.rect(n.x0, n.y0, n.x1 - n.x0, n.y1 - n.y0);
  g.clip();
  g.lineJoin = 'round';
  g.lineWidth = 0.8;
  g.strokeStyle = 'rgba(46,34,23,.7)';
  for (const f of Geo.a0) {
    g.beginPath();
    path(f);
    g.fillStyle = FILL[D.cty[f.properties.c]?.rank || 0] || '#f6ecc9';
    g.fill();
    g.stroke();
  }
  g.restore();
  g.strokeStyle = INK;
  g.lineWidth = 2;
  g.strokeRect(n.x0, n.y0, n.x1 - n.x0, n.y1 - n.y0);

  const nC = Object.keys(D.cty).filter((c) => D.cty[c].rank > 0 && isSovereign(c)).length;
  const nR = Object.keys(D.reg).filter((k) => D.reg[k].rank > 0).length;
  const nK = continentProgress(COUNTRIES, (c) => (D.cty[c]?.rank || 0) > 0).filter((c) => c.visited).length;
  const nP = S.places.filter((p) => p.tier && p.tier !== 'want').length;
  const totals: [number, string][] = [
    [nC, nC === 1 ? 'country' : 'countries'],
    [nR, nR === 1 ? 'province' : 'provinces'],
    [nP, nP === 1 ? 'place' : 'places'],
    [nK, nK === 1 ? 'continent' : 'continents'],
  ];
  totals.forEach(([v, label], i) => {
    const x = 60 + ((W - 120) / totals.length) * (i + 0.5);
    g.fillStyle = INK;
    g.font = '76px "IM Fell English SC",Georgia,serif';
    g.fillText(String(v), x, 1052);
    g.font = 'italic 30px "IM Fell English",Georgia,serif';
    g.fillText(label, x, 1092);
  });

  // The key, for the kinds of visit that appear.
  const used = new Set(Object.values(D.cty).map((a) => a.rank));
  const key = ([['layover', 'Layover'], ['day', 'Day trip'], ['stay', 'Stayed'], ['live', 'Lived']] as const).filter(([id]) => used.has(RANK[id]));
  g.textAlign = 'left';
  g.font = '24px "IM Fell English SC",Georgia,serif';
  let x = W / 2 - key.reduce((a, [, label]) => a + g.measureText(label).width + 64, 0) / 2;
  for (const [id, label] of key) {
    g.fillStyle = FILL[RANK[id]];
    g.fillRect(x, 1122, 26, 18);
    g.strokeStyle = INK;
    g.lineWidth = 1;
    g.strokeRect(x, 1122, 26, 18);
    g.fillStyle = INK;
    g.fillText(label, x + 34, 1139);
    x += g.measureText(label).width + 64;
  }
  g.textAlign = 'right';
  g.font = 'italic 24px "IM Fell English",Georgia,serif';
  g.fillText('Wayfarer · ' + todayStr().slice(0, 4), W - 56, H - 46);
  return canvas;
}

export function shareMap(): void {
  if (!Geo.ready) return whenGeo(shareMap);
  const canvas = paint();
  canvas.toBlob((blob) => {
    if (!blob) return toast("Couldn't draw the picture");
    const file = new File([blob], NAME, { type: 'image/png' });
    const canShare = !!navigator.canShare?.({ files: [file] });
    const src = canvas.toDataURL('image/png');
    modal(
      html`<h2>Share my map</h2><img class="sharepic" src=${src} alt="Map of the countries you have been to, with totals"><div class="acts"><span class="sp"></span><button class="btn ghost" id="shclose">Close</button><a class="btn ${canShare ? 'ghost' : 'accent'}" id="shsave" href=${src} download=${NAME}>Save image</a>${
        canShare ? html`<button class="btn accent" id="shgo">Share</button>` : ''
      }</div>`,
      (box) => {
        $('#shclose', box).onclick = closeModal;
        if (canShare)
          $('#shgo', box).onclick = () => {
            // A cancelled share sheet is not an error.
            navigator.share({ files: [file] }).catch(() => {});
          };
      },
    );
  }, 'image/png');
}
