import { CATEGORIES, MOOD_STAMPS } from '../data/experiments';
import type { Experiment, LabState, LogEntry, MoodId } from '../types';
import { formatDate, specimenCode } from './format';
import { computeStats } from './stats';

export interface JournalQuery {
  mood: MoodId | 'all';
  q: string;
  page: number;
}

export function filterNotes(state: LabState, query: Pick<JournalQuery, 'mood' | 'q'>): Array<{ exp: Experiment; log: LogEntry }> {
  const keyword = query.q.trim().toLocaleLowerCase();
  return computeStats(state).donePairs.filter(({ exp, log }) => {
    if (query.mood !== 'all' && log.mood !== query.mood) return false;
    if (!keyword) return true;
    const mood = MOOD_STAMPS.find((item) => item.id === log.mood);
    return [exp.title, log.note, specimenCode(exp), mood?.label || ''].join(' ').toLocaleLowerCase().includes(keyword);
  });
}

export function readJournalQuery(search = window.location.search): JournalQuery {
  const params = new URLSearchParams(search);
  const mood = params.get('mood');
  const page = Number(params.get('page'));
  return {
    mood: MOOD_STAMPS.some((item) => item.id === mood) ? mood as MoodId : 'all',
    q: params.get('q') || '',
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

export function writeJournalQuery(query: JournalQuery): void {
  const params = new URLSearchParams();
  if (query.mood !== 'all') params.set('mood', query.mood);
  if (query.q.trim()) params.set('q', query.q.trim());
  if (query.page > 1) params.set('page', String(query.page));
  const suffix = params.toString();
  history.replaceState(null, '', `${import.meta.env.BASE_URL}journal.html${suffix ? `?${suffix}` : ''}`);
}

export function formatJournalMarkdown(state: LabState, now = new Date()): string {
  const stats = computeStats(state);
  const author = state.prefs.author.trim() || '无用快乐研究员';
  const lines: string[] = [
    '# 无用快乐实验室 · 田野手账',
    '',
    `> 研究员：${author} · 导出日期：${formatDate(now.toISOString())} · 共 ${stats.totalDone} 枚印章`,
    '',
  ];
  if (!stats.donePairs.length) {
    lines.push('还没有写下手账。');
    return `${lines.join('\n')}\n`;
  }
  const moodById = new Map(MOOD_STAMPS.map((mood) => [mood.id, mood]));
  for (const { exp, log } of stats.donePairs) {
    const mood = moodById.get(log.mood);
    const category = CATEGORIES[exp.category];
    lines.push(`## ${specimenCode(exp)} · ${exp.title}`);
    lines.push('');
    lines.push(`- 日期：${formatDate(log.completedAt)}`);
    lines.push(`- 主题：${category.name} · 时长：${exp.duration}`);
    lines.push(`- 心情：${mood?.label || log.mood} · 快乐指数：${log.happiness}/10`);
    if (log.note) {
      lines.push('');
      lines.push(log.note);
    }
    lines.push('');
  }
  return `${lines.join('\n').trimEnd()}\n`;
}
