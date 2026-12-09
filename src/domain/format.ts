export function pad(value: number, length = 2): string {
  return String(value).padStart(length, '0');
}

export function specimenCode(exp: { id?: string; day?: number; month?: number; isCustom?: boolean; customIndex?: number }): string {
  if (exp.isCustom) return `LAB ${pad(exp.customIndex || 1)}`;
  if (exp.day) return `DAY ${pad(exp.day)}`;
  const serial = exp.id?.replace(/\D/g, '');
  if (serial) return `NO. ${serial}`;
  return 'EXP';
}

/** Consecutive local days with at least one stamp, ending today or yesterday. */
export function currentStreak(dayKeys: Iterable<string>, today = new Date()): number {
  const set = dayKeys instanceof Set ? dayKeys : new Set(dayKeys);
  if (!set.size) return 0;
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!set.has(localDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!set.has(localDateKey(cursor))) return 0;
  }
  let streak = 0;
  while (set.has(localDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/** Longest run of consecutive local days with at least one stamp. */
export function longestStreak(dayKeys: Iterable<string>): number {
  const valid = [...new Set(dayKeys)].filter((key) => /^\d{4}-\d{2}-\d{2}$/.test(key)).sort();
  if (!valid.length) return 0;
  let best = 1;
  let run = 1;
  for (let i = 1; i < valid.length; i += 1) {
    const [py, pm, pd] = valid[i - 1].split('-').map(Number);
    const [cy, cm, cd] = valid[i].split('-').map(Number);
    const prev = Date.UTC(py, pm - 1, pd);
    const curr = Date.UTC(cy, cm - 1, cd);
    if (curr - prev === 86_400_000) {
      run += 1;
      if (run > best) best = run;
    } else {
      run = 1;
    }
  }
  return best;
}

export function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${pad(mins)}:${pad(secs)}`;
}

export function stars(count: number): string {
  const value = Math.max(1, Math.min(5, Math.round(count)));
  return '★'.repeat(value) + '☆'.repeat(5 - value);
}

export function localDateKey(date = new Date()): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12 + 12) % 12 + 1 };
}

export function greeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 5) return '夜深了';
  if (hour < 11) return '早上好';
  if (hour < 14) return '中午好';
  if (hour < 18) return '下午好';
  return '晚上好';
}

export function formatDate(iso?: string): string {
  const date = iso ? new Date(iso) : new Date();
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())}`;
}

export function formatMinutes(minutes: number): string {
  if (minutes <= 0) return '0 分钟';
  if (minutes < 60) return `${minutes} 分钟`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} 小时 ${rest} 分` : `${hours} 小时`;
}

export function escapeHtml(value: unknown): string {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
