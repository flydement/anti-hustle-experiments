import '../styles/main.css';
import { CATEGORIES, CURATED_EXPERIMENTS, MONTHS } from '../data/experiments';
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
document.getElementById('library-intro')!.textContent = `馆藏现有 ${CURATED_EXPERIMENTS.length} 件策展实验，覆盖十二个月、五种类型。你写的也会出现在这里，一次看九件。`;

function syncControls(): void {
  document.getElementById('month-tabs')!.innerHTML = [
    { id: 'all', name: '全部月份' },
    ...MONTHS.map((item) => ({ id: String(item.id), name: item.name })),
  ].map((item) => `<button type="button" class="category-tab" data-month="${item.id}" aria-pressed="${String(query.month) === item.id}">${item.name}</button>`).join('');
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
  const unfiltered = query.category === 'all' && query.status === 'all' && query.month === 'all' && !query.q && query.sort === 'default';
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
  grid.innerHTML = page.items.map((exp) => experimentCard(exp, state)).join('');
  document.getElementById('pager-slot')!.innerHTML = pager(page.page, page.pages);
  grid.hidden = page.total === 0;
  empty.hidden = page.total !== 0;
  const bareCustom = query.status === 'custom' && query.category === 'all' && !query.q;
  document.getElementById('empty-title')!.textContent = bareCustom ? '馆藏里还没有你写的实验' : '这里没有对应的实验';
  document.getElementById('empty-copy')!.textContent = bareCustom ? '写一件只属于你的小事，它会留在馆藏里，也能被抽进今天。' : '换个词，或者写一件新的。';
  (document.getElementById('empty-reset') as HTMLButtonElement).hidden = bareCustom;
  (document.getElementById('empty-write') as HTMLAnchorElement).hidden = !bareCustom;
  reset.hidden = unfiltered && query.view === 'grid';
  writeCatalogQuery(query);
}

document.getElementById('month-tabs')!.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-month]');
  if (!button?.dataset.month) return;
  query.month = button.dataset.month === 'all' ? 'all' : Number(button.dataset.month);
  query.page = 1;
  render();
});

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
});

function clearFilters(): void {
  query.category = 'all';
  query.status = 'all';
  query.month = 'all';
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
