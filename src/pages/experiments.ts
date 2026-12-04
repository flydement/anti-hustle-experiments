import '../styles/main.css';
import { CATEGORIES } from '../data/experiments';
import { CATALOG_PAGE_SIZE, filterExperiments, readCatalogQuery, toggleSaved, writeCatalogQuery, type CatalogQuery } from '../domain/experiments';
import { paginate } from '../domain/paging';
import { saveState } from '../state/store';
import { experimentCard, pager } from '../ui/components';
import { boot } from '../ui/boot';
import { scrollContent, toast } from '../ui/shell';

const loaded = boot();
const state = loaded.state;
const query = readCatalogQuery();
const grid = document.getElementById('experiment-grid') as HTMLElement;
const search = document.getElementById('search') as HTMLInputElement;
const sort = document.getElementById('sort') as HTMLSelectElement;
const empty = document.getElementById('empty-state') as HTMLElement;
const reset = document.getElementById('reset-filters') as HTMLButtonElement;
let searchTimer = 0;
search.value = query.q;
sort.value = query.sort;

function syncControls(): void {
  document.getElementById('category-tabs')!.innerHTML = [
    { id: 'all', name: '全部主题' },
    ...Object.values(CATEGORIES),
  ].map((category) => `<button type="button" class="category-tab" data-category="${category.id}" aria-pressed="${query.category === category.id}">${category.name}</button>`).join('');
  document.getElementById('status-tabs')!.querySelectorAll('button').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.status === query.status));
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
  const page = paginate(filtered, query.page, CATALOG_PAGE_SIZE);
  query.page = page.page;
  document.getElementById('results-count')!.textContent = page.total ? `第 ${page.start}–${page.end} 项，共 ${page.total} 项` : '没有匹配的实验';
  grid.innerHTML = page.items.map((exp) => experimentCard(exp, state)).join('');
  document.getElementById('pager-slot')!.innerHTML = pager(page.page, page.pages);
  grid.hidden = page.total === 0;
  empty.hidden = page.total !== 0;
  reset.hidden = query.category === 'all' && query.status === 'all' && !query.q && query.sort === 'default' && query.view === 'grid';
  writeCatalogQuery(query);
}

document.getElementById('category-tabs')!.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-category]');
  if (!button) return;
  query.category = button.dataset.category as Required<CatalogQuery>['category'];
  query.page = 1;
  render();
});

document.getElementById('status-tabs')!.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-status]');
  if (!button) return;
  query.status = button.dataset.status as Required<CatalogQuery>['status'];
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

document.getElementById('pager-slot')!.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-pager]');
  if (!button || button.disabled) return;
  query.page += button.dataset.pager === 'next' ? 1 : -1;
  render();
  scrollContent();
});

grid.addEventListener('click', (event) => {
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
});

function clearFilters(): void {
  query.category = 'all';
  query.status = 'all';
  query.q = '';
  query.sort = 'default';
  query.view = 'grid';
  query.page = 1;
  search.value = '';
  render();
}
reset.addEventListener('click', clearFilters);
document.getElementById('empty-reset')!.addEventListener('click', clearFilters);
render();
