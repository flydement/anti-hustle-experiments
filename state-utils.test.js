import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeBackup, normalizeCustomExperiment, normalizeLog, normalizePrefs } from './state-utils.js';

const validCustom = {
  id: 'custom-1',
  title: '看云',
  category: 'poetic',
  duration: '5 分钟',
  uselessness: 4,
  steps: ['抬头', '命名'],
};

test('normalizes logs and clamps invalid happiness', () => {
  const log = normalizeLog({ mood: 'unknown', happiness: 99, note: '  快乐  ' }, '2026-12-04T00:00:00.000Z');
  assert.equal(log.happiness, 10);
  assert.equal(log.mood, 'relaxed');
  assert.equal(log.note, '快乐');
  assert.equal(log.completedAt, '2026-12-04T00:00:00.000Z');
  assert.equal(normalizeLog(null), null);
});

test('sanitizes custom experiments and rejects unsafe categories', () => {
  const custom = normalizeCustomExperiment({ ...validCustom, uselessness: -2, steps: [' ', '<script>'] });
  assert.equal(custom.uselessness, 1);
  assert.deepEqual(custom.steps, ['<script>']);
  assert.equal(normalizeCustomExperiment({ ...validCustom, category: '__proto__' }), null);
});

test('normalizes preferences to supported values', () => {
  const prefs = normalizePrefs({ author: 'x'.repeat(40), manifestoIndex: 999, customManifesto: '慢慢来' });
  assert.equal(prefs.author.length, 20);
  assert.equal(prefs.manifestoIndex, 0);
  assert.equal(prefs.customManifesto, '慢慢来');
  assert.equal(normalizePrefs({ manifestoIndex: 'custom' }).manifestoIndex, 'custom');
});

test('parses backups while dropping malformed and duplicate entries', () => {
  const backup = normalizeBackup({
    logs: {
      day1: { mood: 'relaxed', happiness: 8, note: '看云' },
      broken: null,
    },
    customExperiments: [validCustom, validCustom, { ...validCustom, id: 'custom-2' }],
  });
  assert.equal(Object.keys(backup.logs).length, 1);
  assert.equal(backup.customExperiments.length, 2);
  assert.throws(() => normalizeBackup({ unexpected: true }));
});
