import '../styles/main.css';
import { CATEGORIES, CURATED_EXPERIMENTS, MOOD_STAMPS } from '../data/experiments';
import { allExperiments } from '../domain/experiments';
import { currentStreak, escapeHtml, formatDate, formatMinutes, localDateKey, pad, specimenCode } from '../domain/format';
import { computeStats } from '../domain/stats';
import { boot } from '../ui/boot';

const loaded = boot();
const state = loaded.state;
const stats = computeStats(state);
const now = new Date();
const year = now.getFullYear();
const month = now.getMonth() + 1;
const monthPrefix = `${year}-${pad(month)}-`;
const dayKeys = new Set<string>();
let monthCount = 0;
for (const { log } of stats.donePairs) {
  const date = new Date(log.completedAt);
  if (Number.isNaN(date.getTime())) continue;
  const key = localDateKey(date);
  dayKeys.add(key);
  if (key.startsWith(monthPrefix)) monthCount += 1;
}
const streak = currentStreak(dayKeys, now);
const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
const weekCount = stats.donePairs.filter(({ log }) => Date.parse(log.completedAt) >= weekAgo).length;
const base = import.meta.env.BASE_URL;

document.getElementById('metric-grid')!.innerHTML = [
  ['策展进度', `${stats.curatedDoneCount} / ${CURATED_EXPERIMENTS.length}`, stats.customDoneCount ? `另有 ${stats.customDoneCount} 件自创` : '每一次都算数'],
  ['平均快乐', stats.totalDone ? stats.avgHappiness.toFixed(1) : '—', '满分 10'],
  ['本月印章', `${monthCount}`, `<a href="${base}stamps.html?year=${year}&month=${month}">打开本月日历 →</a>`],
  ['连续天数', streak ? `${streak} 天` : '—', weekCount ? `近七天 ${weekCount} 件 · 累计 ${formatMinutes(stats.totalMinutes)}` : `累计 ${formatMinutes(stats.totalMinutes)}`],
].map(([label, value, sub]) => `<div class="metric"><span>${label}</span><strong>${value}</strong><small>${sub}</small></div>`).join('');

document.getElementById('category-chart')!.innerHTML = Object.values(CATEGORIES).map((category) => {
  const items = allExperiments(state).filter((exp) => exp.category === category.id);
  const done = items.filter((exp) => state.logs[exp.id]).length;
  const percent = items.length ? Math.round((done / items.length) * 100) : 0;
  return `<div class="mood-bar-row" style="--mood-color:${category.color}"><span>${category.name}</span><div class="mood-bar-track" role="img" aria-label="${category.name} ${done} / ${items.length}"><div class="mood-bar-fill" style="width:${percent}%"></div></div><span>${done} / ${items.length}</span></div>`;
}).join('');

document.getElementById('mood-chart')!.innerHTML = stats.totalDone
  ? MOOD_STAMPS.map((mood) => {
    const count = stats.moodCounts[mood.id];
    const percent = Math.round((count / stats.totalDone) * 100);
    return `<div class="mood-bar-row" style="--mood-color:${mood.color}"><span>${mood.label}</span><div class="mood-bar-track" role="img" aria-label="${mood.label} ${count} 次，占 ${percent}%"><div class="mood-bar-fill" style="width:${percent}%"></div></div><span>${count} 次</span></div>`;
  }).join('')
  : '<p class="muted">还没有心情印章。</p>';

const recent = stats.donePairs.slice(0, 3);
document.getElementById('notes-count')!.textContent = stats.totalDone ? `共 ${stats.totalDone} 条，这里只留最近三页。` : '完成一件事后，最近的三页会出现在这里。';
document.getElementById('note-list')!.innerHTML = recent.length
  ? `${recent.map(({ exp, log }) => `<a class="note-item" href="${base}experiment.html?id=${encodeURIComponent(exp.id)}"><div class="note-item-head"><strong>${specimenCode(exp)} · ${escapeHtml(exp.title)}</strong><span>${formatDate(log.completedAt)} · ${log.happiness}/10</span></div><p>${escapeHtml(log.note || '这页没有留下文字。')}</p></a>`).join('')}<a class="note-item" href="${base}journal.html"><strong>翻开全部手账</strong></a>`
  : `<div class="empty-state"><h3>还没有手账</h3><p>数字会在你盖下第一枚章之后出现。</p><a class="btn btn-secondary" href="${base}experiments.html">去馆藏</a></div>`;
