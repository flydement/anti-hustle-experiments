import { CATEGORIES, MOOD_STAMPS } from '../data/experiments';
import type { Experiment, LabState, LogEntry, MoodId } from '../types';
import { formatDate, specimenCode } from './format';
import { computeStats } from './stats';

export type JournalSort = 'recent' | 'oldest' | 'happy';

export interface JournalQuery {
  mood: MoodId | 'all';
  q: string;
  sort?: JournalSort;
  onlyWithNote?: boolean;
  page: number;
}

export function filterNotes(
  state: LabState,
  query: Pick<JournalQuery, 'mood' | 'q' | 'sort' | 'onlyWithNote'>,
): Array<{ exp: Experiment; log: LogEntry }> {
  const keyword = query.q.trim().toLocaleLowerCase();
  const list = computeStats(state).donePairs.filter(({ exp, log }) => {
    if (query.mood !== 'all' && log.mood !== query.mood) return false;
    if (query.onlyWithNote && !log.note.trim()) return false;
    if (!keyword) return true;
    const mood = MOOD_STAMPS.find((item) => item.id === log.mood);
    return [exp.title, log.note, specimenCode(exp), mood?.label || ''].join(' ').toLocaleLowerCase().includes(keyword);
  });
  if (query.sort === 'oldest') {
    list.sort((a, b) => Date.parse(a.log.completedAt) - Date.parse(b.log.completedAt));
  } else if (query.sort === 'happy') {
    list.sort((a, b) => b.log.happiness - a.log.happiness || Date.parse(b.log.completedAt) - Date.parse(a.log.completedAt));
  }
  return list;
}

export function readJournalQuery(search = window.location.search): Required<JournalQuery> {
  const params = new URLSearchParams(search);
  const mood = params.get('mood');
  const sort = params.get('sort');
  const page = Number(params.get('page'));
  return {
    mood: MOOD_STAMPS.some((item) => item.id === mood) ? mood as MoodId : 'all',
    q: params.get('q') || '',
    sort: sort === 'oldest' || sort === 'happy' ? sort : 'recent',
    onlyWithNote: params.get('noted') === '1',
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

export function writeJournalQuery(query: Required<JournalQuery>): void {
  const params = new URLSearchParams();
  if (query.mood !== 'all') params.set('mood', query.mood);
  if (query.q.trim()) params.set('q', query.q.trim());
  if (query.sort !== 'recent') params.set('sort', query.sort);
  if (query.onlyWithNote) params.set('noted', '1');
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
