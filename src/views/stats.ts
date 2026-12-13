import { html, nothing, render } from 'lit-html';
import { cn, Geo, isSovereign } from '../map/geo';
import { axes, D, S } from '../state/state';
import { $ } from '../utils/dom';
import { days, overall, yearOf } from '../utils/format';
import { livedText } from '../state/summary';
import { money, spendByCurrency } from '../state/costs';
import { hbars, sec, type Row } from '../ui/bars';
import { yearBanner } from '../ui/reviewBanner';
import { go, goSub, route } from '../ui/tabs';
import { openPlace } from './place';
import { COUNTRIES } from '../data/countries';
import { continentProgress } from '../state/continents';
import { shareMap } from './share';
import { renderReview } from './review';

let sy = 'all';


export function renderStats() {
  const rt = route();
  if (rt.tab === 'stats' && /^\d{4}$/.test(rt.sub)) return renderReview(rt.sub);
  const years = Array.from(
    new Set([...S.visits.flatMap((v) => [yearOf(v.start), yearOf(v.end)]), ...S.exps.map((x) => yearOf(x.date)), ...S.trips.map((t) => yearOf(t.start))].filter(Boolean)),
  ).sort().reverse();
  const inY = (d: string) => sy === 'all' || yearOf(d) === sy;
  /** A visit counts in a year if it starts or ends in it (undated visits only count in "All time"). */
  const vInY = (v: { start: string; end: string }) => sy === 'all' || yearOf(v.start) === sy || yearOf(v.end) === sy;
  const V = S.visits.filter(vInY);
  const placeIdsInY = new Set(V.map((v) => v.placeId));
  const P = S.places.filter((p) => placeIdsInY.has(p.id));
  const placeOf = new Map(S.places.map((p) => [p.id, p]));
  const sumBy = (vals: [string, number][]) => {
    const m: Record<string, number> = {};
    vals.forEach(([k, x]) => (m[k] = (m[k] || 0) + x));
    return Object.keys(m).filter((k) => m[k] > 0).sort((a, b) => m[b] - m[a]);
  };
  const nightsBy: [string, number][] = V.filter((v) => v.tier !== 'live').map((v) => [placeOf.get(v.placeId)?.country || '', +v.nights || 0]);
  const nightsTotal = nightsBy.reduce((a, [, x]) => a + x, 0);
  const nightsRows = (() => {
    const m: Record<string, number> = {};
    nightsBy.forEach(([c, x]) => (m[c] = (m[c] || 0) + x));
    return sumBy(nightsBy).slice(0, 10).map((c): Row => [cn(c), m[c]]);
  })();
  const livedBy: [string, number][] = V.filter((v) => v.tier === 'live').map((v) => [placeOf.get(v.placeId)?.country || '', +v.monthsLived || 0]);
  const livedRows = (() => {
    const m: Record<string, number> = {};
    livedBy.forEach(([c, x]) => (m[c] = (m[c] || 0) + x));
    return sumBy(livedBy).map((c): Row => [cn(c), m[c], livedText(m[c])]);
  })();
  const visitsPerYear: Row[] = years
    .slice()
    .reverse()
    .map((y): Row => [y, S.visits.filter((v) => yearOf(v.start || v.end) === y).length])
    .filter((r) => r[1] > 0);
  // Years with no days away are left out: a row of zero says nothing.
  const roadRows = years
    .slice()
    .reverse()
    .map((y): Row => [y, S.trips.filter((t) => yearOf(t.start) === y).reduce((a, t) => a + days(t.start, t.end), 0)])
    .filter((r) => r[1] > 0);
  const X = S.exps.filter((x) => inY(x.date));
  const T = S.trips.filter((t) => inY(t.start));
  const nC = Object.keys(D.cty).filter((c) => D.cty[c].rank > 0 && isSovereign(c)).length;
  const nR = Object.keys(D.reg).filter((k) => D.reg[k].rank > 0).length;
  const tripDays = T.reduce((a, t) => a + days(t.start, t.end), 0);
  const spend = spendByCurrency(T);

  const top = S.places
    .filter((p) => overall(p.ratings) > 0 && (sy === 'all' || placeIdsInY.has(p.id)))
    .sort((a, b) => overall(b.ratings) - overall(a.ratings))
    .slice(0, 6);
  const av: Row[] = axes()
    .map((a): Row => {
      const v = S.places.map((p) => p.ratings && p.ratings[a.id]).filter(Boolean) as number[];
      const mean = v.length ? v.reduce((x, y) => x + y, 0) / v.length : 0;
      return [a.name, mean, v.length ? mean.toFixed(1) + '/10' : '–'];
    })
    .filter((r) => r[1] > 0);
  const counts = (items: string[]): Row[] => {
    const c: Record<string, number> = {};
    items.forEach((i) => (c[i] = (c[i] || 0) + 1));
    return Object.keys(c).sort((a, b) => c[b] - c[a]).map((k): Row => [k, c[k]]);
  };
  const cr = counts(X.map((x) => x.cat));
  const lr = counts(T.flatMap((t) => t.languages || []));
  const cr2 = counts(P.map((p) => p.country)).slice(0, 8).map((r): Row => [cn(r[0]), r[1]]);

  const continents = () => {
    const list = continentProgress(COUNTRIES, (c) => (D.cty[c]?.rank || 0) > 0);
    if (!list.some((c) => c.visited)) return nothing;
    return html`<div class="continents">${sec('Countries by continent (all time)', hbars(list.map((c): Row => [c.name, (c.visited / c.total) * 100, c.visited + ' of ' + c.total]), 100))}</div>`;
  };

  // Rank has no menu button, so Stats shows the top of it and the way in.
  const ranking = () => {
    if (!S.places.length) return nothing;
    const best = S.places.filter((p) => p.matches > 0 && p.tier && p.tier !== 'want').sort((a, b) => b.elo - a.elo).slice(0, 3);
    return sec(
      'Your ranking',
      html`${best.map((p, i) => html`<div class="vrow" role="button" tabindex="0" @click=${() => openPlace(p.id)}><span class="medal rknum">${i + 1}</span><div class="grow"><div>${p.name}</div></div></div>`)}${
        best.length ? nothing : html`<div class="s" style="color:var(--muted)">Put two places head to head and your favourites sort themselves out.</div>`
      }<button class="btn ghost sm" style="margin-top:8px" @click=${() => go('rank')}>Rank places ›</button>`,
    );
  };

  render(
    html`<div class="bar"><h2>Stats</h2>${S.places.length ? html`<button class="btn ghost sm" @click=${shareMap}>Share my map</button>` : nothing}<select id="sy" style="width:130px" @change=${(e: Event) => {
      sy = (e.target as HTMLSelectElement).value;
      renderStats();
    }}><option value="all">All time</option>${years.map((y) => html`<option>${y}</option>`)}</select></div>${yearBanner(sy === 'all' ? '' : sy)}<div class="grid"><div class="kpi"><b>${nC}</b><span>countries of ${Geo.sov} (all time)</span></div>${nR ? html`<div class="kpi"><b>${nR}</b><span>states / provinces (all time)</span></div>` : nothing}<div class="kpi"><b>${P.length}</b><span>places visited${sy === 'all' ? '' : ' in ' + sy}</span></div><div class="kpi"><b>${V.length}</b><span>visits${sy === 'all' ? '' : ' in ' + sy}</span></div>${
      nightsTotal ? html`<div class="kpi"><b>${nightsTotal.toLocaleString()}</b><span>nights away${sy === 'all' ? '' : ' in ' + sy}</span></div>` : nothing
    }<div class="kpi"><b>${X.length}</b><span>experiences logged</span></div><div class="kpi"><b>${T.length}</b><span>trips</span></div><div class="kpi"><b>${tripDays}</b><span>days on the road</span></div>${
      spend.map((x) => html`<div class="kpi"><b>${money(x.actual, x.currency)}</b><span>${'spent' + (x.days ? ' · ' + money(x.actual / x.days, x.currency) + ' per day' : '')}</span></div>`)
    }</div>${continents()}${ranking()}${top.length ? sec('Top rated places', hbars(top.map((p): Row => [p.name, overall(p.ratings), overall(p.ratings).toFixed(1) + '/10']), 10)) : nothing}${
      av.length ? sec('Average rating by trait (all places)', hbars(av, 10)) : nothing
    }${
      sy === 'all' && roadRows.length
        ? sec('Days on the road by year', hbars(roadRows))
        : nothing
    }${nightsRows.length ? sec('Nights by country' + (sy === 'all' ? '' : ' in ' + sy), hbars(nightsRows)) : nothing}${
      livedRows.length ? sec('Time lived by country' + (sy === 'all' ? '' : ' (visits in ' + sy + ')'), hbars(livedRows)) : nothing
    }${sy === 'all' && visitsPerYear.length ? sec('Visits by year', hbars(visitsPerYear)) : nothing}${cr.length ? sec('Experiences by type', hbars(cr)) : nothing}${lr.length ? sec('Languages used (trips)', hbars(lr)) : nothing}${
      cr2.length ? sec('Most places by country' + (sy === 'all' ? '' : ' in ' + sy), hbars(cr2)) : nothing
    }${!S.places.length && !S.exps.length && !S.trips.length ? html`<div class="empty">Stats show up once you log some places, experiences and trips.</div>` : nothing}`,
    $('#c-stats'),
  );
  $<HTMLSelectElement>('#sy').value = sy;
}
