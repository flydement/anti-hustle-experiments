import { CATEGORIES, DURATION_OPTIONS, MANIFESTOS, MOOD_STAMPS } from './experiments.js';

const MOOD_IDS = new Set(MOOD_STAMPS.map((mood) => mood.id));
const isRecord = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

export function normalizeLog(entry, now = new Date().toISOString()) {
  if (!isRecord(entry) || typeof entry.mood !== 'string') return null;

  const numericHappiness = Number(entry.happiness);
  const completedAt = typeof entry.completedAt === 'string' && !Number.isNaN(Date.parse(entry.completedAt))
    ? entry.completedAt
    : now;
  const updatedAt = typeof entry.updatedAt === 'string' && !Number.isNaN(Date.parse(entry.updatedAt))
    ? entry.updatedAt
    : completedAt;

  return {
    completedAt,
    updatedAt,
    mood: MOOD_IDS.has(entry.mood) ? entry.mood : MOOD_STAMPS[0].id,
    happiness: Number.isFinite(numericHappiness)
      ? Math.max(1, Math.min(10, Math.round(numericHappiness)))
      : 8,
    note: typeof entry.note === 'string' ? entry.note.trim().slice(0, 500) : '',
  };
}

export function normalizeCustomExperiment(item, index = 0) {
  if (!isRecord(item) || typeof item.id !== 'string' || !item.id.trim()) return null;
  if (typeof item.title !== 'string' || !item.title.trim()) return null;
  if (!Object.hasOwn(CATEGORIES, item.category)) return null;
  if (!Array.isArray(item.steps)) return null;

  const steps = item.steps
    .filter((step) => typeof step === 'string')
    .map((step) => step.trim().slice(0, 300))
    .filter(Boolean)
    .slice(0, 6);
  if (steps.length === 0) return null;

  const numericUselessness = Number(item.uselessness);
  return {
    id: item.id.trim().slice(0, 120),
    isCustom: true,
    customIndex: Number.isInteger(Number(item.customIndex)) && Number(item.customIndex) > 0
      ? Number(item.customIndex)
      : index + 1,
    title: item.title.trim().slice(0, 42),
    category: item.category,
    duration: DURATION_OPTIONS.includes(item.duration) ? item.duration : '5 分钟',
    uselessness: Number.isFinite(numericUselessness)
      ? Math.max(1, Math.min(5, Math.round(numericUselessness)))
      : 4,
    steps,
    why: typeof item.why === 'string' && item.why.trim()
      ? item.why.trim().slice(0, 220)
      : '这是你自己发掘的独家反效率小实验——不必向任何人解释它的意义，开心就是全部理由。',
    prompt: typeof item.prompt === 'string' && item.prompt.trim()
      ? item.prompt.trim().slice(0, 80)
      : '完成这个自创小实验后，此刻你脑海里留下的第一个画面是什么？',
  };
}

export function normalizePrefs(prefs) {
  const source = isRecord(prefs) ? prefs : {};
  const manifestoIndex = source.manifestoIndex === 'custom'
    ? 'custom'
    : Number.isInteger(Number(source.manifestoIndex)) && Number(source.manifestoIndex) >= 0 && Number(source.manifestoIndex) < MANIFESTOS.length
    ? Number(source.manifestoIndex)
    : 0;

  return {
    author: typeof source.author === 'string' ? source.author.slice(0, 20) : '无用快乐研究员',
    manifestoIndex,
    customManifesto: typeof source.customManifesto === 'string' ? source.customManifesto.slice(0, 48) : '',
    selectedNoteExpId: typeof source.selectedNoteExpId === 'string' ? source.selectedNoteExpId.slice(0, 120) : '',
  };
}

export function normalizeBackup(payload) {
  if (!isRecord(payload) || (!isRecord(payload.logs) && !Array.isArray(payload.customExperiments))) {
    throw new Error('Invalid backup structure');
  }

  const logs = {};
  if (isRecord(payload.logs)) {
    for (const [id, entry] of Object.entries(payload.logs)) {
      if (!id.trim()) continue;
      const log = normalizeLog(entry);
      if (log) logs[id] = log;
    }
  }

  const seenIds = new Set();
  const customExperiments = [];
  if (Array.isArray(payload.customExperiments)) {
    payload.customExperiments.forEach((item, index) => {
      const normalized = normalizeCustomExperiment(item, index);
      if (!normalized || seenIds.has(normalized.id)) return;
      seenIds.add(normalized.id);
      customExperiments.push(normalized);
    });
  }

  return {
    logs,
    customExperiments,
    prefs: normalizePrefs(payload.prefs),
  };
}
