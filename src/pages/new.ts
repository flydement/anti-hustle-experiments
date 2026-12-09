import '../styles/main.css';
import { CATEGORIES, DURATION_OPTIONS } from '../data/experiments';
import { setStepChecks } from '../domain/experiments';
import { specimenCode } from '../domain/format';
import { saveState } from '../state/store';
import { boot } from '../ui/boot';
import { clearFieldError, flashToast, setFieldError, toast } from '../ui/shell';
import type { Experiment } from '../types';

const loaded = boot();
const state = loaded.state;
const base = import.meta.env.BASE_URL;
const form = document.getElementById('custom-form') as HTMLFormElement;
const title = document.getElementById('title') as HTMLInputElement;
const category = document.getElementById('category') as HTMLSelectElement;
const duration = document.getElementById('duration') as HTMLSelectElement;
const steps = document.getElementById('steps') as HTMLTextAreaElement;
const why = document.getElementById('why') as HTMLTextAreaElement;
const prompt = document.getElementById('prompt') as HTMLInputElement;
const picker = document.getElementById('star-picker')!;
const editing = state.customExperiments.find((item) => item.id === new URLSearchParams(location.search).get('id')) || null;
let uselessness = editing?.uselessness || 4;

category.innerHTML = Object.values(CATEGORIES).map((item) => `<option value="${item.id}">${item.glyph} ${item.name}</option>`).join('');
if (editing) {
  document.title = `修改实验 · 无用快乐实验室`;
  document.getElementById('compose-title')!.textContent = '修改这个实验';
  document.getElementById('compose-copy')!.textContent = '改完会回到这件实验。已经写下的手账还在。';
  document.getElementById('submit-custom')!.textContent = '保存修改';
  title.value = editing.title;
  category.value = editing.category;
  duration.value = editing.duration;
  steps.value = editing.steps.join('\n');
  why.value = editing.why;
  prompt.value = editing.prompt;
} else if (new URLSearchParams(location.search).get('id')) {
  toast('没有找到要修改的实验，改为新建。', 'info');
}
if (!DURATION_OPTIONS.includes(duration.value as Experiment['duration'])) duration.value = '5 分钟';

function renderStars(focus = false): void {
  picker.innerHTML = Array.from({ length: 5 }, (_, index) => index + 1).map((value) => `
    <label class="star-choice"><input type="radio" name="uselessness" value="${value}" ${value === uselessness ? 'checked' : ''} /><span><strong>${value}</strong><i>${'<em>★</em>'.repeat(value)}</i></span></label>`).join('');
  if (focus) (picker.querySelector(`input[value="${uselessness}"]`) as HTMLInputElement).focus();
}
renderStars();
picker.addEventListener('change', (event) => {
  const target = event.target as HTMLInputElement;
  if (target.name !== 'uselessness') return;
  uselessness = Number(target.value);
  renderStars();
});
picker.addEventListener('keydown', (event) => {
  if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
  event.preventDefault();
  const direction = ['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : -1;
  uselessness = ((uselessness - 1 + direction + 5) % 5) + 1;
  renderStars(true);
});

const stepHint = document.getElementById('steps-hint');
const parseSteps = (value: string): string[] =>
  value.split(/\r?\n/).map((line) => line.replace(/^\s*\d+[.、)\s]+/, '').trim()).filter(Boolean);

function updateStepHint(): void {
  if (!stepHint) return;
  const count = parseSteps(steps.value).length;
  stepHint.textContent = count > 6 ? `当前 ${count} 步，保存时只保留前 6 步。` : `已写 ${count} / 6 步`;
}
updateStepHint();
steps.addEventListener('input', updateStepHint);

let isDirty = false;
form.addEventListener('input', () => { isDirty = true; });
form.addEventListener('change', () => { isDirty = true; });
window.addEventListener('beforeunload', (event) => {
  if (!isDirty) return;
  event.preventDefault();
  event.returnValue = '';
});

[title, steps].forEach((input) => input.addEventListener('input', () => clearFieldError(input)));
form.addEventListener('submit', (event) => {
  event.preventDefault();
  clearFieldError(title);
  clearFieldError(steps);
  const cleanTitle = title.value.trim();
  const cleanSteps = parseSteps(steps.value).slice(0, 6);
  let valid = true;
  if (!cleanTitle) { setFieldError(title, '先给它起一个名字。'); valid = false; }
  if (!cleanSteps.length) { setFieldError(steps, '至少写下一步怎么玩。'); valid = false; }
  if (!valid) { (!cleanTitle ? title : steps).focus(); return; }

  const next: Experiment = {
    id: editing?.id || `custom-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    isCustom: true,
    customIndex: editing?.customIndex || state.customExperiments.reduce((max, item) => Math.max(max, item.customIndex || 0), 0) + 1,
    title: cleanTitle.slice(0, 42),
    category: category.value as Experiment['category'],
    duration: duration.value as Experiment['duration'],
    uselessness,
    steps: cleanSteps,
    why: why.value.trim().slice(0, 220) || '这是你自己发掘的小事，开心就是全部理由。',
    prompt: prompt.value.trim().slice(0, 80) || '做完之后，脑子里留下的第一个画面是什么？',
  };
  const previousChecks = state.checks[next.id] ? [...state.checks[next.id]] : undefined;
  if (state.checks[next.id]) setStepChecks(state, next.id, state.checks[next.id].filter((index) => index < next.steps.length));
  const previous = state.customExperiments.map((item) => ({ ...item, steps: [...item.steps] }));
  if (editing) {
    const index = state.customExperiments.findIndex((item) => item.id === editing.id);
    state.customExperiments[index] = next;
  } else {
    state.customExperiments.push(next);
  }
  const result = saveState(state);
  if (!result.ok) {
    state.customExperiments = previous;
    if (previousChecks) state.checks[next.id] = previousChecks;
    else delete state.checks[next.id];
    toast(result.message, 'error');
    return;
  }
  isDirty = false;
  flashToast(editing ? '实验已更新。' : `已收录 ${specimenCode(next)}。`);
  location.href = `${base}experiment.html?id=${encodeURIComponent(next.id)}`;
});
