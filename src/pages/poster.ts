import '../styles/main.css';
import { MANIFESTOS } from '../data/experiments';
import { escapeHtml, formatDate, specimenCode } from '../domain/format';
import { computeStats } from '../domain/stats';
import { renderPoster } from '../features/poster';
import { downloadBlob, loadState, saveState } from '../state/store';
import { renderShell, toast } from '../ui/shell';

renderShell();
const loaded = loadState();
const state = loaded.state;
if (loaded.warning) toast(loaded.warning, 'error');
const stats = computeStats(state);
const canvas = document.getElementById('poster-canvas') as HTMLCanvasElement;
const author = document.getElementById('author') as HTMLInputElement;
const featured = document.getElementById('featured-note') as HTMLSelectElement;
const manifesto = document.getElementById('manifesto') as HTMLSelectElement;
const customWrap = document.getElementById('custom-manifesto-field') as HTMLElement;
const custom = document.getElementById('custom-manifesto') as HTMLInputElement;
let renderTimer = 0;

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
    });
  } catch (error) {
    console.error(error);
    toast('海报预览失败，请刷新页面或更换浏览器重试。', 'error');
  }
}

function schedule(): void {
  window.clearTimeout(renderTimer);
  renderTimer = window.setTimeout(render, 140);
}

function persist(): void {
  state.prefs.author = author.value;
  state.prefs.selectedNoteExpId = featured.value;
  state.prefs.manifestoIndex = manifesto.value === 'custom' ? 'custom' : Number(manifesto.value);
  state.prefs.customManifesto = custom.value;
  const result = saveState(state);
  if (!result.ok) toast(result.message, 'error');
}

[author, custom].forEach((input) => input.addEventListener('input', () => { persist(); schedule(); }));
featured.addEventListener('change', () => { persist(); schedule(); });
manifesto.addEventListener('change', () => {
  customWrap.hidden = manifesto.value !== 'custom';
  persist(); schedule();
});
document.getElementById('refresh')!.addEventListener('click', () => { render(); toast('海报预览已刷新。', 'info'); });
document.getElementById('download')!.addEventListener('click', () => {
  render();
  canvas.toBlob((blob) => {
    if (!blob) { toast('海报导出失败，请重试。', 'error'); return; }
    downloadBlob(blob, `anti-hustle-report-${new Date().toISOString().slice(0, 10)}.png`);
    toast('高清海报已导出。');
  }, 'image/png');
});

render();
if (document.fonts?.ready) document.fonts.ready.then(render);
