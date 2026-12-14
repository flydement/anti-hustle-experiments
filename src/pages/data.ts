import '../styles/main.css';
import { escapeHtml, localDateKey } from '../domain/format';
import { formatJournalMarkdown } from '../domain/journal';
import { applyBackup, createEmptyState, downloadBlob, downloadJson, saveState, STORAGE_KEY } from '../state/store';
import { parseBackup } from '../state/validation';
import { boot } from '../ui/boot';
import { confirmAction, openDialog, wireDialog } from '../ui/modal';
import { toast } from '../ui/shell';
import type { LabState } from '../types';

const loaded = boot();
const state = loaded.state;
const fileInput = document.getElementById('import-file') as HTMLInputElement;
const archivePanel = document.getElementById('archive-panel') as HTMLElement;
let activeWarning = loaded.warning;
let pending: LabState | null = null;

function updateSummary(): void {
  const logs = Object.keys(state.logs).length;
  const checkedExps = Object.keys(state.checks).length;
  let bytes = 0;
  try { bytes = new Blob([localStorage.getItem(STORAGE_KEY) || '']).size; } catch { /* Storage can be blocked. */ }
  const summaryParts = [`${logs} 枚印章`, `${state.customExperiments.length} 件自创`, `${state.savedIds.length} 件想做`];
  if (checkedExps) summaryParts.push(`${checkedExps} 件步骤进度`);
  document.getElementById('storage-summary')!.textContent = summaryParts.join(' · ');
  document.getElementById('storage-bytes')!.textContent = `大约 ${(bytes / 1024).toFixed(1)} KB，浏览器通常给这个站点约 5 MB`;
  document.getElementById('storage-fill')!.style.width = `${Math.min(100, (bytes / (5 * 1024 * 1024)) * 100)}%`;
  document.getElementById('storage-notice')!.innerHTML = activeWarning ? `<div class="notice notice-error">${escapeHtml(activeWarning)}</div>` : '';
}

async function handleBackupFile(file: File): Promise<void> {
  try {
    if (file.size > 5 * 1024 * 1024) throw new Error('备份文件超过 5 MB');
    pending = parseBackup(await file.text());
    const logCount = Object.keys(pending.logs).length;
    const dialog = document.createElement('dialog');
    dialog.innerHTML = `
      <div class="dialog-head"><h2>恢复这份备份？</h2><button class="icon-btn" type="button" aria-label="关闭">✕</button></div>
      <div class="dialog-body">
        <p class="muted">${logCount} 枚印章，${pending.customExperiments.length} 件自创实验，${pending.savedIds.length} 件想做。</p>
        <div class="import-options">
          <label class="import-option"><input type="radio" name="import-mode" value="merge" checked /><span><strong>合并进来</strong><small>留下现有记录。同一编号以备份为准。</small></span></label>
          <label class="import-option"><input type="radio" name="import-mode" value="replace" /><span><strong>整个换掉</strong><small>当前手账会被这份备份覆盖。</small></span></label>
        </div>
        <div class="form-actions"><button class="btn btn-ghost" type="button" data-close>取消</button><button class="btn btn-primary" type="button" data-confirm>恢复</button></div>
      </div>`;
    document.body.appendChild(dialog);
    wireDialog(dialog);
    dialog.querySelector('[aria-label="关闭"]')!.addEventListener('click', () => dialog.close());
    dialog.querySelector('[data-close]')!.addEventListener('click', () => dialog.close());
    dialog.querySelector('[data-confirm]')!.addEventListener('click', () => {
      if (!pending) return;
      const replace = (dialog.querySelector('input[name="import-mode"]:checked') as HTMLInputElement).value === 'replace';
      const previous = structuredClone(state);
      applyBackup(state, pending, replace ? 'replace' : 'merge');
      const result = saveState(state);
      dialog.close();
      if (!result.ok) {
        applyBackup(state, previous, 'replace');
        toast(result.message, 'error');
        return;
      }
      pending = null;
      activeWarning = undefined;
      updateSummary();
      toast('备份已恢复。');
    });
    dialog.addEventListener('close', () => { dialog.remove(); pending = null; }, { once: true });
    openDialog(dialog);
  } catch (error) {
    toast(error instanceof Error ? `没能导入：${error.message}` : '没能导入：文件读不了。', 'error');
  }
}

document.getElementById('export')!.addEventListener('click', () => {
  downloadJson(state);
  toast('备份已下载。');
});

document.getElementById('export-md')!.addEventListener('click', () => {
  if (!Object.keys(state.logs).length) {
    toast('还没有盖过章的手账可以导出。', 'info');
    return;
  }
  const markdown = formatJournalMarkdown(state);
  const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
  downloadBlob(blob, `anti-hustle-journal-${localDateKey()}.md`);
  toast('Markdown 手账已导出。');
});

document.getElementById('copy-md')?.addEventListener('click', async () => {
  if (!Object.keys(state.logs).length) {
    toast('还没有盖过章的手账可以复制。', 'info');
    return;
  }
  try {
    await navigator.clipboard.writeText(formatJournalMarkdown(state));
    toast('Markdown 手账已复制到剪贴板。');
  } catch {
    toast('当前浏览器不支持自动复制，请点击导出文件。', 'error');
  }
});

document.getElementById('choose-file')!.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', async () => {
  const file = fileInput.files?.[0];
  fileInput.value = '';
  if (!file) return;
  await handleBackupFile(file);
});

archivePanel.addEventListener('dragover', (event) => {
  event.preventDefault();
  archivePanel.classList.add('is-drop-active');
});
archivePanel.addEventListener('dragleave', (event) => {
  if (!archivePanel.contains(event.relatedTarget as Node | null)) {
    archivePanel.classList.remove('is-drop-active');
  }
});
archivePanel.addEventListener('drop', async (event) => {
  event.preventDefault();
  archivePanel.classList.remove('is-drop-active');
  const file = event.dataTransfer?.files?.[0];
  if (!file) return;
  await handleBackupFile(file);
});

document.getElementById('clear-data')!.addEventListener('click', async () => {
  const accepted = await confirmAction('清空这台浏览器里的手账？', '印章、自创实验、想做和今日抽签都会消失。可以先导出一份。', '清空');
  if (!accepted) return;
  const previous = structuredClone(state);
  applyBackup(state, createEmptyState(), 'replace');
  const result = saveState(state);
  if (!result.ok) {
    applyBackup(state, previous, 'replace');
    toast(result.message, 'error');
    return;
  }
  activeWarning = undefined;
  updateSummary();
  toast('本地手账已清空。');
});

updateSummary();
