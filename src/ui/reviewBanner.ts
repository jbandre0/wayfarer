import { html, nothing } from 'lit-html';
import { reviewBanner } from '../state/review';
import { S } from '../state/state';
import { todayStr } from '../utils/format';
import { goSub } from './tabs';

/** The way into Year in review, on Places and Stats. Larger in December and January. */
export function yearBanner(chosen = '') {
  const b = reviewBanner(S, todayStr(), chosen);
  if (!b) return nothing;
  return html`<button class="rvbanner ${b.prominent ? 'big' : ''}" @click=${() => goSub('stats', b.year)}><span class="grow"><b>Your ${b.year} in review</b>${
    b.prominent ? html`<small>Where you went, what you did, and the best of it.</small>` : nothing
  }</span><span aria-hidden="true">›</span></button>`;
}
