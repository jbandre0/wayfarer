// Pure: is it time to remind you to download a backup?
const dayNo = (d: string) => Math.round(Date.parse(d + 'T00:00:00Z') / 86400000);

/** Days since `date`. */
export const daysSince = (date: string, today: string) => dayNo(today) - dayNo(date);

export interface BackupMemo {
  /** day of the last download on this device, YYYY-MM-DD */
  last?: string;
  /** don't ask before this day */
  snooze?: string;
}

/** Worth asking once there is something to lose (5 places) and no download in 90 days. */
export function backupDue(memo: BackupMemo, today: string, places: number): boolean {
  if (places < 5) return false;
  if (memo.snooze && today < memo.snooze) return false;
  return !memo.last || daysSince(memo.last, today) >= 90;
}
