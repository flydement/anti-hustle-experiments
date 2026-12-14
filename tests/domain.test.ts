import test from 'node:test';
import assert from 'node:assert/strict';
import { CURATED_EXPERIMENTS } from '../src/data/experiments';
import { currentStreak, daysInMonth, formatTimer, longestStreak, shiftMonth, specimenCode } from '../src/domain/format';
import { drawExperiment, duplicateCustomExperiment, filterExperiments, readCatalogQuery, setStepChecks } from '../src/domain/experiments';
import { filterNotes, formatJournalMarkdown, readJournalQuery } from '../src/domain/journal';
import { paginate } from '../src/domain/paging';
import { computeActivitySummary, computeDurationBreakdown, computeStats, yearlyMonthlyCounts } from '../src/domain/stats';
import { assignToday, currentToday, pinToday } from '../src/domain/today';
import { applyBackup } from '../src/state/store';
import { normalizePrefs, normalizeState, parseBackup } from '../src/state/validation';
import type { LabState } from '../src/types';

const empty = (): LabState => ({
  logs: {},
  customExperiments: [],
  prefs: { author: '研究员', manifestoIndex: 0, customManifesto: '', selectedNoteExpId: '', posterTheme: 'paper', posterAspect: 'portrait' },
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

test('calendar months follow the real length, including leap days', () => {
  assert.equal(daysInMonth(2024, 2), 29);
  assert.equal(daysInMonth(2025, 2), 28);
  assert.equal(daysInMonth(1900, 2), 28);
  assert.equal(daysInMonth(2000, 2), 29);
  assert.equal(daysInMonth(2026, 12), 31);
  assert.deepEqual(shiftMonth(2026, 1, -1), { year: 2025, month: 12 });
  assert.deepEqual(shiftMonth(2026, 12, 1), { year: 2027, month: 1 });
});

test('specimen codes stay month-free and streak counts consecutive local days', () => {
  assert.equal(specimenCode({ id: 'exp-86', month: 12 }), 'NO. 86');
  assert.equal(specimenCode({ day: 7 }), 'DAY 07');
  assert.equal(specimenCode({ isCustom: true, customIndex: 3 }), 'LAB 03');
  const today = new Date(2026, 11, 5, 12, 0, 0);
  assert.equal(currentStreak(['2026-12-03', '2026-12-04', '2026-12-05'], today), 3);
  assert.equal(currentStreak(['2026-12-03', '2026-12-04'], today), 2);
  assert.equal(currentStreak(['2026-12-01'], today), 0);
});

test('keyword search reaches month labels and step text', () => {
  const state = empty();
  const december = filterExperiments(state, { q: '12月', category: 'all', status: 'all', sort: 'default', view: 'grid' });
  assert.ok(december.length >= 5);
  assert.ok(december.every((exp) => exp.month === 12));
  const step = CURATED_EXPERIMENTS[0].steps[0].slice(0, 8);
  const byStep = filterExperiments(state, { q: step, category: 'all', status: 'all', sort: 'default', view: 'grid' });
  assert.ok(byStep.some((exp) => exp.id === CURATED_EXPERIMENTS[0].id));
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
  assert.equal(assignToday(state, { now, random: () => 0 })?.exp.id, 'exp-01');
  assert.equal(currentToday(state, now)?.exp.id, 'exp-01');
  assert.equal(assignToday(state, { now, excludeId: 'exp-01', random: () => 0 })?.exp.id, 'exp-02');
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

test('activity summary aggregates monthly count, weekly count and streak', () => {
  const state = empty();
  state.logs['exp-01'] = { completedAt: '2026-12-03T10:00:00', updatedAt: '2026-12-03T10:00:00', mood: 'calm', happiness: 8, note: '' };
  state.logs['exp-02'] = { completedAt: '2026-12-04T10:00:00', updatedAt: '2026-12-04T10:00:00', mood: 'bright', happiness: 9, note: '' };
  state.logs['exp-03'] = { completedAt: '2026-11-20T10:00:00', updatedAt: '2026-11-20T10:00:00', mood: 'tender', happiness: 7, note: '' };
  const summary = computeActivitySummary(state, new Date(2026, 11, 5, 12, 0, 0));
  assert.equal(summary.year, 2026);
  assert.equal(summary.month, 12);
  assert.equal(summary.monthCount, 2);
  assert.equal(summary.weekCount, 2);
  assert.equal(summary.streak, 2);
});

test('setStepChecks deduplicates, sorts and removes empty entries', () => {
  const state = empty();
  setStepChecks(state, 'exp-01', [2, 0, 2, -1]);
  assert.deepEqual(state.checks['exp-01'], [0, 2]);
  setStepChecks(state, 'exp-01', []);
  assert.equal('exp-01' in state.checks, false);
});

test('formatJournalMarkdown renders readable notes and handles empty journals', () => {
  const state = empty();
  const emptyMd = formatJournalMarkdown(state, new Date(2026, 11, 8, 12, 0, 0));
  assert.ok(emptyMd.includes('还没有写下手账'));
  state.logs['exp-01'] = { completedAt: '2026-12-08T09:00:00', updatedAt: '2026-12-08T09:00:00', mood: 'healed', happiness: 10, note: '剥开橘子时满屋子都是香味。' };
  const md = formatJournalMarkdown(state, new Date(2026, 11, 8, 12, 0, 0));
  assert.ok(md.includes('共 1 枚印章'));
  assert.ok(md.includes('DAY 01'));
  assert.ok(md.includes('被治愈 · 快乐指数：10/10'));
  assert.ok(md.includes('剥开橘子时满屋子都是香味。'));
});

test('longestStreak and formatTimer handle boundaries accurately', () => {
  assert.equal(longestStreak([]), 0);
  assert.equal(longestStreak(['2026-12-01', '2026-12-02', '2026-12-05', '2026-12-06', '2026-12-07', '2026-12-07']), 3);
  assert.equal(longestStreak(['2026-12-31', '2027-01-01']), 2);
  assert.equal(formatTimer(0), '00:00');
  assert.equal(formatTimer(305), '05:05');
  assert.equal(formatTimer(-10), '00:00');
});

test('catalog filters by duration and sorts by uselessness', () => {
  const state = empty();
  const fiveMin = filterExperiments(state, { duration: '5 分钟', category: 'all', status: 'all', q: '', sort: 'useless', view: 'grid' });
  assert.ok(fiveMin.length > 0);
  assert.ok(fiveMin.every((exp) => exp.duration === '5 分钟'));
  assert.ok(fiveMin[0].uselessness >= fiveMin[fiveMin.length - 1].uselessness);
  const parsed = readCatalogQuery('?duration=15%20%E5%88%86%E9%92%9F&sort=useless');
  assert.equal(parsed.duration, '15 分钟');
  assert.equal(parsed.sort, 'useless');
});

test('drawExperiment and assignToday honor duration filter with fallback', () => {
  const state = empty();
  const drawn = drawExperiment(state, { duration: '5 分钟', random: () => 0 });
  assert.equal(drawn?.exp.duration, '5 分钟');
  const now = new Date(2026, 11, 9, 10, 0, 0);
  const picked = assignToday(state, { now, duration: '15 分钟', random: () => 0 });
  assert.equal(picked?.exp.duration, '15 分钟');
  for (const exp of CURATED_EXPERIMENTS) {
    if (exp.duration === '半小时') {
      state.logs[exp.id] = { completedAt: '2026-12-08T10:00:00Z', updatedAt: '2026-12-08T10:00:00Z', mood: 'calm', happiness: 8, note: '' };
    }
  }
  const fallback = drawExperiment(state, { duration: '半小时', random: () => 0 });
  assert.ok(fallback && fallback.exp.duration === '半小时' && fallback.replay);
});

test('journal filtering supports sorting and onlyWithNote query params', () => {
  const state = empty();
  state.logs['exp-01'] = { completedAt: '2026-12-01T10:00:00Z', updatedAt: '2026-12-01T10:00:00Z', mood: 'calm', happiness: 7, note: '早一点的记录' };
  state.logs['exp-02'] = { completedAt: '2026-12-05T10:00:00Z', updatedAt: '2026-12-05T10:00:00Z', mood: 'calm', happiness: 10, note: '' };
  state.logs['exp-03'] = { completedAt: '2026-12-03T10:00:00Z', updatedAt: '2026-12-03T10:00:00Z', mood: 'bright', happiness: 9, note: '最亮的一天' };
  const oldest = filterNotes(state, { mood: 'all', q: '', sort: 'oldest' });
  assert.deepEqual(oldest.map((item) => item.exp.id), ['exp-01', 'exp-03', 'exp-02']);
  const happy = filterNotes(state, { mood: 'all', q: '', sort: 'happy' });
  assert.equal(happy[0].exp.id, 'exp-02');
  const noted = filterNotes(state, { mood: 'all', q: '', onlyWithNote: true });
  assert.deepEqual(noted.map((item) => item.exp.id), ['exp-03', 'exp-01']);
  const parsed = readJournalQuery('?mood=calm&sort=happy&noted=1');
  assert.equal(parsed.mood, 'calm');
  assert.equal(parsed.sort, 'happy');
  assert.equal(parsed.onlyWithNote, true);
});

test('duplicateCustomExperiment clones custom item with incremented index', () => {
  const state = empty();
  state.customExperiments.push({
    id: 'custom-1',
    isCustom: true,
    customIndex: 2,
    title: '阳台听雨',
    category: 'slow',
    duration: '15 分钟',
    uselessness: 5,
    steps: ['泡茶', '听雨'],
    why: '放松',
    prompt: '雨声像什么？',
  });
  const copy = duplicateCustomExperiment(state, 'custom-1', 12345);
  assert.ok(copy);
  assert.equal(state.customExperiments.length, 2);
  assert.equal(copy.customIndex, 3);
  assert.equal(copy.title, '阳台听雨（副本）');
  assert.notEqual(copy.id, 'custom-1');
  assert.deepEqual(copy.steps, ['泡茶', '听雨']);
});

test('pinToday, yearlyMonthlyCounts, computeDurationBreakdown and poster prefs work cleanly', () => {
  const state = empty();
  const now = new Date(2026, 11, 13, 19, 0, 0);
  const pinned = pinToday(state, 'exp-05', now);
  assert.equal(pinned?.exp.id, 'exp-05');
  assert.equal(pinned?.replay, false);
  assert.equal(currentToday(state, now)?.exp.id, 'exp-05');

  state.logs['exp-01'] = { completedAt: '2025-03-10T10:00:00', updatedAt: '2025-03-10T10:00:00', mood: 'calm', happiness: 9, note: '' };
  state.logs['exp-05'] = { completedAt: '2026-12-13T10:00:00', updatedAt: '2026-12-13T10:00:00', mood: 'bright', happiness: 8, note: '' };
  assert.equal(yearlyMonthlyCounts(state, 2025)[2], 1);
  assert.equal(yearlyMonthlyCounts(state, 2026)[11], 1);

  const breakdown = computeDurationBreakdown(state);
  assert.equal(breakdown.length, 4);
  assert.equal(breakdown.reduce((sum, item) => sum + item.done, 0), 2);

  const prefs = normalizePrefs({ posterTheme: 'moss', posterAspect: 'square' });
  assert.equal(prefs.posterTheme, 'moss');
  assert.equal(prefs.posterAspect, 'square');
  const fallbackPrefs = normalizePrefs({ posterTheme: 'unknown', posterAspect: 'wide' });
  assert.equal(fallbackPrefs.posterTheme, 'paper');
  assert.equal(fallbackPrefs.posterAspect, 'portrait');
});
