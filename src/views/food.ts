// The short "Add food" form and the "Food tried" section of a place page.
import { html, nothing } from 'lit-html';
import { foodsAt, isLocal, withLocal } from '../state/food';
import { removeWithUndo, S, upsert } from '../state/state';
import type { Experience, Place } from '../types';
import { closeModal, modal } from '../ui/modal';
import { of10 } from '../ui/bars';
import { toast } from '../ui/toast';
import { $ } from '../utils/dom';
import { uid } from '../utils/format';

export function foodSection(p: Place) {
  const foods = foodsAt(S.exps, p.id);
  return html`<div class="sec"><h3>Food tried</h3>${
    foods.length
      ? foods.map(
          (x) => html`<div class="vrow" role="button" tabindex="0" @click=${() => foodModal(p, x)}><div class="grow"><div>${isLocal(x) ? html`<span class="localstar" role="img" aria-label="Local specialty" title="Local specialty">★</span> ` : nothing}${x.title}</div>${x.score ? html`<div class="s">${x.score}</div>` : nothing}</div><span class="score mono">${x.rating ? of10(x.rating) : '–'}</span></div>`,
        )
      : html`<div class="s" style="color:var(--muted)">Nothing yet. Note what you ate here, especially what you can't get anywhere else.</div>`
  }<button class="btn ghost sm" style="margin-top:10px" @click=${() => foodModal(p)}>+ Add food</button></div>`;
}

export function foodModal(p: Place, existing?: Experience) {
  const x: Experience = existing
    ? JSON.parse(JSON.stringify(existing))
    : { id: uid(), type: 'exp', title: '', cat: 'Food', placeId: p.id, date: '', time: '', rating: 0, score: '', notes: '', tags: [] };
  modal(
    html`<h2>${existing ? 'Edit food' : 'Add food'}</h2><div class="s" style="color:var(--muted);margin-bottom:10px">In ${p.name}</div><div class="f"><label for="fdt">What you tried</label><input type="text" id="fdt" .value=${x.title} placeholder="Lamb tagine"></div><div class="f"><label for="fdw">Where</label><input type="text" id="fdw" .value=${x.score} placeholder="Restaurant, stall, a friend's house"></div><div class="f"><label for="fdr">Rating</label><div class="ax" style="grid-template-columns:1fr 28px"><input type="range" min="0" max="10" step="1" id="fdr" .value=${String(x.rating || 0)}><b id="fdrv">${x.rating || '–'}</b></div></div><div class="f"><label for="fdn">Notes</label><textarea id="fdn" .value=${x.notes ?? ''}></textarea></div><label class="wl" style="margin:2px 0 10px"><input type="checkbox" id="fdl" .checked=${isLocal(x)}> Local specialty ★</label><div class="f"><label for="fdd">Date (optional)</label><input type="date" id="fdd" .value=${x.date}></div><div class="acts">${
      existing ? html`<button class="btn danger" id="fddel">Delete</button>` : nothing
    }<span class="sp"></span><button class="btn ghost" id="fdcancel">Cancel</button><button class="btn accent" id="fdsave">Save</button></div>`,
    (box) => {
      const g = <T extends HTMLElement = HTMLInputElement>(id: string) => $<T>('#' + id, box);
      g('fdr').oninput = () => {
        g('fdrv').textContent = +g('fdr').value > 0 ? g('fdr').value : '–';
      };
      g('fdcancel').onclick = closeModal;
      if (existing) {
        const del = g('fddel');
        del.onclick = () => {
            removeWithUndo('exps', x.id, 'Dish');
            closeModal();
          };
      }
      g('fdsave').onclick = () => {
        const title = g('fdt').value.trim();
        if (!title) { toast('What did you try?'); return; }
        x.title = title;
        x.score = g('fdw').value.trim();
        x.rating = +g('fdr').value;
        x.notes = g<HTMLTextAreaElement>('fdn').value;
        x.tags = withLocal(x.tags, g('fdl').checked);
        x.date = g('fdd').value;
        upsert('exps', x);
        closeModal();
        toast('Saved');
      };
    },
  );
}
