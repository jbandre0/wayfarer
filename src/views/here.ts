// "I'm here now": asks the device where it is (only when tapped) and logs a visit dated today.
import { html, nothing, render } from 'lit-html';
import { TIERS } from '../constants';
import { cn, Geo, locate } from '../map/geo';
import { nearbyPlaces, nearestCity } from '../state/here';
import { S, upsert } from '../state/state';
import type { Place, Tier } from '../types';
import { closeModal, modal } from '../ui/modal';
import { toast } from '../ui/toast';
import { whenGeo } from '../ui/whenGeo';
import { $ } from '../utils/dom';
import { todayStr } from '../utils/format';
import { newVisit, openPlace, saveVisit } from './place';
import { newPlace } from './places';

const FAIL: Record<number, string> = {
  1: "Location is blocked for this site. Allow it in your browser or phone settings, then try again.",
  2: "Your device couldn't work out where it is. Try again outside or with Wi-Fi on.",
  3: 'Finding your location took too long. Try again.',
};

export function hereModal(): void {
  if (!Geo.ready) return whenGeo(hereModal);
  modal(
    html`<h2>I'm here now</h2><div id="here"><div class="s" style="color:var(--muted)">Finding where you are…</div></div><div class="acts"><span class="sp"></span><button class="btn ghost" id="hcancel">Close</button></div>`,
    (box) => {
      $('#hcancel', box).onclick = closeModal;
      const out = $('#here', box);
      const fail = (msg: string) => render(html`<div class="s">${msg}</div>`, out);
      if (!navigator.geolocation) return fail("This browser can't share your location.");
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (out.isConnected) found(out, pos.coords.longitude, pos.coords.latitude);
        },
        (err) => fail(FAIL[err.code] || FAIL[2]),
        { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 },
      );
    },
  );
}

function found(out: HTMLElement, lon: number, lat: number) {
  const at = locate(lon, lat);
  if (!at) {
    render(html`<div class="s">That spot isn't on land in the map data, so there is nothing to mark.</div>`, out);
    return;
  }
  const city = nearestCity(Geo.cities, lon, lat, at.country);
  const region = at.regionKey ? Geo.a1ByK.get(at.regionKey)?.properties.n ?? '' : '';
  const near = nearbyPlaces(S.places, lon, lat, at.country, city?.[0] ?? '');
  let tier: Tier = 'stay';

  /** Log today's visit, creating the place first if it is new, then show its page. */
  const log = (p: Place) => {
    const today = todayStr();
    saveVisit(newVisit(p.id, { tier, start: today, end: tier === 'day' ? today : '' }));
    closeModal();
    openPlace(p.id);
    toast('Marked ' + p.name + ' for today');
  };
  const add = () => {
    const name = $<HTMLInputElement>('#hname', out).value.trim();
    if (!name) return toast('Name the place');
    // The city's own coordinates when there is one, else yours rounded to about a kilometre.
    const p: Place = Object.assign(newPlace(), {
      name,
      country: at.country,
      regionKey: at.regionKey,
      regionName: region,
      lon: city ? city[3] : Math.round(lon * 100) / 100,
      lat: city ? city[4] : Math.round(lat * 100) / 100,
    });
    upsert('places', p);
    log(p);
  };

  render(
    html`<div style="margin-bottom:10px">You are in <b>${[city?.[0], region, cn(at.country)].filter((x, i, a) => x && a.indexOf(x) === i).join(', ')}</b>.</div>
      <div class="f"><label for="htier">What kind of visit</label><select id="htier" @change=${(e: Event) => (tier = (e.target as HTMLSelectElement).value as Tier)}>${TIERS.filter((t) => t.id !== 'live').map(
        (t) => html`<option value=${t.id} ?selected=${t.id === tier}>${t.label}</option>`,
      )}</select></div>
      ${near.length
        ? html`<div class="lbl">Already in your places</div>${near.map((p) => html`<button class="btn accent" style="display:block;margin:0 0 6px" @click=${() => log(p)}>Add today's visit to ${p.name}</button>`)}<div class="lbl" style="margin-top:14px">Or somewhere new</div>`
        : nothing}
      <div class="f"><label for="hname">Name of the new place</label><input type="text" id="hname" .value=${city?.[0] ?? region}></div>
      <button class="btn ${near.length ? 'ghost' : 'accent'}" @click=${add}>Add it with today's visit</button>`,
    out,
  );
}
