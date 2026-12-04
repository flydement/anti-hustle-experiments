import '../styles/main.css';
import { CATEGORIES, CURATED_EXPERIMENTS, MONTHS } from '../data/experiments';
import { allExperiments } from '../domain/experiments';
import { groupByCategory, groupByMonth } from '../domain/stamps';
import { escapeHtml } from '../domain/format';
import { stampWall } from '../ui/components';
import { boot } from '../ui/boot';
import type { CategoryId } from '../types';

const loaded = boot();
const state = loaded.state;
const base = import.meta.env.BASE_URL;
const params = new URLSearchParams(location.search);
const monthParam = Number(params.get('month'));
const categoryParam = params.get('category');
const view: 'month' | 'type' = params.get('view') === 'type' ? 'type' : 'month';
let month = monthParam >= 1 && monthParam <= 12 ? monthParam : new Date().getMonth() + 1;
let category: CategoryId = categoryParam && Object.hasOwn(CATEGORIES, categoryParam) ? categoryParam as CategoryId : 'sensory';

const curatedDone = CURATED_EXPERIMENTS.filter((exp) => state.logs[exp.id]).length;
document.getElementById('stamp-copy')!.textContent = `馆藏共 ${CURATED_EXPERIMENTS.length} 件，已盖下 ${curatedDone} 枚。自创实验会跟在对应的类型里。`;

function writeUrl(): void {
  const next = new URLSearchParams();
  next.set('view', view);
  if (view === 'month') next.set('month', String(month));
  else next.set('category', category);
  history.replaceState(null, '', `${base}stamps.html?${next.toString()}`);
}

function section(title: string, hint: string, experiments: Parameters<typeof stampWall>[0]): string {
  if (!experiments.length) return '';
  const done = experiments.filter((exp) => state.logs[exp.id]).length;
  const detail = hint ? `${hint} · ` : '';
  return `<section class="stamp-group"><div class="stamp-group-head"><h2>${escapeHtml(title)}</h2><p>${escapeHtml(detail)}${done} / ${experiments.length} 已盖章</p></div><div class="stamp-wall">${stampWall(experiments, state)}</div></section>`;
}

function render(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-stamp-view]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.stampView === view));
  });
  const chips = document.getElementById('stamp-chips')!;
  const groups = document.getElementById('stamp-groups')!;
  const everyone = allExperiments(state);

  if (view === 'month') {
    chips.innerHTML = MONTHS.map((item) => `<button type="button" class="category-tab" data-month="${item.id}" aria-pressed="${item.id === month}">${item.name}</button>`).join('');
    const current = MONTHS[month - 1];
    const inMonth = everyone.filter((exp) => exp.month === month);
    groups.innerHTML = `<p class="stamp-theme">${escapeHtml(current.theme)}</p>` + groupByCategory(inMonth).map((group) => {
      const meta = CATEGORIES[group.id];
      return section(meta.name, '', group.items);
    }).join('') || '<div class="empty-state"><h3>这个月还是空的</h3><p>馆藏里还没有归到这个月的实验。</p></div>';
    const loose = state.customExperiments.filter((exp) => !exp.month);
    if (loose.length && month === new Date().getMonth() + 1) {
      groups.insertAdjacentHTML('beforeend', section('自创，还没归到某个月', '它们按类型也能在另一边看到', loose));
    }
  } else {
    chips.innerHTML = Object.values(CATEGORIES).map((item) => `<button type="button" class="category-tab" data-category="${item.id}" aria-pressed="${item.id === category}">${item.name}</button>`).join('');
    const meta = CATEGORIES[category];
    const ofType = everyone.filter((exp) => exp.category === category);
    groups.innerHTML = `<p class="stamp-theme">${escapeHtml(meta.description)}</p>` + groupByMonth(ofType).map((group) => {
      const info = MONTHS[group.id - 1];
      return section(`${info.name}`, info.theme, group.items);
    }).join('');
    const loose = ofType.filter((exp) => !exp.month);
    if (loose.length) groups.insertAdjacentHTML('beforeend', section('没有月份的自创', '做完以后也会留在这个类型里', loose));
    if (!ofType.length) groups.innerHTML = '<div class="empty-state"><h3>这个类型还是空的</h3><p>可以去馆藏写一件，并选这个主题。</p></div>';
  }
  writeUrl();
}

document.querySelector('.stamp-view')!.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-stamp-view]');
  if (!button?.dataset.stampView || button.dataset.stampView === view) return;
  const next = new URL(location.href);
  next.searchParams.set('view', button.dataset.stampView);
  if (button.dataset.stampView === 'month') next.searchParams.set('month', String(month));
  else next.searchParams.set('category', category);
  location.href = next.pathname + next.search;
});

document.getElementById('stamp-chips')!.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('.category-tab');
  if (!button) return;
  if (button.dataset.month) month = Number(button.dataset.month);
  if (button.dataset.category && Object.hasOwn(CATEGORIES, button.dataset.category)) category = button.dataset.category as CategoryId;
  render();
});

render();
