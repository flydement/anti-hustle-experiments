import '../styles/main.css';
import { MOOD_STAMPS } from '../data/experiments';
import { allExperiments } from '../domain/experiments';
import { escapeHtml, localDateKey, pad } from '../domain/format';
import { boot } from '../ui/boot';
import { openDialog, wireDialog } from '../ui/modal';
import type { Experiment, LogEntry } from '../types';

const loaded = boot();
const state = loaded.state;
const base = import.meta.env.BASE_URL;
const moodById = new Map(MOOD_STAMPS.map((mood) => [mood.id, mood]));
const weekdays = ['一', '二', '三', '四', '五', '六', '日'];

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

const years = [...new Set([new Date().getFullYear(), ...[...byDay.keys()].map((key) => Number(key.slice(0, 4)))])].sort((a, b) => b - a);
let year = years[0];
const total = [...byDay.values()].reduce((sum, list) => sum + list.length, 0);
document.getElementById('stamp-copy')!.textContent = total
  ? `一共 ${total} 枚。亮着的日子就是盖过章的那天，角上的数字是这一天的枚数。`
  : '还没有印章。做完一件小事，对应的日子就会亮起来。';

function daysInMonth(targetYear: number, month: number): number {
  return new Date(targetYear, month, 0).getDate();
}

function mondayOffset(targetYear: number, month: number): number {
  const sundayFirst = new Date(targetYear, month - 1, 1).getDay();
  return (sundayFirst + 6) % 7;
}

function render(): void {
  const tabs = document.getElementById('year-tabs')!;
  tabs.hidden = years.length < 2;
  tabs.innerHTML = years.map((item) => `<button type="button" class="category-tab" data-year="${item}" aria-pressed="${item === year}">${item}</button>`).join('');
  const todayKey = localDateKey(new Date());
  document.getElementById('year-board')!.innerHTML = Array.from({ length: 12 }, (_, index) => {
    const month = index + 1;
    const offset = mondayOffset(year, month);
    const days = daysInMonth(year, month);
    let monthCount = 0;
    const cells = [
      ...Array.from({ length: offset }, () => '<span class="day-pad"></span>'),
      ...Array.from({ length: days }, (_, dayIndex) => {
        const day = dayIndex + 1;
        const key = `${year}-${pad(month)}-${pad(day)}`;
        const hits = byDay.get(key) || [];
        monthCount += hits.length;
        const today = key === todayKey ? ' is-today' : '';
        if (!hits.length) return `<span class="day-cell${today}"><small>${day}</small></span>`;
        const latest = hits.slice().sort((a, b) => Date.parse(b.log.completedAt) - Date.parse(a.log.completedAt))[0];
        const mood = moodById.get(latest.log.mood);
        const count = hits.length > 1 ? `<em>${hits.length}</em>` : '';
        return `<button type="button" class="day-cell is-lit${today}" data-day="${key}" style="--ink:${mood?.color || '#1c1915'};--bg:${mood?.bg || '#f8efe4'}" aria-label="${month}月${day}日，${hits.length} 枚印章"><b>${mood?.mark || '印'}</b><small>${day}</small>${count}</button>`;
      }),
    ].join('');
    return `<section class="cal-month"><header><h2>${month}月</h2><p>${monthCount} 枚</p></header><div class="cal-week" aria-hidden="true">${weekdays.map((label) => `<span>${label}</span>`).join('')}</div><div class="cal-grid">${cells}</div></section>`;
  }).join('');
}

document.getElementById('year-tabs')!.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-year]');
  if (!button?.dataset.year) return;
  year = Number(button.dataset.year);
  render();
});

document.getElementById('year-board')!.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-day]');
  if (!button?.dataset.day) return;
  const hits = byDay.get(button.dataset.day) || [];
  if (hits.length === 1) {
    location.href = `${base}experiment.html?id=${encodeURIComponent(hits[0].exp.id)}`;
    return;
  }
  const [y, m, d] = button.dataset.day.split('-');
  const dialog = document.createElement('dialog');
  dialog.innerHTML = `
    <div class="dialog-head"><h2>${Number(y)}年${Number(m)}月${Number(d)}日 · ${hits.length} 枚</h2><button class="icon-btn" type="button" data-close aria-label="关闭">✕</button></div>
    <div class="dialog-body"><div class="note-list">${hits.map(({ exp, log }) => {
      const mood = moodById.get(log.mood);
      return `<a class="note-item" href="${base}experiment.html?id=${encodeURIComponent(exp.id)}"><div class="note-item-head"><strong>${escapeHtml(exp.title)}</strong><span>${mood?.label || ''} · ${log.happiness}/10</span></div></a>`;
    }).join('')}</div></div>`;
  document.body.appendChild(dialog);
  wireDialog(dialog);
  dialog.querySelector('[data-close]')!.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  openDialog(dialog);
});

render();
