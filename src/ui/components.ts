import { CATEGORIES, CURATED_EXPERIMENTS, MOOD_STAMPS } from '../data/experiments';
import type { Experiment, LabState, MoodId } from '../types';
import { escapeHtml, specimenCode, stars } from '../domain/format';

const moodById = new Map(MOOD_STAMPS.map((mood) => [mood.id, mood]));

export function experimentCard(exp: Experiment, state: LabState): string {
  const category = CATEGORIES[exp.category];
  const log = state.logs[exp.id];
  const mood = log ? moodById.get(log.mood) : null;
  const href = `${import.meta.env.BASE_URL}experiment.html?id=${encodeURIComponent(exp.id)}`;
  return `
    <a class="experiment-card ${log ? 'is-done' : ''}" href="${href}" style="--accent:${category.color};--soft:${category.softBg}" data-experiment-id="${exp.id}">
      <div class="card-top"><span class="specimen-code">${specimenCode(exp)}</span><span class="duration">${exp.duration}</span></div>
      <span class="category-label"><span aria-hidden="true">${category.glyph}</span>${category.name}</span>
      <h3>${escapeHtml(exp.title)}</h3>
      <p class="card-excerpt">${escapeHtml(log?.note ? `“${log.note}”` : exp.why)}</p>
      <div class="card-foot">
        <span title="无用指数 ${exp.uselessness} / 5"><span class="sr-only">无用指数 </span>${stars(exp.uselessness)}</span>
        ${log && mood ? `<span class="mini-stamp" style="--ink:${mood.color};--bg:${mood.bg}">${mood.label} · ${log.happiness}/10</span>` : '<span class="card-open">翻开实验 ↗</span>'}
      </div>
    </a>`;
}

export function stampWall(state: LabState): string {
  return CURATED_EXPERIMENTS.map((exp) => {
    const log = state.logs[exp.id];
    const mood = log ? moodById.get(log.mood) : null;
    return `<a class="stamp-cell ${log ? 'is-done' : ''}" href="${import.meta.env.BASE_URL}experiment.html?id=${exp.id}" style="--ink:${mood?.color || '#849088'};--bg:${mood?.bg || 'transparent'}" aria-label="第 ${exp.day} 天：${escapeHtml(exp.title)}${log ? `，已完成，${mood?.label}，${log.happiness} 分` : '，待体验'}">
      ${log ? `<span class="stamp-mark">${mood?.mark}</span><small>${String(exp.day).padStart(2, '0')}</small>` : String(exp.day).padStart(2, '0')}
    </a>`;
  }).join('');
}

export function progressRing(percent: number, size = 116): string {
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - percent / 100);
  return `<svg class="progress-ring" width="${size}" height="${size}" viewBox="0 0 116 116" role="img" aria-label="已完成 ${percent}%">
    <circle cx="58" cy="58" r="${radius}" class="ring-track" />
    <circle cx="58" cy="58" r="${radius}" class="ring-value" stroke-dasharray="${circumference}" stroke-dashoffset="${offset}" />
    <text x="58" y="55" text-anchor="middle" class="ring-number">${percent}%</text>
    <text x="58" y="73" text-anchor="middle" class="ring-label">已完成</text>
  </svg>`;
}

export function moodOptions(selected: MoodId): string {
  return MOOD_STAMPS.map((mood) => `
    <label class="mood-option" style="--ink:${mood.color};--bg:${mood.bg}">
      <input type="radio" name="mood" value="${mood.id}" ${mood.id === selected ? 'checked' : ''} />
      <span><b>${mood.mark}</b>${mood.label}</span>
    </label>`).join('');
}
