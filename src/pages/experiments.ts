import '../styles/main.css';
import { CATEGORIES, CURATED_EXPERIMENTS, DURATION_OPTIONS } from '../data/experiments';
import { CATALOG_PAGE_SIZE, filterExperiments, readCatalogQuery, toggleSaved, writeCatalogQuery, type CatalogQuery } from '../domain/experiments';
import { paginate } from '../domain/paging';
import { saveState } from '../state/store';
import { experimentCard, pager } from '../ui/components';
import { boot } from '../ui/boot';
import { bindBrowseKeys } from '../ui/keys';
import { scrollContent, toast } from '../ui/shell';

const loaded = boot();
const state = loaded.state;
const query = readCatalogQuery();
const grid = document.getElementById('experiment-grid') as HTMLElement;
const categoryTabs = document.getElementById('category-tabs') as HTMLElement;
const statusTabs = document.getElementById('status-tabs') as HTMLElement;
const durationTabs = document.getElementById('duration-tabs') as HTMLElement;
const search = document.getElementById('search') as HTMLInputElement;
const sort = document.getElementById('sort') as HTMLSelectElement;
const empty = document.getElementById('empty-state') as HTMLElement;
const reset = document.getElementById('reset-filters') as HTMLButtonElement;
const luckyPick = document.getElementById('lucky-pick') as HTMLButtonElement;
const base = import.meta.env.BASE_URL;
let searchTimer = 0;
let pageCount = 1;
let lastFiltered = filterExperiments(state, query);
search.value = query.q;
sort.value = query.sort;
document.getElementById('library-intro')!.textContent = `馆藏现有 ${CURATED_EXPERIMENTS.length} 件策展实验，外加你写的。一次看九件。`;

categoryTabs.innerHTML = [
  { id: 'all', name: '全部主题' },
  ...Object.values(CATEGORIES),
].map((category) => `<button type="button" class="category-tab" data-category="${category.id}" aria-pressed="${query.category === category.id}">${category.name}</button>`).join('');

durationTabs.innerHTML = [
  { id: 'all', label: '不限时长' },
  ...DURATION_OPTIONS.map((item) => ({ id: item, label: item })),
].map((item) => `<button type="button" data-duration="${item.id}" aria-pressed="${query.duration === item.id}">${item.label}</button>`).join('');

function syncControls(): void {
  categoryTabs.querySelectorAll<HTMLButtonElement>('[data-category]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.category === query.category));
  });
  statusTabs.querySelectorAll<HTMLButtonElement>('[data-status]').forEach((button) => {
    const status = button.dataset.status;
    button.setAttribute('aria-pressed', String(status === query.status));
    if (status === 'saved') button.textContent = state.savedIds.length ? `想做 (${state.savedIds.length})` : '想做';
    if (status === 'custom') button.textContent = state.customExperiments.length ? `自创 (${state.customExperiments.length})` : '自创';
  });
  durationTabs.querySelectorAll<HTMLButtonElement>('[data-duration]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.duration === query.duration));
  });
  document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.view === query.view));
  });
  grid.classList.toggle('is-list', query.view === 'list');
  sort.value = query.sort;
}

function render(): void {
  syncControls();
  const filtered = filterExperiments(state, query);
  lastFiltered = filtered;
  const page = paginate(filtered, query.page, CATALOG_PAGE_SIZE);
  query.page = page.page;
  pageCount = page.pages;
  const unfiltered = query.category === 'all' && query.status === 'all' && query.duration === 'all' && !query.q && query.sort === 'default';
  const customs = state.customExperiments;
  const shelf = document.getElementById('custom-shelf')!;
  const invite = document.getElementById('custom-invite')!;
  if (unfiltered && page.page === 1 && customs.length) {
    shelf.hidden = false;
    invite.hidden = true;
    document.getElementById('custom-shelf-list')!.innerHTML = customs.slice(0, 3).map((exp) => experimentCard(exp, state)).join('');
    document.getElementById('custom-shelf-more')!.hidden = customs.length <= 3;
  } else if (unfiltered && page.page === 1) {
    shelf.hidden = true;
    invite.hidden = false;
  } else {
    shelf.hidden = true;
    invite.hidden = true;
  }
  document.getElementById('results-count')!.textContent = page.total ? `第 ${page.start}–${page.end} 项，共 ${page.total} 项` : '没有匹配的实验';
  luckyPick.hidden = page.total === 0;
  grid.innerHTML = page.items.map((exp) => experimentCard(exp, state)).join('');
  document.getElementById('pager-slot')!.innerHTML = pager(page.page, page.pages);
  grid.hidden = page.total === 0;
  empty.hidden = page.total !== 0;
  const bareCustom = query.status === 'custom' && query.category === 'all' && query.duration === 'all' && !query.q;
  document.getElementById('empty-title')!.textContent = bareCustom ? '馆藏里还没有你写的实验' : '这里没有对应的实验';
  document.getElementById('empty-copy')!.textContent = bareCustom ? '写一件只属于你的小事，它会留在馆藏里，也能被抽进今天。' : '换个词，或者写一件新的。';
  (document.getElementById('empty-reset') as HTMLButtonElement).hidden = bareCustom;
  (document.getElementById('empty-write') as HTMLAnchorElement).hidden = !bareCustom;
  reset.hidden = unfiltered && query.view === 'grid';
  writeCatalogQuery(query);
}

categoryTabs.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-category]');
  if (!button) return;
  query.category = button.dataset.category as Required<CatalogQuery>['category'];
  query.page = 1;
  render();
});

statusTabs.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-status]');
  if (!button) return;
  query.status = button.dataset.status as Required<CatalogQuery>['status'];
  query.page = 1;
  render();
});

durationTabs.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-duration]');
  if (!button) return;
  query.duration = button.dataset.duration as Required<CatalogQuery>['duration'];
  query.page = 1;
  render();
});

document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((button) => {
  button.addEventListener('click', () => {
    query.view = button.dataset.view === 'list' ? 'list' : 'grid';
    render();
  });
});

search.addEventListener('input', () => {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(() => {
    query.q = search.value.trim();
    query.page = 1;
    render();
  }, 160);
});

sort.addEventListener('change', () => {
  query.sort = sort.value as Required<CatalogQuery>['sort'];
  query.page = 1;
  render();
});

function turnPage(delta: number): void {
  const next = query.page + delta;
  if (next < 1 || next > pageCount) return;
  query.page = next;
  render();
  scrollContent();
}

document.getElementById('pager-slot')!.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-pager]');
  if (!button || button.disabled) return;
  turnPage(button.dataset.pager === 'next' ? 1 : -1);
});

bindBrowseKeys(search, turnPage);

document.getElementById('main')!.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-save]');
  if (!button?.dataset.save) return;
  const id = button.dataset.save;
  const saved = toggleSaved(state, id);
  const result = saveState(state);
  if (!result.ok) {
    toggleSaved(state, id);
    toast(result.message, 'error');
    return;
  }
  toast(saved ? '已放进想做。' : '已从想做拿开。', 'info');
  render();
  if (query.status !== 'saved') {
    document.querySelector<HTMLButtonElement>(`[data-save="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
  }
});

function clearFilters(): void {
  query.category = 'all';
  query.status = 'all';
  query.duration = 'all';
  query.q = '';
  query.sort = 'default';
  query.view = 'grid';
  query.page = 1;
  search.value = '';
  render();
}

luckyPick.addEventListener('click', () => {
  if (!lastFiltered.length) return;
  const pending = lastFiltered.filter((exp) => !state.logs[exp.id]);
  const pool = pending.length ? pending : lastFiltered;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  location.href = `${base}experiment.html?id=${encodeURIComponent(picked.id)}`;
});

reset.addEventListener('click', clearFilters);
document.getElementById('empty-reset')!.addEventListener('click', clearFilters);
render();
