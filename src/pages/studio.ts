import '../styles/main.css';
import { CATEGORIES } from '../data/experiments';
import { duplicateCustomExperiment, removeCustomExperiment, STUDIO_PAGE_SIZE } from '../domain/experiments';
import { escapeHtml, specimenCode } from '../domain/format';
import { paginate } from '../domain/paging';
import { saveState } from '../state/store';
import { pager } from '../ui/components';
import { boot } from '../ui/boot';
import { bindBrowseKeys } from '../ui/keys';
import { confirmAction } from '../ui/modal';
import { scrollContent, toast } from '../ui/shell';

const loaded = boot();
const state = loaded.state;
const base = import.meta.env.BASE_URL;
const params = new URLSearchParams(location.search);
const toolbar = document.getElementById('studio-toolbar') as HTMLElement;
const search = document.getElementById('studio-search') as HTMLInputElement;
const statusGroup = document.getElementById('studio-status') as HTMLElement;
let pageNumber = Number(params.get('page'));
if (!Number.isInteger(pageNumber) || pageNumber < 1) pageNumber = 1;
let statusFilter: 'all' | 'todo' | 'done' = 'all';
let keyword = '';
let searchTimer = 0;
let pageCount = 1;

function writePage(): void {
  const next = new URLSearchParams();
  if (pageNumber > 1) next.set('page', String(pageNumber));
  const suffix = next.toString();
  history.replaceState(null, '', `${base}studio.html${suffix ? `?${suffix}` : ''}`);
}

function filteredCustom() {
  const needle = keyword.trim().toLocaleLowerCase();
  return state.customExperiments.filter((exp) => {
    const done = Boolean(state.logs[exp.id]);
    if (statusFilter === 'done' && !done) return false;
    if (statusFilter === 'todo' && done) return false;
    if (!needle) return true;
    return [exp.title, exp.duration, CATEGORIES[exp.category].name, specimenCode(exp), exp.steps.join(' ')]
      .join(' ')
      .toLocaleLowerCase()
      .includes(needle);
  });
}

function render(): void {
  const totalCustom = state.customExperiments.length;
  const doneCustom = state.customExperiments.filter((exp) => state.logs[exp.id]).length;
  const intro = document.getElementById('studio-intro');
  if (intro) {
    intro.textContent = totalCustom
      ? `共 ${totalCustom} 件自创实验，已盖章 ${doneCustom} 件。一页八件，写和改在另一页完成。`
      : '只放你自己写的实验。一页八件，写和改在另一页完成。';
  }
  toolbar.hidden = totalCustom === 0;
  statusGroup.querySelectorAll<HTMLButtonElement>('[data-studio-status]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.studioStatus === statusFilter));
  });

  const matching = filteredCustom();
  const page = paginate(matching, pageNumber, STUDIO_PAGE_SIZE);
  pageNumber = page.page;
  pageCount = page.pages;
  const list = document.getElementById('studio-list')!;
  const empty = document.getElementById('empty-state')!;
  list.innerHTML = page.items.map((exp) => {
    const done = Boolean(state.logs[exp.id]);
    return `<article class="studio-row">
      <span class="tag">${specimenCode(exp)}</span>
      <div><h3>${escapeHtml(exp.title)}</h3><p>${CATEGORIES[exp.category].name} · ${escapeHtml(exp.duration)} · ${done ? '已盖章' : '还没做'}</p></div>
      <div class="row-actions">
        <a class="btn btn-secondary btn-sm" href="${base}experiment.html?id=${encodeURIComponent(exp.id)}">打开</a>
        <a class="btn btn-secondary btn-sm" href="${base}new.html?id=${encodeURIComponent(exp.id)}">修改</a>
        <button class="text-link" type="button" data-duplicate="${escapeHtml(exp.id)}">复制</button>
        <button class="text-link" type="button" data-delete="${escapeHtml(exp.id)}">删除</button>
      </div>
    </article>`;
  }).join('');
  document.getElementById('pager-slot')!.innerHTML = pager(page.page, page.pages);
  list.hidden = page.total === 0;
  empty.hidden = page.total !== 0;
  const isFilteredEmpty = totalCustom > 0 && page.total === 0;
  document.getElementById('studio-empty-title')!.textContent = isFilteredEmpty ? '没有匹配的自创实验' : '工坊还是空的';
  document.getElementById('studio-empty-copy')!.textContent = isFilteredEmpty ? '换个关键词或状态试试。' : '一件很小、很没用、但你觉得可爱的事，就值得写下来。';
  (document.getElementById('studio-empty-cta') as HTMLAnchorElement).hidden = isFilteredEmpty;
  writePage();
}

search.addEventListener('input', () => {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(() => {
    keyword = search.value;
    pageNumber = 1;
    render();
  }, 150);
});

statusGroup.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-studio-status]');
  if (!button?.dataset.studioStatus) return;
  statusFilter = button.dataset.studioStatus as 'all' | 'todo' | 'done';
  pageNumber = 1;
  render();
});

document.getElementById('studio-list')!.addEventListener('click', async (event) => {
  const dupBtn = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-duplicate]');
  if (dupBtn?.dataset.duplicate) {
    const snapshot = structuredClone(state);
    const copy = duplicateCustomExperiment(state, dupBtn.dataset.duplicate);
    if (!copy) return;
    const result = saveState(state);
    if (!result.ok) {
      Object.assign(state, snapshot);
      toast(result.message, 'error');
      return;
    }
    toast(`已复制「${copy.title}」。`);
    render();
    return;
  }

  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-delete]');
  if (!button?.dataset.delete) return;
  const id = button.dataset.delete;
  const exp = state.customExperiments.find((item) => item.id === id);
  if (!exp) return;
  const accepted = await confirmAction(`删除「${exp.title}」？`, '实验和手账会一起消失。', '删除');
  if (!accepted) return;
  const snapshot = structuredClone(state);
  removeCustomExperiment(state, id);
  const result = saveState(state);
  if (!result.ok) {
    Object.assign(state, snapshot);
    toast(result.message, 'error');
    return;
  }
  toast('已从工坊删除。');
  render();
});

function turnPage(delta: number): void {
  const next = pageNumber + delta;
  if (next < 1 || next > pageCount) return;
  pageNumber = next;
  render();
  scrollContent();
}

document.getElementById('pager-slot')!.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-pager]');
  if (!button || button.disabled) return;
  turnPage(button.dataset.pager === 'next' ? 1 : -1);
});

bindBrowseKeys(search, turnPage);

render();
