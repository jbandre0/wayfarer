// The backup reminder on Places, and the record of the last download (per device and account).
import { html, nothing } from 'lit-html';
import { backupDue, daysSince, type BackupMemo } from '../state/backupDue';
import { exportData } from '../state/backup';
import { S } from '../state/state';
import { todayStr } from '../utils/format';
import { renderTab } from './tabs';

let key = 'detour.backup.local';
export const setBackupUser = (id: string) => (key = 'detour.backup.' + id);

export function backupMemo(): BackupMemo {
  try {
    return JSON.parse(localStorage.getItem(key) || '{}');
  } catch {
    return {};
  }
}

function remember(m: BackupMemo) {
  try {
    localStorage.setItem(key, JSON.stringify(m));
  } catch {
    /* storage blocked: it will ask again */
  }
  renderTab();
}

export function downloadBackup() {
  const fn = 'wayfarer-backup-' + todayStr() + '.json';
  const u = URL.createObjectURL(new Blob([exportData()], { type: 'application/json' }));
  const l = document.createElement('a');
  l.href = u;
  l.download = fn;
  document.body.appendChild(l);
  l.click();
  l.remove();
  setTimeout(() => URL.revokeObjectURL(u), 2000);
  remember({ last: todayStr() });
}

function inDays(n: number) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return todayStr(d);
}

export function backupBanner() {
  const m = backupMemo();
  if (!backupDue(m, todayStr(), S.places.length)) return nothing;
  return html`<div class="nudge"><span class="grow">${m.last ? 'Your last backup download was ' + daysSince(m.last, todayStr()) + ' days ago.' : "You haven't downloaded a backup on this device yet."}</span><button class="btn sm" @click=${downloadBackup}>Download now</button><button class="btn ghost sm" @click=${() => remember({ ...m, snooze: inDays(30) })}>Remind me later</button></div>`;
}
