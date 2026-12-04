import '../styles/main.css';
import { escapeHtml } from '../domain/format';
import { downloadJson, loadState, saveState, STORAGE_KEY } from '../state/store';
import { parseBackup } from '../state/validation';
import { openDialog, wireDialog } from '../ui/modal';
import { renderShell, toast } from '../ui/shell';
import type { LabState } from '../types';

renderShell();
const loaded = loadState();
const state = loaded.state;
const fileInput = document.getElementById('import-file') as HTMLInputElement;
let pending: LabState | null = null;

function updateSummary(): void {
  const logs = Object.keys(state.logs).length;
  let bytes = 0;
  try { bytes = new Blob([localStorage.getItem(STORAGE_KEY) || '']).size; } catch { /* Storage can be blocked by the browser. */ }
  document.getElementById('storage-summary')!.textContent = `${logs} 条打卡印章 · ${state.customExperiments.length} 项自创实验`;
  document.getElementById('storage-bytes')!.textContent = `约 ${(bytes / 1024).toFixed(1)} KB / 浏览器通常提供约 5 MB localStorage 空间`;
  document.getElementById('storage-fill')!.style.width = `${Math.min(100, (bytes / (5 * 1024 * 1024)) * 100)}%`;
  document.getElementById('storage-notice')!.innerHTML = loaded.warning ? `<div class="notice notice-error">${escapeHtml(loaded.warning)}</div>` : '';
}

document.getElementById('export')!.addEventListener('click', () => {
  downloadJson(state);
  toast('手账备份已导出，请妥善保存。');
});
document.getElementById('choose-file')!.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', async () => {
  const file = fileInput.files?.[0];
  fileInput.value = '';
  if (!file) return;
  try {
    if (file.size > 5 * 1024 * 1024) throw new Error('备份文件超过 5 MB');
    pending = parseBackup(await file.text());
    const logCount = Object.keys(pending.logs).length;
    const dialog = document.createElement('dialog');
    dialog.innerHTML = `
      <div class="dialog-head"><h2>恢复这份手账备份？</h2><button class="icon-btn" type="button" aria-label="关闭">✕</button></div>
      <div class="dialog-body">
        <p class="muted">检测到 ${logCount} 条打卡印章与 ${pending.customExperiments.length} 项自创实验。请选择恢复方式。</p>
        <div class="import-options">
          <label class="import-option"><input type="radio" name="import-mode" value="merge" checked /><span><strong>合并到当前手账</strong><small>保留现有记录，同编号记录以备份为准。</small></span></label>
          <label class="import-option"><input type="radio" name="import-mode" value="replace" /><span><strong>替换当前手账</strong><small>覆盖当前全部记录，请谨慎选择。</small></span></label>
        </div>
        <div class="form-actions"><button class="btn btn-ghost" type="button" data-close>取消</button><button class="btn btn-primary" type="button" data-confirm>确认恢复</button></div>
      </div>`;
    document.body.appendChild(dialog);
    wireDialog(dialog);
    dialog.querySelector('[aria-label="关闭"]')!.addEventListener('click', () => dialog.close());
    dialog.querySelector('[data-close]')!.addEventListener('click', () => dialog.close());
    dialog.querySelector('[data-confirm]')!.addEventListener('click', () => {
      if (!pending) return;
      const replace = (dialog.querySelector('input[name="import-mode"]:checked') as HTMLInputElement).value === 'replace';
      const previous: LabState = structuredClone(state);
      if (replace) {
        state.logs = pending.logs;
        state.customExperiments = pending.customExperiments;
        state.prefs = pending.prefs;
      } else {
        state.logs = { ...state.logs, ...pending.logs };
        const map = new Map(state.customExperiments.map((item) => [item.id, item]));
        pending.customExperiments.forEach((item) => map.set(item.id, item));
        state.customExperiments = [...map.values()];
        state.prefs = { ...state.prefs, ...pending.prefs };
      }
      const result = saveState(state);
      dialog.close();
      if (!result.ok) { Object.assign(state, previous); toast(result.message, 'error'); return; }
      pending = null;
      updateSummary();
      toast('手账备份已恢复。');
    });
    dialog.addEventListener('close', () => { dialog.remove(); pending = null; });
    openDialog(dialog);
  } catch (error) {
    toast(error instanceof Error ? `导入失败：${error.message}` : '导入失败：备份文件无效。', 'error');
  }
});

updateSummary();
