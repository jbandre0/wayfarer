// The trip page (#trips/<id>): read a trip without opening its edit form.
import { html, nothing, render } from 'lit-html';
import { TLABEL } from '../constants';
import { cn } from '../map/geo';
import { tripCost, money } from '../state/costs';
import { placeById, S } from '../state/state';
import { isFood } from '../state/food';
import { tripDays, tripWhen } from '../state/trips';
import { of10 } from '../ui/bars';
import { flagBox } from '../ui/flag';
import { ICONS } from '../ui/icons';
import { go, goSub } from '../ui/tabs';
import { $ } from '../utils/dom';
import { fmtDate, todayStr } from '../utils/format';
import { linkLabel, safeHref } from '../utils/links';
import { expModal } from './log';
import { openPlace } from './place';
import { showRoute } from './route';
import { tripModal } from './trips';

/** Open a trip's page (Trips tab, #trips/<id>). */
export const openTrip = (id: string) => goSub('trips', id);

export function renderTripPage(id: string) {
  const el = $('#c-trips');
  const back = html`<button class="btn ghost sm" @click=${() => go('trips')}>← Trips</button>`;
  const t = S.trips.find((x) => x.id === id);
  if (!t) {
    render(html`<div class="bar">${back}</div><div class="empty">That trip no longer exists.</div>`, el);
    return;
  }
  const stops = (t.placeIds || []).map((pid) => placeById(pid)).filter((p) => !!p);
  const d = tripDays(t);
  const soon = tripWhen(t, todayStr());
  const c = tripCost(t);
  const album = safeHref(t.photoUrl);
  const visits = S.visits.filter((v) => v.tripId === t.id);
  const logged = t.start
    ? S.exps.filter((x) => x.date && x.date >= t.start && x.date <= (t.end || t.start)).sort((a, b) => a.date.localeCompare(b.date))
    : [];
  const kpi = (n: string | number, label: string) => html`<div class="kpi"><b>${n}</b><span>${label}</span></div>`;
  const when = t.start ? fmtDate(t.start) + (t.end && t.end !== t.start ? ' to ' + fmtDate(t.end) : '') : 'No dates yet';

  render(
    html`<div class="bar">${back}<span class="sp" style="flex:1"></span><button class="btn ghost sm" @click=${() => tripModal(t)}>Edit trip</button></div>
      <div class="phead"><div class="grow"><h2>${t.name}</h2><div class="s">${when}</div></div>${soon ? html`<span class="pill soon">${soon}</span>` : nothing}</div>
      ${stops.length || album
        ? html`<div class="acts-row">${stops.length ? html`<button class="btn accent sm" @click=${() => showRoute(t.id)}>Show route on map</button>` : nothing}${
            album ? html`<a class="btn ghost sm" href=${album} target="_blank" rel="noopener noreferrer">${linkLabel(album)} ↗</a>` : nothing
          }</div>`
        : nothing}
      <div class="grid">${d ? kpi(d, d === 1 ? 'day' : 'days') : nothing}${stops.length ? kpi(stops.length, stops.length === 1 ? 'stop' : 'stops') : nothing}${
        c.actual ? kpi(money(c.actual, c.currency), 'total cost') : nothing
      }${c.perDay ? kpi(money(c.perDay, c.currency), 'per day') : nothing}</div>
      <div class="sec"><h3>Route</h3>${
        stops.length
          ? stops.map((p, i) => {
              const v = visits.find((x) => x.placeId === p.id);
              return html`<div class="vrow" role="button" tabindex="0" @click=${() => openPlace(p.id)}><span class="stopn">${i + 1}</span>${flagBox(p.country)}<div class="grow"><div>${p.name}</div><div class="s">${[p.regionName, cn(p.country)].filter(Boolean).join(', ')}</div></div>${v ? html`<span class="pill t-${v.tier}">${TLABEL[v.tier]}</span>` : nothing}</div>`;
            })
          : html`<div class="s" style="color:var(--muted)">No stops yet. Add them with Edit trip.</div>`
      }</div>
      ${t.notes ? html`<div class="sec"><h3>Journal</h3><div class="notes">${t.notes}</div></div>` : nothing}
      ${logged.length
        ? html`<div class="sec"><h3>Logged during this trip</h3>${logged.map(
            (x) => html`<div class="vrow" role="button" tabindex="0" @click=${() => expModal(x)}><div class="grow"><div>${x.title}</div><div class="s">${[isFood(x) ? 'Food' : x.cat, fmtDate(x.date), placeById(x.placeId)?.name].filter(Boolean).join(' · ')}</div></div><span class="score mono">${x.rating ? of10(x.rating) : '–'}</span></div>`,
          )}</div>`
        : nothing}
      ${t.transport || (t.languages || []).length
        ? html`<div class="sec"><h3>Details</h3>${t.transport ? html`<div><b>Transport:</b> ${t.transport}</div>` : nothing}${(t.languages || []).length ? html`<div><b>Languages used:</b> ${t.languages.join(', ')}</div>` : nothing}</div>`
        : nothing}`,
    el,
  );
}
