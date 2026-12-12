import { nothing, render, type TemplateResult } from 'lit-html';
import { $ } from '../utils/dom';

let opener: HTMLElement | null = null;
/** What the form looked like right after it opened; null until then. Used to tell if you changed anything. */
let snapshot: string | null = null;

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/** Everything a person can change in the open form: field values plus the visible text (route order, chosen tags). */
function formState(box: HTMLElement): string {
  const parts: string[] = [];
  box.querySelectorAll<HTMLInputElement>('input,select,textarea').forEach((el) => {
    if (el.type === 'search' || el.type === 'file' || el.type === 'button') return;
    parts.push(el.type === 'checkbox' || el.type === 'radio' ? (el.checked ? '1' : '0') : el.value);
  });
  return parts.join('\u0001') + '\u0002' + (box.textContent || '');
}

/** A form (has Save/Cancel buttons) with edits in it. Read-only dialogs and the search box never count. */
const isDirty = (box: HTMLElement) => snapshot !== null && !!box.querySelector('.acts') && formState(box) !== snapshot;

function discardBar(): HTMLElement {
  let bar = document.getElementById('discard');
  if (bar) return bar;
  bar = document.createElement('div');
  bar.id = 'discard';
  bar.setAttribute('role', 'alertdialog');
  bar.setAttribute('aria-label', 'Discard your changes?');
  const msg = document.createElement('span');
  msg.textContent = 'Discard what you typed?';
  const keep = document.createElement('button');
  keep.className = 'btn sm';
  keep.textContent = 'Keep editing';
  keep.onclick = hideDiscard;
  const drop = document.createElement('button');
  drop.className = 'btn danger sm';
  drop.textContent = 'Discard';
  drop.onclick = closeModal;
  bar.append(msg, keep, drop);
  $('#modal').appendChild(bar);
  return bar;
}
const hideDiscard = () => {
  const bar = document.getElementById('discard');
  if (bar) bar.style.display = 'none';
  const box = $('#mbox');
  if (box.isConnected) box.focus({ preventScroll: true });
};

/** Close from the dark backdrop or Escape: ask first if the form has unsaved changes, so a stray click never loses typing. */
function tryClose() {
  const box = $('#mbox');
  if (isDirty(box)) {
    const bar = discardBar();
    bar.style.display = 'flex';
    bar.querySelector<HTMLElement>('button')!.focus();
  } else closeModal();
}

/** Show a modal. `mount` runs after the content is in the DOM, to wire up inputs. */
export function modal(tpl: TemplateResult, mount?: (box: HTMLElement) => void) {
  const box = $('#mbox');
  const m = $('#modal');
  // Remember where focus was (only the first time: a modal opened from inside another one keeps the original).
  if (!m.classList.contains('on')) opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  snapshot = null;
  render(tpl, box);
  const bar = document.getElementById('discard');
  if (bar) bar.style.display = 'none';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', box.querySelector('h2')?.textContent || 'Dialog');
  box.tabIndex = -1;
  m.classList.add('on');
  if (mount) mount(box);
  // Focus the dialog itself (not a field: that would pop the keyboard up on phones) so keyboard users are inside it.
  box.focus({ preventScroll: true });
  snapshot = formState(box);
}

export function closeModal() {
  render(nothing, $('#mbox'));
  $('#modal').classList.remove('on');
  const bar = document.getElementById('discard');
  if (bar) bar.style.display = 'none';
  snapshot = null;
  if (opener && opener.isConnected) opener.focus({ preventScroll: true });
  opener = null;
}

export function initModal() {
  $('#modal').addEventListener('mousedown', (e) => {
    if ((e.target as HTMLElement).id === 'modal') tryClose();
  });
  document.addEventListener('keydown', (e) => {
    const m = $('#modal');
    if (!m.classList.contains('on')) return;
    if (e.key === 'Escape') {
      const bar = document.getElementById('discard');
      if (bar && bar.style.display === 'flex') hideDiscard();
      else tryClose();
      return;
    }
    // Keep Tab inside the dialog.
    if (e.key === 'Tab') {
      const bar = document.getElementById('discard');
      const scope = bar && bar.style.display === 'flex' ? bar : $('#mbox');
      const f = Array.from(scope.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
      if (!f.length) {
        e.preventDefault();
        return;
      }
      const first = f[0];
      const last = f[f.length - 1];
      const a = document.activeElement;
      if (!scope.contains(a) || (a === scope && !e.shiftKey)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && (a === first || a === scope)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && a === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });
}

/** "Tap again to confirm" button: first tap arms it (and it disarms itself after 4 s), second runs `fn`. */
export function tapAgain(btn: HTMLElement, fn: () => void, label = 'Tap again to delete') {
  if (btn.dataset.sure) {
    delete btn.dataset.sure;
    fn();
    return;
  }
  const was = btn.textContent;
  btn.dataset.sure = '1';
  btn.textContent = label;
  setTimeout(() => {
    if (btn.dataset.sure && btn.isConnected) {
      delete btn.dataset.sure;
      btn.textContent = was;
    }
  }, 4000);
}
