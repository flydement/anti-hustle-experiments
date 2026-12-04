import { MOOD_STAMPS } from '../data/experiments';
import type { Experiment, LabState, LogEntry, MoodId } from '../types';
import { specimenCode } from './format';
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
