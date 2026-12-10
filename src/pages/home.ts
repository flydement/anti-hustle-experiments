import '../styles/main.css';
import { CATEGORIES, CURATED_EXPERIMENTS, MANIFESTOS, MONTHS } from '../data/experiments';
import { isSaved, toggleSaved } from '../domain/experiments';
import { escapeHtml, formatDate, greeting, specimenCode } from '../domain/format';
import { computeActivitySummary, computeStats } from '../domain/stats';
import { assignToday, currentToday } from '../domain/today';
import { saveState } from '../state/store';
import { boot } from '../ui/boot';
import { toast } from '../ui/shell';
import type { Duration } from '../types';

const loaded = boot();
const state = loaded.state;
const root = document.getElementById('today-root')!;
const base = import.meta.env.BASE_URL;
const QUICK_DURATIONS: Array<{ value: Duration | 'all'; label: string }> = [
  { value: '5 分钟', label: '5 分钟' },
  { value: '15 分钟', label: '15 分钟' },
  { value: '半小时', label: '半小时' },
];

function manifesto(): string {
  if (state.prefs.manifestoIndex === 'custom') return state.prefs.customManifesto || MANIFESTOS[0];
  return MANIFESTOS[Number(state.prefs.manifestoIndex)] || MANIFESTOS[0];
}

function redrawToday(excludeId: string, duration: Duration | 'all' = 'all'): void {
  const now = new Date();
  const previousPick = state.todayPick ? { ...state.todayPick } : null;
  const next = assignToday(state, { excludeId, duration, now });
  if (!next) {
    toast('还没有可以抽的实验。', 'info');
    return;
  }
  const result = saveState(state);
  if (!result.ok) {
    state.todayPick = previousPick;
    toast(result.message, 'error');
    return;
  }
  if (next.exp.id === excludeId) {
    toast('眼下就这一件，先把它做完吧。', 'info');
  } else if (duration !== 'all') {
    toast(`已为你换一件「${duration}」的小事。`, 'info');
  }
  render(true);
}

function render(animateCard = false): void {
  const now = new Date();
  let pick = currentToday(state, now);
  if (!pick) {
    pick = assignToday(state, { now });
    if (pick) {
      const result = saveState(state);
      if (!result.ok) toast(result.message, 'error');
    }
  }
  if (!pick) {
    root.innerHTML = `<div class="empty-state"><h1>实验室还是空的</h1><p>先写一件只属于你的小事。</p><a class="btn btn-primary" href="${base}new.html">写一个实验</a></div>`;
    return;
  }
  const stats = computeStats(state);
  const overview = computeActivitySummary(state, now);
  const percent = Math.round((stats.curatedDoneCount / CURATED_EXPERIMENTS.length) * 100);
  const { exp, replay } = pick;
  const category = CATEGORIES[exp.category];
  const done = Boolean(state.logs[exp.id]);
  const saved = isSaved(state, exp.id);
  const themes = Object.values(CATEGORIES).map((item) => `<a href="${base}experiments.html?category=${item.id}">${item.name}</a>`).join('');
  const savedLink = state.savedIds.length ? `<a href="${base}experiments.html?status=saved">想做 ${state.savedIds.length}</a>` : '';
  const stampsHref = `${base}stamps.html?year=${overview.year}&month=${overview.month}`;
  const season = MONTHS[overview.month - 1];
  const seasonItems = CURATED_EXPERIMENTS.filter((item) => item.month === overview.month);
  const seasonDone = seasonItems.filter((item) => state.logs[item.id]).length;
  const durationButtons = QUICK_DURATIONS.map((item) =>
    `<button class="chip-btn" type="button" data-draw-duration="${item.value}">${item.label}</button>`
  ).join('');

  root.innerHTML = `
    <div class="today-layout">
      <section>
        <span class="eyebrow">${greeting(now)} · ${formatDate(now.toISOString())}</span>
        <h1>今天只做一件小事。</h1>
        <p class="lead">${replay ? '策展实验都盖过章了，今天抽到的是重温。' : '抽好了就先做这一件，做完就够。'}</p>
        <article class="today-card${animateCard ? ' is-fresh' : ''}" style="--accent:${category.color}">
          <div class="card-top"><span class="specimen-code">${specimenCode(exp)}</span><span class="duration">${category.name} · ${escapeHtml(exp.duration)}</span></div>
          <h2>${escapeHtml(exp.title)}</h2>
          <p>${escapeHtml(exp.why)}</p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="${base}experiment.html?id=${encodeURIComponent(exp.id)}">${done ? '回看这件小事' : '开始这件小事'}</a>
            <button class="btn btn-secondary" id="redraw" type="button" title="换一件，也可按 R 键">换一件</button>
            <button class="btn btn-ghost btn-sm" id="save-today" type="button" aria-pressed="${saved}">${saved ? '已在想做' : '先放进想做'}</button>
          </div>
          <div class="quick-draw" aria-label="按时长另抽一件"><span>按空闲时间换：</span>${durationButtons}</div>
          ${done ? '<p class="muted">这件今天已经盖过章。还想再做一件，就换一个。</p>' : ''}
        </article>
        <p class="manifesto">「${escapeHtml(manifesto())}」</p>
      </section>
      <figure class="today-art">
        <img src="${base}assets/hero-still-life.webp" width="900" height="900" alt="静物插画：橘子、茶杯、绿叶与摊开的手账" />
        <figcaption>${done ? '今天的章已经盖下' : '慢慢来'}</figcaption>
      </figure>
    </div>
    <section class="stat-row" aria-label="进度概览">
      <a class="stat" href="${stampsHref}"><span>策展进度</span><strong>${stats.curatedDoneCount}<small>/${CURATED_EXPERIMENTS.length}</small></strong><i style="width:${percent}%"></i></a>
      <a class="stat" href="${stampsHref}"><span>本月印章</span><strong>${overview.monthCount}</strong></a>
      <a class="stat" href="${base}report.html"><span>连续天数</span><strong>${overview.streak || '—'}</strong></a>
    </section>
    <div class="today-foot-strip">
      <p class="theme-line"><span>或者按主题逛</span>${themes}${savedLink}</p>
      <a class="season-banner" href="${base}experiments.html?q=${encodeURIComponent(`${overview.month}月`)}">
        <span>时令 · ${season.name}</span>
        <strong>${season.theme}</strong>
        <small>本月策展 ${seasonDone}/${seasonItems.length} →</small>
      </a>
    </div>`;

  document.getElementById('redraw')!.addEventListener('click', () => redrawToday(exp.id, 'all'));
  document.getElementById('save-today')!.addEventListener('click', () => {
    const nextSaved = toggleSaved(state, exp.id);
    const result = saveState(state);
    if (!result.ok) {
      toggleSaved(state, exp.id);
      toast(result.message, 'error');
      return;
    }
    toast(nextSaved ? '已放进想做。' : '已从想做拿开。', 'info');
    render(false);
  });
  root.querySelectorAll<HTMLButtonElement>('[data-draw-duration]').forEach((button) => {
    button.addEventListener('click', () => {
      redrawToday(exp.id, button.dataset.drawDuration as Duration);
    });
  });
}

window.addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.key.toLowerCase() !== 'r') return;
  if (document.querySelector('dialog[open]')) return;
  const target = event.target;
  if (target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable="true"]')) return;
  const current = currentToday(state);
  if (!current) return;
  event.preventDefault();
  redrawToday(current.exp.id, 'all');
});

const params = new URLSearchParams(location.search);
if (params.get('draw') === '1') {
  let pick = currentToday(state);
  if (!pick) pick = assignToday(state);
  if (!pick) {
    toast('还没有可以抽的实验。', 'info');
    render();
  } else {
    const result = saveState(state);
    if (!result.ok) {
      toast(result.message, 'error');
      render();
    } else {
      location.replace(`${base}experiment.html?id=${encodeURIComponent(pick.exp.id)}`);
    }
  }
} else {
  render();
}
