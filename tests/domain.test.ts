import test from 'node:test';
import assert from 'node:assert/strict';
import { CURATED_EXPERIMENTS } from '../src/data/experiments';
import { drawExperiment, filterExperiments } from '../src/domain/experiments';
import { paginate } from '../src/domain/paging';
import { computeStats } from '../src/domain/stats';
import { assignToday, currentToday } from '../src/domain/today';
import { applyBackup } from '../src/state/store';
import { normalizeState, parseBackup } from '../src/state/validation';
import type { LabState } from '../src/types';

const empty = (): LabState => ({
  logs: {},
  customExperiments: [],
  prefs: { author: '研究员', manifestoIndex: 0, customManifesto: '', selectedNoteExpId: '' },
  savedIds: [],
  checks: {},
  todayPick: null,
});

test('curated library covers twelve months and five categories', () => {
  assert.equal(CURATED_EXPERIMENTS.length, 90);
  assert.equal(new Set(CURATED_EXPERIMENTS.map((exp) => exp.id)).size, 90);
  assert.equal(new Set(CURATED_EXPERIMENTS.map((exp) => exp.category)).size, 5);
  for (let month = 1; month <= 12; month += 1) {
    const inMonth = CURATED_EXPERIMENTS.filter((exp) => exp.month === month);
    assert.ok(inMonth.length >= 5, `month ${month} is thin`);
    assert.equal(new Set(inMonth.map((exp) => exp.category)).size, 5, `month ${month} misses a category`);
  }
});

test('today draw prefers the current month, and the catalog can filter by it', () => {
  const state = empty();
  const drawn = drawExperiment(state, { now: new Date(2026, 11, 4, 15), random: () => 0 });
  assert.equal(drawn?.exp.month, 12);
  const december = filterExperiments(state, { month: 12, category: 'all', status: 'all', q: '', sort: 'default', view: 'grid' });
  assert.ok(december.length >= 5);
  assert.ok(december.every((exp) => exp.month === 12));
  assert.equal(filterExperiments(state, { month: 12, q: '十二月', category: 'all', status: 'all', sort: 'default', view: 'grid' }).length, december.length);
});

test('filters by keyword, category, status and sorts pending first', () => {
  const state = empty();
  state.logs['exp-01'] = { completedAt: '2026-12-04T00:00:00Z', updatedAt: '2026-12-04T00:00:00Z', mood: 'calm', happiness: 9, note: '闻到橘子香' };
  assert.equal(filterExperiments(state, { q: '橘子', category: 'all', status: 'all', sort: 'default', view: 'grid' }).length, 1);
  const sensoryTodo = CURATED_EXPERIMENTS.filter((exp) => exp.category === 'sensory' && exp.id !== 'exp-01').length;
  assert.equal(filterExperiments(state, { category: 'sensory', status: 'todo', q: '', sort: 'default', view: 'grid' }).length, sensoryTodo);
  const sorted = filterExperiments(state, { category: 'all', status: 'all', q: '', sort: 'todo', view: 'grid' });
  assert.notEqual(sorted[0].id, 'exp-01');
});

test('stats aggregate curated, custom, moods and duration', () => {
  const state = empty();
  state.customExperiments.push({ id: 'custom-1', isCustom: true, customIndex: 1, title: '看云', category: 'poetic', duration: '15 分钟', uselessness: 5, steps: ['抬头'], why: '', prompt: '' });
  state.logs['exp-01'] = { completedAt: '2026-12-04T00:00:00Z', updatedAt: '2026-12-04T00:00:00Z', mood: 'calm', happiness: 8, note: '' };
  state.logs['custom-1'] = { completedAt: '2026-12-04T01:00:00Z', updatedAt: '2026-12-04T01:00:00Z', mood: 'calm', happiness: 10, note: '' };
  const stats = computeStats(state);
  assert.equal(stats.totalDone, 2);
  assert.equal(stats.avgHappiness, 9);
  assert.equal(stats.totalMinutes, 20);
  assert.equal(stats.topMood?.id, 'calm');
});

test('backup validation rejects collisions and orphan logs', () => {
  const state = normalizeState({
    logs: { ghost: { mood: 'calm', happiness: 8 }, 'exp-01': { mood: 'calm', happiness: 99 } },
    customExperiments: [
      { id: 'exp-02', title: '碰撞', category: 'poetic', steps: ['一步'] },
      { id: 'custom-1', title: '自创', category: 'poetic', steps: ['抬头'], uselessness: -4 },
      { id: 'custom-1', title: '重复', category: 'poetic', steps: ['重复'] },
    ],
  });
  assert.equal(state.customExperiments.length, 1);
  assert.equal(state.customExperiments[0].uselessness, 1);
  assert.deepEqual(Object.keys(state.logs), ['exp-01']);
  assert.equal(state.logs['exp-01'].happiness, 10);
});

test('backup parser validates app identity and structure', () => {
  assert.throws(() => parseBackup(JSON.stringify({ logs: {} })));
  const state = parseBackup(JSON.stringify({ app: 'anti-hustle-life-lab', version: 2, logs: {}, customExperiments: [] }));
  assert.equal(state.customExperiments.length, 0);
  assert.deepEqual(state.savedIds, []);
  assert.equal(state.todayPick, null);
});

test('catalog can isolate self-made experiments', () => {
  const state = empty();
  state.customExperiments.push({ id: 'custom-1', isCustom: true, customIndex: 1, title: '窗边看云', category: 'poetic', duration: '5 分钟', uselessness: 5, steps: ['抬头'], why: '', prompt: '' });
  const listed = filterExperiments(state, { status: 'custom', category: 'all', q: '', sort: 'default', view: 'grid' });
  assert.deepEqual(listed.map((exp) => exp.id), ['custom-1']);
  assert.equal(filterExperiments(state, { status: 'custom', category: 'sensory', q: '', sort: 'default', view: 'grid' }).length, 0);
});

test('saved filter, pagination and today pick stay inside pure helpers', () => {
  const state = empty();
  state.savedIds = ['exp-05'];
  assert.equal(filterExperiments(state, { status: 'saved', category: 'all', q: '', sort: 'default', view: 'grid' }).map((exp) => exp.id).join(','), 'exp-05');
  const page = paginate([1, 2, 3, 4, 5], 2, 2);
  assert.deepEqual(page.items, [3, 4]);
  assert.equal(page.pages, 3);
  assert.equal(paginate([1], 9, 2).page, 1);

  const now = new Date(2026, 11, 4, 15, 0, 0);
  assert.equal(assignToday(state, { now, random: () => 0 })?.exp.id, 'exp-12');
  assert.equal(currentToday(state, now)?.exp.id, 'exp-12');
  assert.equal(assignToday(state, { now, excludeId: 'exp-12', random: () => 0 })?.exp.month, 12);
  assert.notEqual(state.todayPick?.experimentId, 'exp-12');
  assert.equal(currentToday(state, new Date(2026, 11, 5, 9, 0, 0)), null);
});

test('normalization keeps wishlist, step checks and drops broken references', () => {
  const state = normalizeState({
    logs: {},
    savedIds: ['exp-01', 'ghost', 'exp-01'],
    checks: { 'exp-01': [0, 0, 99, -1], missing: [0] },
    todayPick: { date: '2026-12-04', experimentId: 'exp-03', replay: false },
  });
  assert.deepEqual(state.savedIds, ['exp-01']);
  assert.deepEqual(state.checks['exp-01'], [0]);
  assert.equal(state.todayPick?.experimentId, 'exp-03');
  const incoming = empty();
  incoming.savedIds = ['exp-02'];
  incoming.logs['exp-02'] = { completedAt: '2026-12-04T00:00:00Z', updatedAt: '2026-12-04T00:00:00Z', mood: 'calm', happiness: 7, note: '' };
  applyBackup(state, incoming, 'merge');
  assert.deepEqual(state.savedIds, ['exp-01', 'exp-02']);
  assert.equal(state.logs['exp-02'].happiness, 7);
});
