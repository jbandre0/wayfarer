// The "Add" button in the menu: a short way to each form from any screen.
import { html, render } from 'lit-html';
import { CATS } from '../constants';
import { cn } from '../map/geo';
import { fold } from '../state/search';
import { placeById, S } from '../state/state';
import type { Place } from '../types';
import { closeModal, modal } from '../ui/modal';
import { route } from '../ui/tabs';
import { $ } from '../utils/dom';
import { todayStr } from '../utils/format';
import { foodModal } from './food';
import { hereModal } from './here';
import { expModal } from './log';
import { visitModal } from './place';
import { placeModal } from './places';

export function quickAdd() {
  // On a place's page, a visit or a dish is for that place.
  const r = route();
  const here = r.tab === 'places' && r.sub ? placeById(r.sub) : undefined;
  const forPlace = (title: string, then: (p: Place) => void) => (here ? then(here) : pickPlace(title, then));
  const item = (label: string, hint: string, go: () => void) => html`<button class="qitem" @click=${go}><b>${label}</b><span>${hint}</span></button>`;
  modal(
    html`<h2>Add</h2><div id="qlist"></div><div class="acts"><span class="sp"></span><button class="btn ghost" id="qcancel">Close</button></div>`,
    (box) => {
      $('#qcancel', box).onclick = closeModal;
      render(
        html`${item("I'm here now", 'Find where you are and mark it visited today', hereModal)}${item('Place', 'Somewhere you have been or want to go', () => placeModal(null))}${item(
          'Visit',
          here ? 'A time you were in ' + here.name : 'A time you were at one of your places',
          () => forPlace('Which place did you visit?', (p) => visitModal(p.id)),
        )}${item('Food', here ? 'Something you tried in ' + here.name : 'Something you tried somewhere', () => forPlace('Where did you try it?', (p) => foodModal(p)))}${item(
          'Experience',
          'A hike, a museum, a stranger who changed your day',
          () => expModal(null, { cat: CATS[1], date: todayStr(), placeId: here?.id ?? '' }),
        )}`,
        $('#qlist', box),
      );
    },
  );
}

function pickPlace(title: string, then: (p: Place) => void) {
  modal(
    html`<h2>${title}</h2><input type="search" id="qq" placeholder="Search your places…" autocomplete="off"><div id="qres" style="margin-top:8px"></div><div class="acts"><button class="btn ghost" id="qnew">+ New place</button><span class="sp"></span><button class="btn ghost" id="qcancel">Close</button></div>`,
    (box) => {
      $('#qcancel', box).onclick = closeModal;
      $('#qnew', box).onclick = () => placeModal(null);
      const inp = $<HTMLInputElement>('#qq', box);
      const recent = S.places.slice().sort((a, b) => (b.lastVisit || b.firstVisit || '').localeCompare(a.lastVisit || a.firstVisit || ''));
      const draw = () => {
        const q = fold(inp.value.trim());
        const list = (q ? recent.filter((p) => fold(p.name + ' ' + p.regionName + ' ' + cn(p.country)).includes(q)) : recent).slice(0, 8);
        render(
          list.length
            ? html`${list.map((p) => html`<button class="qitem" @click=${() => then(p)}><b>${p.name}</b><span>${[p.regionName, cn(p.country)].filter(Boolean).join(', ')}</span></button>`)}`
            : html`<div class="s" style="color:var(--muted)">${S.places.length ? 'No place matches.' : 'You have no places yet.'}</div>`,
          $('#qres', box),
        );
      };
      inp.oninput = draw;
      draw();
    },
  );
}
