import '../styles/main.css';
import { CATEGORIES, DURATION_OPTIONS } from '../data/experiments';
import { setStepChecks } from '../domain/experiments';
import { specimenCode } from '../domain/format';
import { saveState } from '../state/store';
import { boot } from '../ui/boot';
import { clearFieldError, flashToast, setFieldError, toast } from '../ui/shell';
import type { Experiment } from '../types';

const INSPIRATIONS: Array<Pick<Experiment, 'title' | 'category' | 'duration' | 'uselessness' | 'steps' | 'why' | 'prompt'>> = [
  {
    title: '只踩浅色地砖走完回家的最后五十米',
    category: 'slow',
    duration: '5 分钟',
    uselessness: 5,
    steps: ['挑一条人少、路面平整的回家路段', '约定接下来五十米只踩浅色地砖', '走到单元门口时在心里给自己鼓一下掌'],
    why: '把熟悉的最后五十米重新变成小时候的跳格子游戏，步子自然就轻了。',
    prompt: '中途有没有差点踩线？到门口时嘴角翘起来了吗？',
  },
  {
    title: '给今晚的晚霞写一句不正经天气预报',
    category: 'creation',
    duration: '5 分钟',
    uselessness: 5,
    steps: ['黄昏时去窗边看一分钟天空颜色的变化', '把云和光影比作某种食物或情绪', '用播音员的口吻写一句二十字以内的晚间播报'],
    why: '天气预报只负责报温度，不负责报「今晚西边像烤焦的布丁」。',
    prompt: '把你的这句晚间播报记下来吧。',
  },
  {
    title: '闭眼辨认一杯热茶的三种香气变化',
    category: 'sensory',
    duration: '15 分钟',
    uselessness: 4,
    steps: ['泡一杯平时常喝的茶或热饮', '先闻干茶或刚冲开时的第一缕热气', '放温三分钟后再闻一次杯壁和茶汤', '喝完后闭眼感受喉咙里留下的余味'],
    why: '同一杯茶在不同温度下其实有三副面孔，只是平时喝得太急没来得及认识。',
    prompt: '哪一个温度下的香气最让你觉得舒服？',
  },
  {
    title: '在书架里盲抽一页大声读给房间听',
    category: 'poetic',
    duration: '5 分钟',
    uselessness: 4,
    steps: ['闭眼从书架或手边随便抽一本书', '随手翻开一页，找到第一个完整段落', '放慢语速，像给电台录节目一样念出声来'],
    why: '文字默看是信息，念出声来就成了房间里的一段临时配乐。',
    prompt: '你盲抽到了哪本书的哪一句？它和今天恰好呼应吗？',
  },
];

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
const inspirationBtn = document.getElementById('fill-inspiration') as HTMLButtonElement | null;
const editing = state.customExperiments.find((item) => item.id === new URLSearchParams(location.search).get('id')) || null;
let uselessness = editing?.uselessness || 4;
let inspirationIndex = 0;

category.innerHTML = Object.values(CATEGORIES).map((item) => `<option value="${item.id}">${item.glyph} ${item.name}</option>`).join('');
if (editing) {
  document.title = `修改实验 · 无用快乐实验室`;
  document.getElementById('compose-title')!.textContent = '修改这个实验';
  document.getElementById('compose-copy')!.textContent = '改完会回到这件实验。已经写下的手账还在。';
  document.getElementById('submit-custom')!.textContent = '保存修改';
  if (inspirationBtn) inspirationBtn.hidden = true;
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

function updateCounts(): void {
  const titleCount = document.getElementById('title-count');
  const whyCount = document.getElementById('why-count');
  const promptCount = document.getElementById('prompt-count');
  if (titleCount) titleCount.textContent = String(title.value.length);
  if (whyCount) whyCount.textContent = String(why.value.length);
  if (promptCount) promptCount.textContent = String(prompt.value.length);
  if (stepHint) {
    const count = parseSteps(steps.value).length;
    stepHint.textContent = count > 6 ? `当前 ${count} 步，保存时只保留前 6 步。` : `已写 ${count} / 6 步`;
  }
}
updateCounts();
[title, steps, why, prompt].forEach((input) => input.addEventListener('input', updateCounts));

let isDirty = false;
form.addEventListener('input', () => { isDirty = true; });
form.addEventListener('change', () => { isDirty = true; });
window.addEventListener('beforeunload', (event) => {
  if (!isDirty) return;
  event.preventDefault();
  event.returnValue = '';
});

inspirationBtn?.addEventListener('click', () => {
  const sample = INSPIRATIONS[inspirationIndex % INSPIRATIONS.length];
  inspirationIndex += 1;
  title.value = sample.title;
  category.value = sample.category;
  duration.value = sample.duration;
  uselessness = sample.uselessness;
  steps.value = sample.steps.join('\n');
  why.value = sample.why;
  prompt.value = sample.prompt;
  renderStars();
  clearFieldError(title);
  clearFieldError(steps);
  updateCounts();
  isDirty = true;
  toast('已填入一条参考灵感，可以按自己的样子改改。', 'info');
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
