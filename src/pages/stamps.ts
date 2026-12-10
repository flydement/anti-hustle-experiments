import '../styles/main.css';
import { MOOD_STAMPS } from '../data/experiments';
import { allExperiments } from '../domain/experiments';
import { daysInMonth, escapeHtml, localDateKey, pad, shiftMonth } from '../domain/format';
import { boot } from '../ui/boot';
import { openDialog, wireDialog } from '../ui/modal';
import type { Experiment, LogEntry, MoodId } from '../types';

const loaded = boot();
const state = loaded.state;
const base = import.meta.env.BASE_URL;
const moodById = new Map(MOOD_STAMPS.map((mood) => [mood.id, mood]));

interface StampHit {
  exp: Experiment;
  log: LogEntry;
}

const byDay = new Map<string, StampHit[]>();
for (const exp of allExperiments(state)) {
  const log = state.logs[exp.id];
  if (!log) continue;
  const date = new Date(log.completedAt);
  if (Number.isNaN(date.getTime())) continue;
  const key = localDateKey(date);
  const list = byDay.get(key) || [];
  list.push({ exp, log });
  byDay.set(key, list);
}

const total = [...byDay.values()].reduce((sum, list) => sum + list.length, 0);
const latestDayKey = [...byDay.keys()].sort().pop() || null;
const latestMonth = latestDayKey
  ? { year: Number(latestDayKey.slice(0, 4)), month: Number(latestDayKey.slice(5, 7)) }
  : null;
document.getElementById('stamp-copy')!.textContent = total
  ? `一共 ${total} 枚。亮着的日子就是盖过章的那天，角上的数字是这一天的枚数。左右键换月，按 T 回到本月。`
  : '还没有印章。做完一件小事，对应的日子就会亮起来。';
(document.getElementById('stamps-start') as HTMLElement).hidden = total > 0;

const today = new Date();
const todayYear = today.getFullYear();
const todayMonth = today.getMonth() + 1;
const params = new URLSearchParams(location.search);
const requestedYear = Number(params.get('year'));
const requestedMonth = Number(params.get('month'));
const hasRequest = params.has('year') || params.has('month');
let year = hasRequest && Number.isInteger(requestedYear) && requestedYear > 0 ? requestedYear : todayYear;
let month = hasRequest && Number.isInteger(requestedMonth) && requestedMonth >= 1 && requestedMonth <= 12 ? requestedMonth : todayMonth;

function mondayOffset(targetYear: number, targetMonth: number): number {
  const sundayFirst = new Date(targetYear, targetMonth - 1, 1).getDay();
  return (sundayFirst + 6) % 7;
}

function isCurrentMonth(): boolean {
  return year === todayYear && month === todayMonth;
}

function render(): void {
  const todayKey = localDateKey(new Date());
  const days = daysInMonth(year, month);
  const offset = mondayOffset(year, month);
  let monthCount = 0;
  const monthMoodCounts = new Map<MoodId, number>();
  const cells = [
    ...Array.from({ length: offset }, () => '<span class="day-pad" aria-hidden="true"></span>'),
    ...Array.from({ length: days }, (_, dayIndex) => {
      const day = dayIndex + 1;
      const key = `${year}-${pad(month)}-${pad(day)}`;
      const hits = byDay.get(key) || [];
      monthCount += hits.length;
      hits.forEach(({ log }) => monthMoodCounts.set(log.mood, (monthMoodCounts.get(log.mood) || 0) + 1));
      const todayClass = key === todayKey ? ' is-today' : '';
      if (!hits.length) return `<span class="day-cell${todayClass}"><small>${day}</small></span>`;
      const latest = hits.slice().sort((a, b) => Date.parse(b.log.completedAt) - Date.parse(a.log.completedAt))[0];
      const mood = moodById.get(latest.log.mood);
      const count = hits.length > 1 ? `<em>${hits.length}</em>` : '';
      const delay = `style="--ink:${mood?.color || '#1c1915'};--bg:${mood?.bg || '#f8efe4'};--stamp-delay:${Math.min(dayIndex, 20) * 18}ms"`;
      return `<button type="button" class="day-cell is-lit${todayClass}" data-day="${key}" ${delay} aria-label="${month}月${day}日，${hits.length} 枚印章"><b>${mood?.mark || '印'}</b><small>${day}</small>${count}</button>`;
    }),
  ].join('');
  document.getElementById('month-label')!.textContent = `${year}年${month}月`;
  document.getElementById('month-count')!.textContent = monthCount
    ? `${monthCount} 枚 · ${days} 天`
    : `这个月还空着 · ${days} 天`;
  document.getElementById('month-grid')!.innerHTML = cells;
  const moodStrip = document.getElementById('month-moods');
  if (moodStrip) {
    if (monthMoodCounts.size) {
      const sortedMoods = [...monthMoodCounts.entries()].sort((a, b) => b[1] - a[1]);
      moodStrip.hidden = false;
      moodStrip.innerHTML = `<span>本月心情</span>${sortedMoods.map(([moodId, cnt]) => {
        const mood = moodById.get(moodId);
        return mood ? `<a class="mini-stamp" style="--ink:${mood.color};--bg:${mood.bg}" href="${base}journal.html?mood=${mood.id}">${mood.mark} ${mood.label} ×${cnt}</a>` : '';
      }).join('')}`;
    } else {
      moodStrip.hidden = true;
      moodStrip.innerHTML = '';
    }
  }
  const todayBtn = document.getElementById('month-today') as HTMLButtonElement;
  todayBtn.hidden = isCurrentMonth();
  const latestBtn = document.getElementById('month-latest') as HTMLButtonElement | null;
  if (latestBtn) {
    const showLatest = Boolean(latestMonth && monthCount === 0 && (latestMonth.year !== year || latestMonth.month !== month));
    latestBtn.hidden = !showLatest;
    if (showLatest && latestMonth) latestBtn.textContent = `跳到 ${latestMonth.year}年${latestMonth.month}月`;
  }
  history.replaceState(null, '', `${base}stamps.html?year=${year}&month=${month}`);
}

function move(delta: number): void {
  const next = shiftMonth(year, month, delta);
  year = next.year;
  month = next.month;
  render();
}

function goToday(): void {
  if (isCurrentMonth()) return;
  year = todayYear;
  month = todayMonth;
  render();
}

document.getElementById('month-prev')!.addEventListener('click', () => move(-1));
document.getElementById('month-next')!.addEventListener('click', () => move(1));

let swipeX = 0;
let swipeY = 0;
let swiping = false;
const sheet = document.querySelector<HTMLElement>('.cal-sheet')!;
sheet.addEventListener('pointerdown', (event) => {
  if ((event.target as HTMLElement).closest('button, a')) return;
  swiping = true;
  swipeX = event.clientX;
  swipeY = event.clientY;
});
sheet.addEventListener('pointerup', (event) => {
  if (!swiping) return;
  swiping = false;
  const dx = event.clientX - swipeX;
  const dy = event.clientY - swipeY;
  if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
  move(dx < 0 ? 1 : -1);
});
sheet.addEventListener('pointercancel', () => { swiping = false; });
document.getElementById('month-today')!.addEventListener('click', goToday);
document.getElementById('month-latest')?.addEventListener('click', () => {
  if (!latestMonth) return;
  year = latestMonth.year;
  month = latestMonth.month;
  render();
});

window.addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const target = event.target as HTMLElement | null;
  if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
  if (document.querySelector('dialog[open]')) return;
  if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
    event.preventDefault();
    move(-1);
  } else if (event.key === 'ArrowRight' || event.key === 'PageDown') {
    event.preventDefault();
    move(1);
  } else if (event.key === 'Home' || event.key.toLowerCase() === 't') {
    event.preventDefault();
    goToday();
  }
});

document.getElementById('month-grid')!.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-day]');
  if (!button?.dataset.day) return;
  const hits = byDay.get(button.dataset.day) || [];
  if (hits.length === 1) {
    location.href = `${base}experiment.html?id=${encodeURIComponent(hits[0].exp.id)}`;
    return;
  }
  const sorted = hits.slice().sort((a, b) => Date.parse(b.log.completedAt) - Date.parse(a.log.completedAt));
  const [y, m, d] = button.dataset.day.split('-');
  const dialog = document.createElement('dialog');
  dialog.innerHTML = `
    <div class="dialog-head"><h2>${Number(y)}年${Number(m)}月${Number(d)}日 · ${sorted.length} 枚</h2><button class="icon-btn" type="button" data-close aria-label="关闭">✕</button></div>
    <div class="dialog-body"><div class="note-list">${sorted.map(({ exp, log }) => {
      const mood = moodById.get(log.mood);
      const preview = log.note ? `<p>${escapeHtml(log.note.length > 60 ? `${log.note.slice(0, 60)}…` : log.note)}</p>` : '';
      return `<a class="note-item" href="${base}experiment.html?id=${encodeURIComponent(exp.id)}"><div class="note-item-head"><strong>${escapeHtml(exp.title)}</strong><span>${mood?.label || ''} · ${log.happiness}/10</span></div>${preview}</a>`;
    }).join('')}</div></div>`;
  document.body.appendChild(dialog);
  wireDialog(dialog);
  dialog.querySelector('[data-close]')!.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  openDialog(dialog);
});

render();
