// #places/timeline: visits and trips in date order.
import { html, nothing, render } from 'lit-html';
import { TLABEL } from '../constants';
import { cn } from '../map/geo';
import { placeById, S } from '../state/state';
import { timeline, type Entry } from '../state/timeline';
import { tripWhen } from '../state/trips';
import { flagBox } from '../ui/flag';
import { go } from '../ui/tabs';
import { $ } from '../utils/dom';
import { fmtDate, todayStr } from '../utils/format';
import { openPlace } from './place';
import { openTrip } from './trip';

function row(e: Entry) {
  if (e.trip) {
    const t = e.trip;
    const names = (t.placeIds || []).map((id) => placeById(id)?.name).filter(Boolean);
    const soon = tripWhen(t, todayStr());
    return html`<div class="vrow" role="button" tabindex="0" @click=${() => openTrip(t.id)}><span class="pill trip">Trip</span><div class="grow"><div>${t.name}${soon ? html` <span class="pill soon">${soon}</span>` : nothing}</div><div class="s">${[fmtDate(e.date) + (t.end && t.end !== e.date ? ' to ' + fmtDate(t.end) : ''), names.join(' → ')].filter(Boolean).join(' · ')}</div></div></div>`;
  }
  const v = e.visit;
  const p = placeById(v.placeId);
  if (!p) return nothing;
  return html`<div class="vrow" role="button" tabindex="0" @click=${() => openPlace(p.id)}>${flagBox(p.country)}<div class="grow"><div>${p.name}</div><div class="s">${[fmtDate(e.date) + (v.end && v.end !== e.date ? ' to ' + fmtDate(v.end) : ''), cn(p.country)].join(' · ')}</div></div><span class="pill t-${v.tier}">${TLABEL[v.tier]}</span></div>`;
}

export function renderTimeline() {
  const { years, undated } = timeline(S.trips, S.visits);
  render(
    html`<div class="bar"><button class="btn ghost sm" @click=${() => go('places')}>← Places</button><h2>Timeline</h2></div>${
      years.length ? years.map(([y, entries]) => html`<div class="sec"><h3>${y}</h3>${entries.map(row)}</div>`) : html`<div class="empty">Visits and trips with dates show up here, newest first.</div>`
    }${undated ? html`<div class="s" style="color:var(--muted)">${undated} without dates ${undated === 1 ? 'is' : 'are'} not shown.</div>` : nothing}`,
    $('#c-places'),
  );
}
