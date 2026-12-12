/** Cards and rows that act as buttons (`role="button" tabindex="0"`) also work with Enter and Space. */
export function initA11y() {
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const el = e.target as HTMLElement;
    // Only when the card itself has focus (not a link, button or field inside it).
    if (el.getAttribute?.('role') !== 'button' || el.tagName === 'BUTTON') return;
    e.preventDefault();
    el.click();
  });
}
