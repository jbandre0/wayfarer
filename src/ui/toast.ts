import { $ } from '../utils/dom';

let timer: ReturnType<typeof setTimeout> | undefined;

/** A short message at the bottom. With `action` it shows a button (e.g. Undo) and stays up longer. */
export function toast(m: string, action?: { label: string; run: () => void }) {
  const t = $('#toast');
  t.textContent = m;
  if (action) {
    const b = document.createElement('button');
    b.className = 'toastbtn';
    b.textContent = action.label;
    b.onclick = () => {
      clearTimeout(timer);
      t.style.display = 'none';
      action.run();
    };
    t.append(b);
  }
  t.style.display = 'block';
  clearTimeout(timer);
  timer = setTimeout(() => (t.style.display = 'none'), action ? 7000 : 2800);
}
