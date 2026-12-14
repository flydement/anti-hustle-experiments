import { CATEGORIES, CURATED_EXPERIMENTS, MANIFESTOS, MONTHS, MOOD_STAMPS } from '../data/experiments';
import { formatDate, formatMinutes, specimenCode } from '../domain/format';
import { computeStats } from '../domain/stats';
import type { LabState, PosterAspect, PosterTheme } from '../types';

export type { PosterAspect, PosterTheme };

export interface PosterOptions {
  author: string;
  featuredNoteId: string;
  manifestoIndex: number | 'custom';
  customManifesto: string;
  theme?: PosterTheme;
  aspect?: PosterAspect;
}

const POSTER_PALETTES: Record<PosterTheme, {
  bg: string;
  grain: string;
  frame: string;
  card: string;
  litCell: string;
  track: string;
  ink: string;
  softInk: string;
  muted: string;
  subtle: string;
  line: string;
  accent: string;
}> = {
  paper: {
    bg: '#f3eee4',
    grain: 'rgba(28,25,21,0.045)',
    frame: '#1c1915',
    card: '#fbf8f2',
    litCell: '#f8efe4',
    track: '#efe7da',
    ink: '#1c1915',
    softInk: '#3a342c',
    muted: '#6d6458',
    subtle: '#8a8175',
    line: 'rgba(28,25,21,0.18)',
    accent: '#e25d32',
  },
  lamp: {
    bg: '#191614',
    grain: 'rgba(243,238,228,0.04)',
    frame: '#e8dfd1',
    card: '#231f1b',
    litCell: '#2f261f',
    track: '#312b26',
    ink: '#f3eee4',
    softInk: '#d8cfc2',
    muted: '#a69c8e',
    subtle: '#8a8073',
    line: 'rgba(243,238,228,0.2)',
    accent: '#ef744b',
  },
  moss: {
    bg: '#e9efe9',
    grain: 'rgba(28,45,35,0.045)',
    frame: '#1f3327',
    card: '#f6f9f5',
    litCell: '#e1ece3',
    track: '#dce6de',
    ink: '#1f3327',
    softInk: '#334c3c',
    muted: '#576d5f',
    subtle: '#728679',
    line: 'rgba(31,51,39,0.2)',
    accent: '#2f6a4a',
  },
};

const moodById = new Map(MOOD_STAMPS.map((mood) => [mood.id, mood]));

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const paragraphs = text.replace(/\r\n?/g, '\n').split('\n');
  const lines: string[] = [];
  let truncated = false;
  for (let pIndex = 0; pIndex < paragraphs.length; pIndex += 1) {
    const paragraph = paragraphs[pIndex];
    let line = '';
    for (const char of paragraph) {
      const test = line + char;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = char;
        if (lines.length === maxLines) {
          truncated = true;
          break;
        }
      } else {
        line = test;
      }
    }
    if (truncated) break;
    if (line) {
      lines.push(line);
      if (lines.length === maxLines) {
        if (pIndex < paragraphs.length - 1) truncated = true;
        break;
      }
    }
  }
  if (truncated && lines.length) {
    const last = lines[lines.length - 1];
    lines[lines.length - 1] = `${last.slice(0, Math.max(0, last.length - 1))}…`;
  }
  return lines;
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let result = '';
  for (const char of text) {
    if (ctx.measureText(`${result}${char}…`).width > maxWidth) break;
    result += char;
  }
  return `${result}…`;
}

export function renderPoster(canvas: HTMLCanvasElement, state: LabState, options: PosterOptions): void {
  const aspect: PosterAspect = options.aspect === 'square' ? 'square' : 'portrait';
  const targetW = 1080;
  const targetH = aspect === 'square' ? 1080 : 1520;
  if (canvas.width !== targetW) canvas.width = targetW;
  if (canvas.height !== targetH) canvas.height = targetH;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('当前浏览器不支持 Canvas 海报渲染');
  const palette = POSTER_PALETTES[options.theme || 'paper'] || POSTER_PALETTES.paper;
  const stats = computeStats(state);
  const W = canvas.width;
  const H = canvas.height;
  const serif = "'Noto Serif SC', 'Songti SC', Georgia, serif";
  const sans = "'Noto Sans SC', 'PingFang SC', 'Hiragino Sans GB', -apple-system, sans-serif";
  const mono = "'JetBrains Mono', ui-monospace, 'SFMono-Regular', Menlo, monospace";

  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, W, H);
  let seed = 4219;
  ctx.fillStyle = palette.grain;
  const grainCount = aspect === 'square' ? 500 : 700;
  for (let i = 0; i < grainCount; i += 1) {
    seed = (seed * 16807) % 2147483647;
    const x = seed % W;
    seed = (seed * 16807) % 2147483647;
    const y = seed % H;
    ctx.fillRect(x, y, seed % 3 === 0 ? 2 : 1, seed % 3 === 0 ? 2 : 1);
  }

  const M = 52;
  ctx.strokeStyle = palette.frame;
  ctx.lineWidth = 2;
  ctx.strokeRect(M, M, W - M * 2, H - M * 2);
  const X = M + 42;
  const innerW = W - X * 2;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = palette.accent;
  ctx.font = `600 17px ${mono}`;
  ctx.fillText('ANTI-HUSTLE LIFE LAB · SPECIMEN REPORT', X, M + 34);
  ctx.fillStyle = palette.ink;
  ctx.font = `900 54px ${serif}`;
  ctx.fillText('反效率生活实验报告', X, M + 72);
  ctx.fillStyle = palette.muted;
  ctx.font = `400 21px ${sans}`;
  ctx.fillText(`研究员：${options.author || '无用快乐研究员'}  ·  印制日期：${formatDate()}`, X, M + 146);

  ctx.save();
  ctx.translate(W - M - 92, M + 116);
  ctx.rotate(-0.18);
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 4]);
  ctx.beginPath(); ctx.arc(0, 0, 58, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = palette.accent;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `700 19px ${serif}`;
  ctx.fillText('无用快乐', 0, -10);
  ctx.font = `600 12px ${mono}`;
  ctx.fillText('CERTIFIED', 0, 10);
  ctx.restore();

  const metricsY = M + 202;
  const colW = innerW / 3;
  ctx.fillStyle = palette.card;
  ctx.fillRect(X, metricsY, innerW, 126);
  const doneSub = stats.customDoneCount
    ? `含 ${stats.customDoneCount} 件自创 · 虚度 ${formatMinutes(stats.totalMinutes)}`
    : `虚度 ${formatMinutes(stats.totalMinutes)}`;
  const metricItems = [
    ['已完成实验', `${stats.curatedDoneCount} / ${CURATED_EXPERIMENTS.length}`, doneSub],
    ['平均快乐指数', stats.totalDone ? `${stats.avgHappiness.toFixed(1)} / 10` : '— / 10', '每一次真实打分'],
    ['高频情绪印章', stats.topMood?.label || '待盖章', stats.topMood ? `出现 ${stats.topMoodCount} 次` : '十种心情待解锁'],
  ];
  metricItems.forEach(([label, value, sub], index) => {
    const cx = X + colW * index + 20;
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = palette.muted; ctx.font = `500 14px ${mono}`; ctx.fillText(label, cx, metricsY + 17);
    ctx.fillStyle = index === 0 ? palette.accent : palette.ink; ctx.font = `700 34px ${serif}`; ctx.fillText(value, cx, metricsY + 45);
    ctx.fillStyle = palette.muted; ctx.font = `400 14px ${sans}`; ctx.fillText(sub, cx, metricsY + 94);
    if (index) { ctx.strokeStyle = palette.line; ctx.beginPath(); ctx.moveTo(X + colW * index, metricsY + 16); ctx.lineTo(X + colW * index, metricsY + 110); ctx.stroke(); }
  });

  let noteY: number;
  let noteH: number;
  if (aspect === 'portrait') {
    const gridY = metricsY + 162;
    ctx.fillStyle = palette.ink; ctx.font = `700 23px ${serif}`; ctx.fillText('十二个月的印章', X, gridY);
    const cellW = (innerW - 12 * 5) / 6;
    const cellH = 92;
    MONTHS.forEach((month, index) => {
      const items = CURATED_EXPERIMENTS.filter((exp) => exp.month === month.id);
      const done = items.filter((exp) => state.logs[exp.id]).length;
      const x = X + (index % 6) * (cellW + 12);
      const y = gridY + 42 + Math.floor(index / 6) * (cellH + 12);
      ctx.fillStyle = done ? palette.litCell : palette.card;
      ctx.fillRect(x, y, cellW, cellH);
      ctx.strokeStyle = done ? palette.accent : palette.line;
      ctx.lineWidth = done ? 2 : 1;
      if (!done) ctx.setLineDash([4, 4]);
      ctx.strokeRect(x, y, cellW, cellH);
      ctx.setLineDash([]);
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillStyle = palette.muted; ctx.font = `600 13px ${mono}`;
      ctx.fillText(month.name, x + 10, y + 12);
      ctx.fillStyle = palette.ink; ctx.font = `700 26px ${serif}`;
      ctx.fillText(`${done}/${items.length}`, x + 10, y + 40);
    });

    const typeY = gridY + 42 + 2 * cellH + 12 + 28;
    ctx.fillStyle = palette.ink; ctx.font = `700 23px ${serif}`; ctx.fillText('五种类型', X, typeY);
    Object.values(CATEGORIES).forEach((category, index) => {
      const items = CURATED_EXPERIMENTS.filter((exp) => exp.category === category.id);
      const done = items.filter((exp) => state.logs[exp.id]).length;
      const y = typeY + 40 + index * 36;
      const width = items.length ? (done / items.length) * (innerW - 150) : 0;
      ctx.fillStyle = palette.muted; ctx.font = `500 14px ${sans}`; ctx.textAlign = 'left';
      ctx.fillText(category.name, X, y);
      ctx.fillStyle = palette.track; ctx.fillRect(X + 92, y + 2, innerW - 150, 12);
      ctx.fillStyle = category.color; ctx.fillRect(X + 92, y + 2, width, 12);
      ctx.fillStyle = palette.ink; ctx.fillText(`${done}/${items.length}`, X + innerW - 48, y);
    });

    noteY = typeY + 40 + 5 * 36 + 28;
    noteH = 250;
  } else {
    noteY = metricsY + 162;
    noteH = 340;
  }

  let featured = options.featuredNoteId ? stats.donePairs.find((pair) => pair.exp.id === options.featuredNoteId) : null;
  featured ||= stats.donePairs.find((pair) => pair.log.note) || stats.donePairs[0] || null;
  const accent = featured ? moodById.get(featured.log.mood)?.color || palette.accent : palette.accent;
  ctx.fillStyle = palette.card; ctx.fillRect(X, noteY, innerW, noteH);
  ctx.strokeStyle = palette.line; ctx.lineWidth = 1; ctx.strokeRect(X, noteY, innerW, noteH);
  ctx.fillStyle = accent; ctx.fillRect(X, noteY, 8, noteH);
  ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.font = `600 14px ${mono}`; ctx.fillText('FEATURED FIELD NOTE · 精选田野手账', X + 28, noteY + 22);
  if (featured) {
    ctx.fillStyle = palette.ink; ctx.font = `700 24px ${serif}`; ctx.fillText(truncateText(ctx, `${specimenCode(featured.exp)} · ${featured.exp.title}`, innerW - 58), X + 28, noteY + 56);
    ctx.fillStyle = palette.softInk; ctx.font = `400 22px ${serif}`;
    const quote = featured.log.note ? `“${featured.log.note}”` : `“今天认真完成了这件毫无 KPI 的小事，盖下一枚「${moodById.get(featured.log.mood)?.label}」印章。”`;
    const maxLines = aspect === 'square' ? 6 : 4;
    wrap(ctx, quote, innerW - 58, maxLines).forEach((line, index) => ctx.fillText(line, X + 28, noteY + 104 + index * 34));
    ctx.fillStyle = palette.subtle; ctx.font = `500 13px ${mono}`; ctx.fillText(`RECORDED ON ${formatDate(featured.log.completedAt)}`, X + 28, noteY + noteH - 32);
  } else {
    ctx.fillStyle = palette.ink; ctx.font = `700 24px ${serif}`; ctx.fillText('第 0 天的空白田野手账', X + 28, noteY + 58);
    ctx.fillStyle = palette.muted; ctx.font = `400 22px ${serif}`;
    wrap(ctx, '完成第一个微实验后，你亲手写下的那一刻细节，会被郑重地印在这里。', innerW - 58, 4).forEach((line, index) => ctx.fillText(line, X + 28, noteY + 108 + index * 36));
  }

  const manifestoY = noteY + noteH + (aspect === 'square' ? 36 : 30);
  const manifesto = options.manifestoIndex === 'custom' ? options.customManifesto || MANIFESTOS[0] : MANIFESTOS[options.manifestoIndex] || MANIFESTOS[0];
  ctx.fillStyle = palette.accent; ctx.font = `600 13px ${mono}`; ctx.fillText('ANTI-HUSTLE MANIFESTO · 反效率宣言', X, manifestoY);
  ctx.fillStyle = palette.ink; ctx.font = `700 23px ${serif}`;
  wrap(ctx, `「${manifesto}」`, innerW, 2).forEach((line, index) => ctx.fillText(line, X, manifestoY + 34 + index * 34));

  ctx.fillStyle = palette.muted; ctx.font = `500 13px ${mono}`;
  ctx.fillText('无用快乐实验室 · ZERO KPI · 100% UNHURRIED JOY', X, H - M - 30);
}
