import '../styles/main.css';
import { CATEGORIES, DURATION_OPTIONS } from '../data/experiments';
import { specimenCode } from '../domain/format';
import { loadState, saveState } from '../state/store';
import { clearFieldError, renderShell, setFieldError, toast } from '../ui/shell';
import type { Experiment } from '../types';

renderShell();
const state = loadState().state;
const form = document.getElementById('custom-form') as HTMLFormElement;
const title = document.getElementById('title') as HTMLInputElement;
const category = document.getElementById('category') as HTMLSelectElement;
const duration = document.getElementById('duration') as HTMLSelectElement;
const steps = document.getElementById('steps') as HTMLTextAreaElement;
const why = document.getElementById('why') as HTMLTextAreaElement;
const prompt = document.getElementById('prompt') as HTMLInputElement;
const picker = document.getElementById('star-picker')!;
let uselessness = 4;

category.innerHTML = Object.values(CATEGORIES).map((item) => `<option value="${item.id}">${item.glyph} ${item.name}</option>`).join('');
if (!DURATION_OPTIONS.includes(duration.value as Experiment['duration'])) duration.value = '5 分钟';

function renderStars(focus = false): void {
  picker.innerHTML = Array.from({ length: 5 }, (_, index) => index + 1).map((value) => `
    <label class="mood-option"><input type="radio" name="uselessness" value="${value}" ${value === uselessness ? 'checked' : ''} /><span><b>${'★'.repeat(value)}</b>${value} 星</span></label>`).join('');
  if (focus) (picker.querySelector(`input[value="${uselessness}"]`) as HTMLInputElement).focus();
}
renderStars();
picker.addEventListener('change', (event) => {
  uselessness = Number((event.target as HTMLInputElement).value);
  renderStars();
});
picker.addEventListener('keydown', (event) => {
  if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
  event.preventDefault();
  const direction = ['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : -1;
  uselessness = ((uselessness - 1 + direction + 5) % 5) + 1;
  renderStars(true);
});

[title, steps].forEach((input) => input.addEventListener('input', () => clearFieldError(input)));
form.addEventListener('submit', (event) => {
  event.preventDefault();
  clearFieldError(title);
  clearFieldError(steps);
  const cleanTitle = title.value.trim();
  const cleanSteps = steps.value.split(/\r?\n/).map((line) => line.replace(/^\s*\d+[.、)\s]+/, '').trim()).filter(Boolean).slice(0, 6);
  let valid = true;
  if (!cleanTitle) { setFieldError(title, '请先给实验起一个标题。'); valid = false; }
  if (!cleanSteps.length) { setFieldError(steps, '请至少写下一步具体玩法。'); valid = false; }
  if (!valid) { (!cleanTitle ? title : steps).focus(); return; }

  const nextIndex = state.customExperiments.reduce((max, item) => Math.max(max, item.customIndex || 0), 0) + 1;
  const exp: Experiment = {
    id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    isCustom: true,
    customIndex: nextIndex,
    title: cleanTitle,
    category: category.value as Experiment['category'],
    duration: duration.value as Experiment['duration'],
    uselessness,
    steps: cleanSteps,
    why: why.value.trim() || '这是你自己发掘的独家反效率小实验——不必向任何人解释它的意义，开心就是全部理由。',
    prompt: prompt.value.trim() || '完成这个自创小实验后，此刻你脑海里留下的第一个画面是什么？',
  };
  const previous = [...state.customExperiments];
  state.customExperiments.push(exp);
  const result = saveState(state);
  if (!result.ok) { state.customExperiments = previous; toast(result.message, 'error'); return; }
  toast(`已收录 ${specimenCode(exp)}「${exp.title}」。`);
  location.href = `${import.meta.env.BASE_URL}experiment.html?id=${encodeURIComponent(exp.id)}`;
});
