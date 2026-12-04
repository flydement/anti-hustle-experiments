import { CATEGORIES, CURATED_EXPERIMENTS } from '../data/experiments';
import type { CategoryId, Experiment, LabState } from '../types';
import { specimenCode } from './format';

export const DURATION_MINUTES: Record<Experiment['duration'], number> = {
  '5 分钟': 5,
  '15 分钟': 15,
  '半小时': 30,
  '随时': 5,
};

export type StatusFilter = 'all' | 'todo' | 'done';
export type SortMode = 'default' | 'todo' | 'happy';
export type ViewMode = 'grid' | 'list';

export interface CatalogQuery {
  category?: CategoryId | 'all';
  status?: StatusFilter;
  q?: string;
  sort?: SortMode;
  view?: ViewMode;
}

export function allExperiments(state: LabState): Experiment[] {
  return [...CURATED_EXPERIMENTS, ...state.customExperiments];
}

export function findExperiment(state: LabState, id: string | null): Experiment | null {
  if (!id) return null;
  return allExperiments(state).find((exp) => exp.id === id) || null;
}

export function categoryName(id: CategoryId): string {
  return CATEGORIES[id]?.name || '未分类';
}

export function filterExperiments(state: LabState, query: CatalogQuery): Experiment[] {
  const keyword = (query.q || '').trim().toLocaleLowerCase();
  const result = allExperiments(state).filter((exp) => {
    if (query.category && query.category !== 'all' && exp.category !== query.category) return false;
    const done = Boolean(state.logs[exp.id]);
    if (query.status === 'done' && !done) return false;
    if (query.status === 'todo' && done) return false;
    if (!keyword) return true;
    const log = state.logs[exp.id];
    return [exp.title, exp.why, exp.prompt, exp.duration, categoryName(exp.category), specimenCode(exp), log?.note || '']
      .join(' ')
      .toLocaleLowerCase()
      .includes(keyword);
  });

  if (query.sort === 'todo') {
    result.sort((a, b) => Number(Boolean(state.logs[a.id])) - Number(Boolean(state.logs[b.id])));
  } else if (query.sort === 'happy') {
    result.sort((a, b) => (state.logs[b.id]?.happiness || 0) - (state.logs[a.id]?.happiness || 0));
  }
  return result;
}

export function readCatalogQuery(search = window.location.search): Required<CatalogQuery> {
  const params = new URLSearchParams(search);
  const category = params.get('category');
  const status = params.get('status');
  const sort = params.get('sort');
  const view = params.get('view');
  return {
    category: category && (category === 'all' || Object.hasOwn(CATEGORIES, category)) ? category as CategoryId | 'all' : 'all',
    status: status === 'todo' || status === 'done' ? status : 'all',
    q: params.get('q') || '',
    sort: sort === 'todo' || sort === 'happy' ? sort : 'default',
    view: view === 'list' ? 'list' : 'grid',
  };
}

export function writeCatalogQuery(query: Required<CatalogQuery>): void {
  const params = new URLSearchParams();
  if (query.category !== 'all') params.set('category', query.category);
  if (query.status !== 'all') params.set('status', query.status);
  if (query.q.trim()) params.set('q', query.q.trim());
  if (query.sort !== 'default') params.set('sort', query.sort);
  if (query.view !== 'grid') params.set('view', query.view);
  const suffix = params.toString();
  history.replaceState(null, '', `${import.meta.env.BASE_URL}experiments.html${suffix ? `?${suffix}` : ''}`);
}

export function drawExperiment(state: LabState): { exp: Experiment; replay: boolean } | null {
  const all = allExperiments(state);
  const pending = all.filter((exp) => !state.logs[exp.id]);
  const replay = pending.length === 0;
  const pool = replay ? all : pending;
  if (!pool.length) return null;
  return { exp: pool[Math.floor(Math.random() * pool.length)], replay };
}
