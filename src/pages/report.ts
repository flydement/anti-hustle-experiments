import '../styles/main.css';
import { CATEGORIES, CURATED_EXPERIMENTS, MONTHS, MOOD_STAMPS } from '../data/experiments';
import { allExperiments } from '../domain/experiments';
import { escapeHtml, formatDate, formatMinutes, specimenCode } from '../domain/format';
import { computeActivitySummary, computeDurationBreakdown, computeStats, yearlyMonthlyCounts } from '../domain/stats';
import { boot } from '../ui/boot';

const loaded = boot();
const state = loaded.state;
const stats = computeStats(state);
const now = new Date();
const { year: currentYear, month: currentMonth, monthCount, streak, longestStreak, weekCount } = computeActivitySummary(state, now);
const base = import.meta.env.BASE_URL;
let activeYear = currentYear;

const streakSub = longestStreak > streak
  ? `最长 ${longestStreak} 天 · 累计 ${formatMinutes(stats.totalMinutes)}`
  : weekCount
    ? `近七天 ${weekCount} 件 · 累计 ${formatMinutes(stats.totalMinutes)}`
    : `累计 ${formatMinutes(stats.totalMinutes)}`;

document.getElementById('metric-grid')!.innerHTML = [
  ['策展进度', `${stats.curatedDoneCount} / ${CURATED_EXPERIMENTS.length}`, stats.customDoneCount ? `另有 ${stats.customDoneCount} 件自创` : '每一次都算数'],
  ['平均快乐', stats.totalDone ? stats.avgHappiness.toFixed(1) : '—', '满分 10'],
  ['本月印章', `${monthCount}`, `<a href="${base}stamps.html?year=${currentYear}&month=${currentMonth}">打开本月日历 →</a>`],
  ['连续天数', streak ? `${streak} 天` : '—', streakSub],
].map(([label, value, sub]) => `<div class="metric"><span>${label}</span><strong>${value}</strong><small>${sub}</small></div>`).join('');

function renderYearRhythm(targetYear: number): void {
  const counts = yearlyMonthlyCounts(state, targetYear);
  const totalInYear = counts.reduce((sum, count) => sum + count, 0);
  const maxMonth = Math.max(1, ...counts);
  document.getElementById('year-rhythm-title')!.textContent = `${targetYear} 年的十二个月${totalInYear ? `（共 ${totalInYear} 枚）` : ''}`;
  document.getElementById('year-rhythm')!.innerHTML = MONTHS.map((item, index) => {
    const count = counts[index];
    const level = count === 0 ? 0 : Math.min(4, Math.ceil((count / maxMonth) * 4));
    const isCurrent = targetYear === currentYear && item.id === currentMonth;
    return `<a class="rhythm-cell level-${level}${isCurrent ? ' is-current' : ''}" href="${base}stamps.html?year=${targetYear}&month=${item.id}" aria-label="${targetYear}年${item.id}月，${count} 枚印章"><span>${item.name}</span><strong>${count}</strong></a>`;
  }).join('');
  (document.getElementById('year-next') as HTMLButtonElement).disabled = targetYear >= currentYear + 1;
}

document.getElementById('year-prev')?.addEventListener('click', () => {
  activeYear -= 1;
  renderYearRhythm(activeYear);
});
document.getElementById('year-next')?.addEventListener('click', () => {
  if (activeYear >= currentYear + 1) return;
  activeYear += 1;
  renderYearRhythm(activeYear);
});
renderYearRhythm(activeYear);

document.getElementById('category-chart')!.innerHTML = Object.values(CATEGORIES).map((category) => {
  const items = allExperiments(state).filter((exp) => exp.category === category.id);
  const done = items.filter((exp) => state.logs[exp.id]).length;
  const percent = items.length ? Math.round((done / items.length) * 100) : 0;
  return `<a class="mood-bar-row is-link" href="${base}experiments.html?category=${category.id}" style="--mood-color:${category.color}"><span>${category.name}</span><div class="mood-bar-track" role="img" aria-label="${category.name} ${done} / ${items.length}"><div class="mood-bar-fill" style="width:${percent}%"></div></div><span>${done} / ${items.length}</span></a>`;
}).join('');

document.getElementById('mood-chart')!.innerHTML = stats.totalDone
  ? MOOD_STAMPS.map((mood) => {
    const count = stats.moodCounts[mood.id];
    const percent = Math.round((count / stats.totalDone) * 100);
    const bar = `<span>${mood.label}</span><div class="mood-bar-track" role="img" aria-label="${mood.label} ${count} 次，占 ${percent}%"><div class="mood-bar-fill" style="width:${percent}%"></div></div><span>${count} 次</span>`;
    return count > 0
      ? `<a class="mood-bar-row is-link" href="${base}journal.html?mood=${mood.id}" style="--mood-color:${mood.color}">${bar}</a>`
      : `<div class="mood-bar-row" style="--mood-color:${mood.color}">${bar}</div>`;
  }).join('')
  : '<p class="muted">还没有心情印章。</p>';

document.getElementById('duration-chart')!.innerHTML = computeDurationBreakdown(state).map(({ duration, done, total }) => {
  const percent = total ? Math.round((done / total) * 100) : 0;
  return `<a class="mood-bar-row is-link" href="${base}experiments.html?duration=${encodeURIComponent(duration)}" style="--mood-color:var(--persimmon)"><span>${escapeHtml(duration)}</span><div class="mood-bar-track" role="img" aria-label="${duration} ${done} / ${total}"><div class="mood-bar-fill" style="width:${percent}%"></div></div><span>${done} / ${total}</span></a>`;
}).join('');

const recent = stats.donePairs.slice(0, 3);
document.getElementById('notes-count')!.textContent = stats.totalDone ? `共 ${stats.totalDone} 条，这里只留最近三页。` : '完成一件事后，最近的三页会出现在这里。';
document.getElementById('note-list')!.innerHTML = recent.length
  ? `${recent.map(({ exp, log }) => `<a class="note-item" href="${base}experiment.html?id=${encodeURIComponent(exp.id)}"><div class="note-item-head"><strong>${specimenCode(exp)} · ${escapeHtml(exp.title)}</strong><span>${formatDate(log.completedAt)} · ${log.happiness}/10</span></div><p>${escapeHtml(log.note || '这页没有留下文字。')}</p></a>`).join('')}<a class="note-item" href="${base}journal.html"><strong>翻开全部手账</strong></a>`
  : `<div class="empty-state"><h3>还没有手账</h3><p>数字会在你盖下第一枚章之后出现。</p><a class="btn btn-secondary" href="${base}experiments.html">去馆藏</a></div>`;
