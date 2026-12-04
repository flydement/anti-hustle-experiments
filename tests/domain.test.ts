import test from 'node:test';
import assert from 'node:assert/strict';
import { CURATED_EXPERIMENTS } from '../src/data/experiments';
import { filterExperiments } from '../src/domain/experiments';
import { computeStats } from '../src/domain/stats';
import { normalizeState, parseBackup } from '../src/state/validation';
import type { LabState } from '../src/types';

const empty = (): LabState => ({ logs: {}, customExperiments: [], prefs: { author: '研究员', manifestoIndex: 0, customManifesto: '', selectedNoteExpId: '' } });

test('curated library still contains 30 balanced experiments', () => {
  assert.equal(CURATED_EXPERIMENTS.length, 30);
  assert.equal(new Set(CURATED_EXPERIMENTS.map((exp) => exp.id)).size, 30);
  assert.equal(new Set(CURATED_EXPERIMENTS.map((exp) => exp.category)).size, 5);
});

test('filters by keyword, category, status and sorts pending first', () => {
  const state = empty();
  state.logs['exp-01'] = { completedAt: '2026-12-04T00:00:00Z', updatedAt: '2026-12-04T00:00:00Z', mood: 'calm', happiness: 9, note: '闻到橘子香' };
  assert.equal(filterExperiments(state, { q: '橘子', category: 'all', status: 'all', sort: 'default', view: 'grid' }).length, 1);
  assert.equal(filterExperiments(state, { category: 'sensory', status: 'todo', q: '', sort: 'default', view: 'grid' }).length, 5);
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
});
