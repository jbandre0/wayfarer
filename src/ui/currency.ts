import { html } from 'lit-html';
import { CURRENCIES } from '../constants';

/** <option>s for a currency <select>. `current` is selected, and kept even if it is not in the list. */
export function currencyOptions(current: string) {
  const list = CURRENCIES.includes(current) ? CURRENCIES : [current, ...CURRENCIES];
  return list.map((c) => html`<option value=${c} ?selected=${c === current}>${c || '–'}</option>`);
}
