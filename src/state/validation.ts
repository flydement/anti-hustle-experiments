import { CATEGORIES, CURATED_EXPERIMENTS, DURATION_OPTIONS, MANIFESTOS, MOOD_STAMPS } from '../data/experiments';
import type { BackupPayload, Experiment, LabState, LogEntry, MoodId, PosterAspect, PosterTheme, Preferences, TodayPick } from '../types';
import { clamp } from '../domain/format';

const moods = new Set(MOOD_STAMPS.map((mood) => mood.id));
const curatedIds = new Set(CURATED_EXPERIMENTS.map((exp) => exp.id));
const isRecord = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const validDate = (value: unknown, fallback: string): string => typeof value === 'string' && !Number.isNaN(Date.parse(value)) ? value : fallback;

export function normalizeLog(value: unknown, now = new Date().toISOString()): LogEntry | null {
  if (!isRecord(value) || typeof value.mood !== 'string') return null;
  const score = Number(value.happiness);
  const completedAt = validDate(value.completedAt, now);
  return {
    completedAt,
    updatedAt: validDate(value.updatedAt, completedAt),
    mood: (moods.has(value.mood as MoodId) ? value.mood : MOOD_STAMPS[0].id) as MoodId,
    happiness: Number.isFinite(score) ? Math.round(clamp(score, 1, 10)) : 8,
    note: typeof value.note === 'string' ? value.note.trim().slice(0, 500) : '',
  };
}

export function normalizeCustom(value: unknown, index = 0): Experiment | null {
  if (!isRecord(value) || typeof value.id !== 'string' || !value.id.trim()) return null;
  if (curatedIds.has(value.id)) return null;
  if (typeof value.title !== 'string' || !value.title.trim()) return null;
  if (typeof value.category !== 'string' || !Object.hasOwn(CATEGORIES, value.category)) return null;
  if (!Array.isArray(value.steps)) return null;
  const steps = value.steps.filter((step): step is string => typeof step === 'string').map((step) => step.trim().slice(0, 300)).filter(Boolean).slice(0, 6);
  if (!steps.length) return null;
  const score = Number(value.uselessness);
  const customIndex = Number(value.customIndex);
  return {
    id: value.id.trim().slice(0, 120),
    isCustom: true,
    customIndex: Number.isInteger(customIndex) && customIndex > 0 ? customIndex : index + 1,
    title: value.title.trim().slice(0, 42),
    category: value.category as Experiment['category'],
    duration: DURATION_OPTIONS.includes(value.duration as Experiment['duration']) ? value.duration as Experiment['duration'] : '5 分钟',
    uselessness: Number.isFinite(score) ? Math.round(clamp(score, 1, 5)) : 4,
    steps,
    why: typeof value.why === 'string' && value.why.trim() ? value.why.trim().slice(0, 220) : '这是你自己发掘的独家反效率小实验——不必向任何人解释它的意义，开心就是全部理由。',
    prompt: typeof value.prompt === 'string' && value.prompt.trim() ? value.prompt.trim().slice(0, 80) : '完成这个自创小实验后，此刻你脑海里留下的第一个画面是什么？',
  };
}

export function normalizePrefs(value: unknown): Preferences {
  const source = isRecord(value) ? value : {};
  const index = Number(source.manifestoIndex);
  const posterTheme: PosterTheme = source.posterTheme === 'lamp' || source.posterTheme === 'moss' ? source.posterTheme : 'paper';
  const posterAspect: PosterAspect = source.posterAspect === 'square' ? 'square' : 'portrait';
  return {
    author: typeof source.author === 'string' ? source.author.slice(0, 20) : '无用快乐研究员',
    manifestoIndex: source.manifestoIndex === 'custom' ? 'custom' : Number.isInteger(index) && index >= 0 && index < MANIFESTOS.length ? index : 0,
    customManifesto: typeof source.customManifesto === 'string' ? source.customManifesto.slice(0, 48) : '',
    selectedNoteExpId: typeof source.selectedNoteExpId === 'string' ? source.selectedNoteExpId.slice(0, 120) : '',
    posterTheme,
    posterAspect,
  };
}

function experimentsById(customExperiments: Experiment[]): Map<string, Experiment> {
  return new Map([...CURATED_EXPERIMENTS, ...customExperiments].map((exp) => [exp.id, exp]));
}

export function normalizeSavedIds(value: unknown, validIds: Set<string>): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const saved: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string' || !validIds.has(item) || seen.has(item)) continue;
    seen.add(item);
    saved.push(item);
    if (saved.length >= 200) break;
  }
  return saved;
}

export function normalizeChecks(value: unknown, experiments: Map<string, Experiment>): Record<string, number[]> {
  if (!isRecord(value)) return {};
  const checks: Record<string, number[]> = {};
  for (const [id, raw] of Object.entries(value)) {
    const exp = experiments.get(id);
    if (!exp || !Array.isArray(raw)) continue;
    const indexes = [...new Set(raw.map((item) => Number(item)).filter((item) => Number.isInteger(item) && item >= 0 && item < exp.steps.length))].sort((a, b) => a - b);
    if (indexes.length) checks[id] = indexes;
  }
  return checks;
}

export function normalizeTodayPick(value: unknown, validIds: Set<string>): TodayPick | null {
  if (!isRecord(value)) return null;
  if (typeof value.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value.date)) return null;
  if (typeof value.experimentId !== 'string' || !validIds.has(value.experimentId)) return null;
  return { date: value.date, experimentId: value.experimentId, replay: value.replay === true };
}

export function normalizeState(value: unknown): LabState {
  if (!isRecord(value)) throw new Error('备份内容不是有效对象');
  const rawLogs = isRecord(value.logs) ? value.logs : {};
  const rawCustoms = Array.isArray(value.customExperiments) ? value.customExperiments : [];
  const customExperiments: Experiment[] = [];
  const seen = new Set<string>();
  rawCustoms.forEach((item, index) => {
    const normalized = normalizeCustom(item, index);
    if (!normalized || seen.has(normalized.id)) return;
    seen.add(normalized.id);
    customExperiments.push(normalized);
  });

  const validIds = new Set([...curatedIds, ...seen]);
  const logs: Record<string, LogEntry> = {};
  for (const [id, entry] of Object.entries(rawLogs)) {
    if (!validIds.has(id)) continue;
    const normalized = normalizeLog(entry);
    if (normalized) logs[id] = normalized;
  }

  const prefs = normalizePrefs(value.prefs);
  if (prefs.selectedNoteExpId && !logs[prefs.selectedNoteExpId]) prefs.selectedNoteExpId = '';
  return {
    logs,
    customExperiments,
    prefs,
    savedIds: normalizeSavedIds(value.savedIds, validIds),
    checks: normalizeChecks(value.checks, experimentsById(customExperiments)),
    todayPick: normalizeTodayPick(value.todayPick, validIds),
  };
}

export function createBackup(state: LabState): BackupPayload {
  return {
    app: 'anti-hustle-life-lab',
    version: 3,
    exportedAt: new Date().toISOString(),
    ...state,
  };
}

export function parseBackup(text: string): LabState {
  const value: unknown = JSON.parse(text);
  if (!isRecord(value) || value.app !== 'anti-hustle-life-lab') throw new Error('不是无用快乐实验室的备份文件');
  if (!isRecord(value.logs) && !Array.isArray(value.customExperiments)) throw new Error('备份缺少手账数据');
  return normalizeState(value);
}
