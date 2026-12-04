import '../styles/main.css';
import { MOOD_STAMPS } from '../data/experiments';
import { escapeHtml, formatDate, formatMinutes, specimenCode } from '../domain/format';
import { computeStats } from '../domain/stats';
import { loadState } from '../state/store';
import { renderShell, toast } from '../ui/shell';

renderShell();
const loaded = loadState();
const state = loaded.state;
if (loaded.warning) toast(loaded.warning, 'error');
const stats = computeStats(state);

document.getElementById('metric-grid')!.innerHTML = [
  ['已盖章完成', `${stats.curatedDoneCount} / 30`, stats.customDoneCount ? `另完成 ${stats.customDoneCount} 项自创实验` : '每一次都算数'],
  ['平均快乐指数', stats.totalDone ? stats.avgHappiness.toFixed(1) : '—', '满分 10 分'],
  ['最常出现印章', stats.topMood?.label || '尚未揭晓', stats.topMood ? `共 ${stats.topMoodCount} 次` : '记录后自动统计'],
  ['累计理直气壮虚度', formatMinutes(stats.totalMinutes), '珍贵的无产出时间'],
].map(([label, value, sub]) => `<div class="metric"><span>${label}</span><strong>${escapeHtml(value)}</strong><small>${escapeHtml(sub)}</small></div>`).join('');

document.getElementById('mood-chart')!.innerHTML = stats.totalDone ? MOOD_STAMPS.map((mood) => {
  const count = stats.moodCounts[mood.id];
  const percent = Math.round((count / stats.totalDone) * 100);
  return `<div class="mood-bar-row" style="--mood-color:${mood.color}"><span>${mood.mark} ${mood.label}</span><div class="mood-bar-track" role="img" aria-label="${mood.label} ${count} 次，占 ${percent}%"><div class="mood-bar-fill" style="width:${percent}%"></div></div><span>${count} 次 · ${percent}%</span></div>`;
}).join('') : '<p class="muted">还没有情绪印章。完成任意一个实验后，这里会慢慢长出一片色彩。</p>';

document.getElementById('notes-count')!.textContent = `${stats.totalDone} 条记录`;
document.getElementById('note-list')!.innerHTML = stats.donePairs.length ? stats.donePairs.slice(0, 8).map(({ exp, log }) => `
  <a class="note-item" href="experiment.html?id=${encodeURIComponent(exp.id)}"><div class="note-item-head"><strong>${specimenCode(exp)} · ${escapeHtml(exp.title)}</strong><span>${formatDate(log.completedAt)} · ${log.happiness}/10</span></div><p>${escapeHtml(log.note || '这枚印章没有留下文字，但快乐已经被记住。')}</p></a>`).join('') : '<div class="empty-state"><span class="empty-icon">✧</span><h3>第一页还是空白</h3><p>完成一个小实验，你写下的碎片感受会静静收藏在这里。</p><a class="btn btn-secondary" href="experiments.html">去挑一个实验</a></div>';
