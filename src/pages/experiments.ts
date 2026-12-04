import '../styles/main.css';
import { CATEGORIES } from '../data/experiments';
import { filterExperiments, readCatalogQuery, writeCatalogQuery, type CatalogQuery } from '../domain/experiments';
import { loadState } from '../state/store';
import { experimentCard } from '../ui/components';
import { renderShell, toast } from '../ui/shell';

renderShell();
const loaded = loadState();
const state = loaded.state;
if (loaded.warning) toast(loaded.warning, 'error');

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
    { id: 'all', name: '全部实验' },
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
  const list = filterExperiments(state, query);
  document.getElementById('results-count')!.textContent = `共 ${list.length} 项实验`;
  grid.innerHTML = list.map((exp) => experimentCard(exp, state)).join('');
  grid.hidden = list.length === 0;
  empty.hidden = list.length !== 0;
  reset.hidden = query.category === 'all' && query.status === 'all' && !query.q && query.sort === 'default' && query.view === 'grid';
  writeCatalogQuery(query);
}

document.getElementById('category-tabs')!.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-category]');
  if (!button) return;
  query.category = button.dataset.category as Required<CatalogQuery>['category'];
  render();
});

document.getElementById('status-tabs')!.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-status]');
  if (!button) return;
  query.status = button.dataset.status as Required<CatalogQuery>['status'];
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
    render();
  }, 160);
});

sort.addEventListener('change', () => {
  query.sort = sort.value as Required<CatalogQuery>['sort'];
  render();
});

function clearFilters(): void {
  query.category = 'all';
  query.status = 'all';
  query.q = '';
  query.sort = 'default';
  query.view = 'grid';
  search.value = '';
  render();
}
reset.addEventListener('click', clearFilters);
document.getElementById('empty-reset')!.addEventListener('click', clearFilters);
render();
