import type { LabState, SaveResult } from '../types';
import { normalizePrefs, normalizeState } from './validation';

export const STORAGE_KEY = 'anti_hustle_lab_v2';

const emptyState = (): LabState => ({
  logs: {},
  customExperiments: [],
  prefs: normalizePrefs(null),
});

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
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 2, ...state }));
    return { ok: true };
  } catch {
    return { ok: false, message: '保存失败：浏览器存储不可用或空间不足。请先导出手账备份。' };
  }
}

export function downloadJson(state: LabState): void {
  const blob = new Blob([JSON.stringify({
    app: 'anti-hustle-life-lab',
    version: 2,
    exportedAt: new Date().toISOString(),
    ...state,
  }, null, 2)], { type: 'application/json' });
  downloadBlob(blob, `anti-hustle-lab-backup-${new Date().toISOString().slice(0, 10)}.json`);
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
