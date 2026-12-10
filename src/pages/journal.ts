import '../styles/main.css';
import { MOOD_STAMPS } from '../data/experiments';
import { JOURNAL_PAGE_SIZE } from '../domain/experiments';
import { escapeHtml, formatDate, specimenCode } from '../domain/format';
import { filterNotes, readJournalQuery, writeJournalQuery, type JournalSort } from '../domain/journal';
import { paginate } from '../domain/paging';
import { computeStats } from '../domain/stats';
import { pager } from '../ui/components';
import { boot } from '../ui/boot';
import { bindBrowseKeys } from '../ui/keys';
import { scrollContent } from '../ui/shell';

const loaded = boot();
const state = loaded.state;
const base = import.meta.env.BASE_URL;
const stats = computeStats(state);
const query = readJournalQuery();
const search = document.getElementById('search') as HTMLInputElement;
const sort = document.getElementById('journal-sort') as HTMLSelectElement;
const onlyNoted = document.getElementById('only-noted') as HTMLButtonElement;
const randomBtn = document.getElementById('random-note') as HTMLButtonElement;
const moodTabs = document.getElementById('mood-tabs') as HTMLElement;
const list = document.getElementById('note-list') as HTMLElement;
const empty = document.getElementById('empty-state') as HTMLElement;
let searchTimer = 0;
let pageCount = 1;
search.value = query.q;
sort.value = query.sort;
randomBtn.hidden = stats.donePairs.length < 2;

moodTabs.innerHTML = [{ id: 'all', label: '全部心情' }, ...MOOD_STAMPS].map((mood) => {
  const count = mood.id === 'all' ? stats.totalDone : stats.moodCounts[mood.id as keyof typeof stats.moodCounts] || 0;
  const text = mood.id !== 'all' && count > 0 ? `${mood.label} (${count})` : mood.label;
  return `<button type="button" data-mood="${mood.id}" aria-pressed="${query.mood === mood.id}">${text}</button>`;
}).join('');

function render(): void {
  moodTabs.querySelectorAll<HTMLButtonElement>('[data-mood]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.mood === query.mood));
  });
  sort.value = query.sort;
  onlyNoted.setAttribute('aria-pressed', String(query.onlyWithNote));
  const notes = filterNotes(state, query);
  const page = paginate(notes, query.page, JOURNAL_PAGE_SIZE);
  query.page = page.page;
  pageCount = page.pages;
  const filtered = query.mood !== 'all' || Boolean(query.q) || query.onlyWithNote || query.sort !== 'recent';
  document.getElementById('results-count')!.textContent = page.total ? `第 ${page.start}–${page.end} 条，共 ${page.total} 条` : '没有匹配的手账';
  const reset = document.getElementById('reset-filters') as HTMLButtonElement;
  reset.hidden = !filtered;
  empty.querySelector('h3')!.textContent = filtered ? '没有匹配的手账' : '这一页还是空白';
  empty.querySelector('p')!.textContent = filtered ? '换个词，或清除筛选再看全部。' : '做完一件小事，回来写一句就好。';
  list.innerHTML = page.items.map(({ exp, log }) => {
    const mood = MOOD_STAMPS.find((item) => item.id === log.mood);
    return `<a class="note-item" href="${base}experiment.html?id=${encodeURIComponent(exp.id)}"><div class="note-item-head"><strong>${specimenCode(exp)} · ${escapeHtml(exp.title)}</strong><span>${mood?.label || ''} · ${formatDate(log.completedAt)} · ${log.happiness}/10</span></div><p>${escapeHtml(log.note || '这页没有文字，印章已经记得。')}</p></a>`;
  }).join('');
  document.getElementById('pager-slot')!.innerHTML = pager(page.page, page.pages);
  list.hidden = page.total === 0;
  empty.hidden = page.total !== 0;
  writeJournalQuery(query);
}

moodTabs.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-mood]');
  if (!button?.dataset.mood) return;
  query.mood = button.dataset.mood as typeof query.mood;
  query.page = 1;
  render();
});

sort.addEventListener('change', () => {
  query.sort = sort.value as JournalSort;
  query.page = 1;
  render();
});

onlyNoted.addEventListener('click', () => {
  query.onlyWithNote = !query.onlyWithNote;
  query.page = 1;
  render();
});

randomBtn.addEventListener('click', () => {
  const pool = stats.donePairs;
  if (!pool.length) return;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  location.href = `${base}experiment.html?id=${encodeURIComponent(pick.exp.id)}`;
});

search.addEventListener('input', () => {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(() => {
    query.q = search.value.trim();
    query.page = 1;
    render();
  }, 160);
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

document.getElementById('reset-filters')!.addEventListener('click', () => {
  query.mood = 'all';
  query.q = '';
  query.sort = 'recent';
  query.onlyWithNote = false;
  query.page = 1;
  search.value = '';
  render();
});

bindBrowseKeys(search, turnPage);

render();
