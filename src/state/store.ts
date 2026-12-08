import { localDateKey } from '../domain/format';
import type { LabState, SaveResult } from '../types';
import { createBackup, normalizePrefs, normalizeState } from './validation';

export const STORAGE_KEY = 'anti_hustle_lab_v2';

export function createEmptyState(): LabState {
  return {
    logs: {},
    customExperiments: [],
    prefs: normalizePrefs(null),
    savedIds: [],
    checks: {},
    todayPick: null,
  };
}

const emptyState = createEmptyState;

export function loadState(): { state: LabState; warning?: string } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('anti_hustle_lab_v1');
    if (!raw) return { state: emptyState() };
    try {
      return { state: normalizeState(JSON.parse(raw)) };
    } catch {
      return { state: emptyState(), warning: '本地手账无法读取，已载入空白手账。原始数据仍保留在浏览器中，可尝试导出备份或清除后重试。' };
    }
  } catch {
    return { state: emptyState(), warning: '浏览器阻止了本地存储，当前操作仅在本次访问中有效。' };
  }
}

export function saveState(state: LabState): SaveResult {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 3, ...state }));
    return { ok: true };
  } catch {
    return { ok: false, message: '保存失败：浏览器存储不可用或空间不足。请先导出手账备份。' };
  }
}

export function applyBackup(current: LabState, incoming: LabState, mode: 'merge' | 'replace'): void {
  if (mode === 'replace') {
    current.logs = incoming.logs;
    current.customExperiments = incoming.customExperiments;
    current.prefs = incoming.prefs;
    current.savedIds = incoming.savedIds;
    current.checks = incoming.checks;
    current.todayPick = incoming.todayPick;
    return;
  }
  current.logs = { ...current.logs, ...incoming.logs };
  const experiments = new Map(current.customExperiments.map((item) => [item.id, item]));
  incoming.customExperiments.forEach((item) => experiments.set(item.id, item));
  current.customExperiments = [...experiments.values()];
  current.prefs = { ...current.prefs, ...incoming.prefs };
  current.savedIds = [...new Set([...current.savedIds, ...incoming.savedIds])];
  current.checks = { ...current.checks, ...incoming.checks };
  current.todayPick ||= incoming.todayPick;
}

export function downloadJson(state: LabState): void {
  const blob = new Blob([JSON.stringify(createBackup(state), null, 2)], { type: 'application/json' });
  downloadBlob(blob, `anti-hustle-lab-backup-${localDateKey()}.json`);
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
