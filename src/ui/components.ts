import { CATEGORIES, MOOD_STAMPS } from '../data/experiments';
import { isSaved } from '../domain/experiments';
import { escapeHtml, formatDate, specimenCode, stars } from '../domain/format';
import type { Experiment, LabState, MoodId } from '../types';

const moodById = new Map(MOOD_STAMPS.map((mood) => [mood.id, mood]));

export function experimentCard(exp: Experiment, state: LabState): string {
  const category = CATEGORIES[exp.category];
  const log = state.logs[exp.id];
  const mood = log ? moodById.get(log.mood) : null;
  const saved = isSaved(state, exp.id);
  const href = `${import.meta.env.BASE_URL}experiment.html?id=${encodeURIComponent(exp.id)}`;
  const excerpt = exp.why.length > 72 ? `${exp.why.slice(0, 72)}…` : exp.why;
  return `
    <article class="experiment-card ${log ? 'is-done' : ''}" style="--accent:${category.color};--soft:${category.softBg}" data-experiment-id="${escapeHtml(exp.id)}">
      <a class="card-body" href="${href}">
        <div class="card-top"><span class="specimen-code">${specimenCode(exp)}</span><span class="duration">${escapeHtml(exp.duration)}</span></div>
        <span class="category-label"><span aria-hidden="true">${category.glyph}</span>${category.name}</span>
        <h3>${escapeHtml(exp.title)}</h3>
        <p class="card-excerpt">${escapeHtml(excerpt)}</p>
        <div class="card-foot">
          <span title="无用指数 ${exp.uselessness} / 5"><span class="sr-only">无用指数 </span>${stars(exp.uselessness)}</span>
          ${log && mood ? `<span class="mini-stamp" style="--ink:${mood.color};--bg:${mood.bg}">${formatDate(log.completedAt).slice(5)} · ${mood.label} · ${log.happiness}/10</span>` : '<span class="card-open">翻开</span>'}
        </div>
      </a>
      <button class="bookmark" type="button" data-save="${escapeHtml(exp.id)}" aria-pressed="${saved}" aria-label="${saved ? `从想做中移除「${escapeHtml(exp.title)}」` : `把「${escapeHtml(exp.title)}」加入想做`}">${saved ? '已想做' : '想做'}</button>
    </article>`;
}

export function stampWall(experiments: Experiment[], state: LabState): string {
  return experiments.map((exp) => {
    const log = state.logs[exp.id];
    const mood = log ? moodById.get(log.mood) : null;
    const category = CATEGORIES[exp.category];
    return `<a class="stamp-cell ${log ? 'is-done' : ''}" href="${import.meta.env.BASE_URL}experiment.html?id=${encodeURIComponent(exp.id)}" style="--ink:${mood?.color || category.color};--bg:${mood?.bg || category.softBg}" aria-label="${escapeHtml(exp.title)}${log ? `，已完成，${mood?.label}，${log.happiness} 分` : '，待体验'}">
      <span class="stamp-mark">${log ? mood?.mark || '印' : category.glyph}</span>
      <span class="stamp-copy"><strong>${escapeHtml(exp.title)}</strong><small>${specimenCode(exp)} · ${escapeHtml(exp.duration)}${log ? ` · ${mood?.label} ${log.happiness}/10` : ''}</small></span>
    </a>`;
  }).join('');
}

export function pager(page: number, pages: number): string {
  if (pages <= 1) return '';
  return `<nav class="pager" aria-label="分页"><button type="button" data-pager="prev" title="上一页，也可按左方向键" ${page <= 1 ? 'disabled' : ''}>上一页</button><span>${page} / ${pages}</span><button type="button" data-pager="next" title="下一页，也可按右方向键" ${page >= pages ? 'disabled' : ''}>下一页</button></nav>`;
}

export function moodOptions(selected: MoodId): string {
  return MOOD_STAMPS.map((mood) => `
    <label class="mood-option" style="--ink:${mood.color};--bg:${mood.bg}">
      <input type="radio" name="mood" value="${mood.id}" ${mood.id === selected ? 'checked' : ''} />
      <span><b>${mood.mark}</b>${mood.label}</span>
    </label>`).join('');
}
