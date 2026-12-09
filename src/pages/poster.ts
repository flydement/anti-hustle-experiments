import '../styles/main.css';
import { MANIFESTOS } from '../data/experiments';
import { escapeHtml, formatDate, localDateKey, specimenCode } from '../domain/format';
import { computeStats } from '../domain/stats';
import { renderPoster, type PosterTheme } from '../features/poster';
import { downloadBlob, saveState } from '../state/store';
import { boot } from '../ui/boot';
import { toast } from '../ui/shell';

const loaded = boot();
const state = loaded.state;
const stats = computeStats(state);
const canvas = document.getElementById('poster-canvas') as HTMLCanvasElement;
const author = document.getElementById('author') as HTMLInputElement;
const featured = document.getElementById('featured-note') as HTMLSelectElement;
const posterTheme = document.getElementById('poster-theme') as HTMLSelectElement;
const manifesto = document.getElementById('manifesto') as HTMLSelectElement;
const customWrap = document.getElementById('custom-manifesto-field') as HTMLElement;
const custom = document.getElementById('custom-manifesto') as HTMLInputElement;
const copyButton = document.getElementById('copy-image') as HTMLButtonElement | null;
let renderTimer = 0;
let pendingPersist = false;

author.value = state.prefs.author;
custom.value = state.prefs.customManifesto;
manifesto.innerHTML = MANIFESTOS.map((text, index) => `<option value="${index}">${escapeHtml(text)}</option>`).join('') + '<option value="custom">✎ 自定义一句我的反效率宣言…</option>';
manifesto.value = String(state.prefs.manifestoIndex);
customWrap.hidden = state.prefs.manifestoIndex !== 'custom';
featured.innerHTML = '<option value="">自动选取最新手账</option>' + stats.donePairs.map(({ exp, log }) => `<option value="${escapeHtml(exp.id)}">${specimenCode(exp)} · ${escapeHtml(exp.title.slice(0, 14))} · ${formatDate(log.completedAt)}</option>`).join('');
featured.value = state.prefs.selectedNoteExpId;

function render(): void {
  try {
    renderPoster(canvas, state, {
      author: author.value,
      featuredNoteId: featured.value,
      manifestoIndex: manifesto.value === 'custom' ? 'custom' : Number(manifesto.value),
      customManifesto: custom.value,
      theme: (posterTheme?.value as PosterTheme) || 'paper',
    });
  } catch (error) {
    console.error(error);
    toast('海报预览失败，请刷新页面或更换浏览器重试。', 'error');
  }
}

function persist(): void {
  pendingPersist = false;
  state.prefs.author = author.value;
  state.prefs.selectedNoteExpId = featured.value;
  state.prefs.manifestoIndex = manifesto.value === 'custom' ? 'custom' : Number(manifesto.value);
  state.prefs.customManifesto = custom.value;
  const result = saveState(state);
  if (!result.ok) toast(result.message, 'error');
}

function schedule(shouldPersist = false): void {
  if (shouldPersist) pendingPersist = true;
  window.clearTimeout(renderTimer);
  renderTimer = window.setTimeout(() => {
    if (pendingPersist) persist();
    render();
  }, 160);
}

[author, custom].forEach((input) => {
  input.addEventListener('input', () => schedule(true));
  input.addEventListener('change', () => { if (pendingPersist) persist(); });
});
featured.addEventListener('change', () => { persist(); schedule(); });
posterTheme?.addEventListener('change', () => schedule());
manifesto.addEventListener('change', () => {
  customWrap.hidden = manifesto.value !== 'custom';
  persist();
  schedule();
});
window.addEventListener('beforeunload', () => {
  if (pendingPersist) persist();
});

document.getElementById('refresh')!.addEventListener('click', () => {
  if (pendingPersist) persist();
  render();
  toast('海报预览已刷新。', 'info');
});

document.getElementById('download')!.addEventListener('click', () => {
  if (pendingPersist) persist();
  render();
  canvas.toBlob((blob) => {
    if (!blob) { toast('海报导出失败，请重试。', 'error'); return; }
    downloadBlob(blob, `anti-hustle-report-${localDateKey()}.png`);
    toast('高清海报已导出。');
  }, 'image/png');
});

if (copyButton && typeof navigator.clipboard?.write === 'function' && typeof ClipboardItem !== 'undefined') {
  copyButton.hidden = false;
  copyButton.addEventListener('click', () => {
    if (pendingPersist) persist();
    render();
    canvas.toBlob(async (blob) => {
      if (!blob) { toast('海报生成失败，请重试。', 'error'); return; }
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        toast('海报已复制到剪贴板。');
      } catch {
        toast('浏览器阻止了写入剪贴板，请直接下载 PNG。', 'error');
      }
    }, 'image/png');
  });
}

render();
if (document.fonts?.ready) document.fonts.ready.then(render);
