import { CATEGORIES, CURATED_EXPERIMENTS, DURATION_OPTIONS } from '../data/experiments';
import type { CategoryId, Duration, Experiment, LabState } from '../types';
import { specimenCode } from './format';

export const DURATION_MINUTES: Record<Experiment['duration'], number> = {
  '5 分钟': 5,
  '15 分钟': 15,
  '半小时': 30,
  '随时': 5,
};

export const CATALOG_PAGE_SIZE = 9;
export const JOURNAL_PAGE_SIZE = 6;
export const STUDIO_PAGE_SIZE = 8;

export type StatusFilter = 'all' | 'todo' | 'done' | 'saved' | 'custom';
export type SortMode = 'default' | 'todo' | 'happy' | 'useless';
export type ViewMode = 'grid' | 'list';

export interface CatalogQuery {
  category?: CategoryId | 'all';
  status?: StatusFilter;
  duration?: Duration | 'all';
  q?: string;
  sort?: SortMode;
  view?: ViewMode;
  page?: number;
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

export function isSaved(state: LabState, id: string): boolean {
  return (state.savedIds ?? []).includes(id);
}

export function toggleSaved(state: LabState, id: string): boolean {
  const saved = new Set(state.savedIds ?? []);
  const next = !saved.has(id);
  if (next) saved.add(id);
  else saved.delete(id);
  state.savedIds = [...saved];
  return next;
}

export function neighbors(state: LabState, id: string): { prev: Experiment | null; next: Experiment | null } {
  const list = allExperiments(state);
  const index = list.findIndex((exp) => exp.id === id);
  if (index < 0) return { prev: null, next: null };
  return {
    prev: index > 0 ? list[index - 1] : null,
    next: index < list.length - 1 ? list[index + 1] : null,
  };
}

export function removeCustomExperiment(state: LabState, id: string): void {
  state.customExperiments = state.customExperiments.filter((item) => item.id !== id);
  delete state.logs[id];
  delete state.checks[id];
  state.savedIds = (state.savedIds ?? []).filter((item) => item !== id);
  if (state.todayPick?.experimentId === id) state.todayPick = null;
  if (state.prefs.selectedNoteExpId === id) state.prefs.selectedNoteExpId = '';
}

export function duplicateCustomExperiment(state: LabState, id: string, now = Date.now()): Experiment | null {
  const source = state.customExperiments.find((item) => item.id === id);
  if (!source) return null;
  const maxIndex = state.customExperiments.reduce((max, item) => Math.max(max, item.customIndex || 0), 0);
  const baseTitle = source.title.replace(/（副本）$/, '').slice(0, 36);
  const copy: Experiment = {
    ...source,
    id: `custom-${now}-${Math.random().toString(36).slice(2, 6)}`,
    isCustom: true,
    customIndex: maxIndex + 1,
    title: `${baseTitle}（副本）`,
    steps: [...source.steps],
  };
  state.customExperiments.push(copy);
  return copy;
}

export function setStepChecks(state: LabState, id: string, indexes: number[]): void {
  const unique = [...new Set(indexes.filter((item) => Number.isInteger(item) && item >= 0))].sort((a, b) => a - b);
  if (unique.length) state.checks[id] = unique;
  else delete state.checks[id];
}

export function filterExperiments(state: LabState, query: CatalogQuery): Experiment[] {
  const keyword = (query.q || '').trim().toLocaleLowerCase();
  const saved = new Set(state.savedIds ?? []);
  const result = allExperiments(state).filter((exp) => {
    if (query.category && query.category !== 'all' && exp.category !== query.category) return false;
    if (query.duration && query.duration !== 'all' && exp.duration !== query.duration) return false;
    const done = Boolean(state.logs[exp.id]);
    if (query.status === 'done' && !done) return false;
    if (query.status === 'todo' && done) return false;
    if (query.status === 'saved' && !saved.has(exp.id)) return false;
    if (query.status === 'custom' && !exp.isCustom) return false;
    if (!keyword) return true;
    const log = state.logs[exp.id];
    const monthLabel = exp.month ? `${exp.month}月` : '';
    return [exp.title, exp.why, exp.prompt, exp.steps.join(' '), exp.duration, categoryName(exp.category), specimenCode(exp), monthLabel, log?.note || '']
      .join(' ')
      .toLocaleLowerCase()
      .includes(keyword);
  });

  if (query.sort === 'todo') {
    result.sort((a, b) => Number(Boolean(state.logs[a.id])) - Number(Boolean(state.logs[b.id])));
  } else if (query.sort === 'happy') {
    result.sort((a, b) => (state.logs[b.id]?.happiness || 0) - (state.logs[a.id]?.happiness || 0));
  } else if (query.sort === 'useless') {
    result.sort((a, b) => b.uselessness - a.uselessness);
  }
  return result;
}

export function readCatalogQuery(search = window.location.search): Required<CatalogQuery> {
  const params = new URLSearchParams(search);
  const category = params.get('category');
  const status = params.get('status');
  const duration = params.get('duration');
  const sort = params.get('sort');
  const view = params.get('view');
  const page = Number(params.get('page'));
  return {
    category: category && (category === 'all' || Object.hasOwn(CATEGORIES, category)) ? category as CategoryId | 'all' : 'all',
    status: status === 'todo' || status === 'done' || status === 'saved' || status === 'custom' ? status : 'all',
    duration: duration && DURATION_OPTIONS.includes(duration as Duration) ? duration as Duration : 'all',
    q: params.get('q') || '',
    sort: sort === 'todo' || sort === 'happy' || sort === 'useless' ? sort : 'default',
    view: view === 'list' ? 'list' : 'grid',
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

export function writeCatalogQuery(query: Required<CatalogQuery>): void {
  const params = new URLSearchParams();
  if (query.category !== 'all') params.set('category', query.category);
  if (query.status !== 'all') params.set('status', query.status);
  if (query.duration !== 'all') params.set('duration', query.duration);
  if (query.q.trim()) params.set('q', query.q.trim());
  if (query.sort !== 'default') params.set('sort', query.sort);
  if (query.view !== 'grid') params.set('view', query.view);
  if (query.page > 1) params.set('page', String(query.page));
  const suffix = params.toString();
  history.replaceState(null, '', `${import.meta.env.BASE_URL}experiments.html${suffix ? `?${suffix}` : ''}`);
}

export function drawExperiment(
  state: LabState,
  options: { excludeId?: string; duration?: Duration | 'all'; random?: () => number } = {},
): { exp: Experiment; replay: boolean } | null {
  const random = options.random ?? Math.random;
  const all = allExperiments(state);
  const byDuration = options.duration && options.duration !== 'all'
    ? all.filter((exp) => exp.duration === options.duration)
    : all;
  const scope = byDuration.length ? byDuration : all;
  const pending = scope.filter((exp) => !state.logs[exp.id]);
  const replay = pending.length === 0;
  let pool = replay ? scope : pending;
  if (options.excludeId && pool.length > 1) {
    const filtered = pool.filter((exp) => exp.id !== options.excludeId);
    if (filtered.length) pool = filtered;
  }
  if (!pool.length) return null;
  const index = Math.min(pool.length - 1, Math.floor(random() * pool.length));
  return { exp: pool[index], replay };
}
