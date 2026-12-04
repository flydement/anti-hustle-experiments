export function pad(value: number, length = 2): string {
  return String(value).padStart(length, '0');
}

export function specimenCode(exp: { id?: string; day?: number; month?: number; isCustom?: boolean; customIndex?: number }): string {
  if (exp.isCustom) return `LAB ${pad(exp.customIndex || 1)}`;
  if (exp.day) return `DAY ${pad(exp.day)}`;
  if (exp.month) {
    const serial = exp.id?.replace(/\D/g, '');
    return serial ? `${exp.month}月·${serial}` : `${exp.month}月`;
  }
  return 'EXP';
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

export function formatFileDate(): string {
  return formatDate().replaceAll('.', '');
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
