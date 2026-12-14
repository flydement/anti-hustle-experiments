import '../styles/main.css';
import { CATEGORIES, MOOD_STAMPS } from '../data/experiments';
import { findExperiment, isSaved, neighbors, removeCustomExperiment, setStepChecks, toggleSaved } from '../domain/experiments';
import { escapeHtml, formatDate, specimenCode, stars } from '../domain/format';
import { currentToday, pinToday } from '../domain/today';
import { mountGentleTimer, type TimerHandle } from '../features/timer';
import { saveState } from '../state/store';
import { moodOptions } from '../ui/components';
import { boot } from '../ui/boot';
import { confirmAction } from '../ui/modal';
import { flashToast, toast } from '../ui/shell';
import type { Experiment, LogEntry, MoodId } from '../types';

const loaded = boot();
const state = loaded.state;
const root = document.getElementById('experiment-root')!;
const base = import.meta.env.BASE_URL;
const id = new URLSearchParams(location.search).get('id');
const exp = findExperiment(state, id);
let isNotebookDirty = false;
let activeTimer: TimerHandle | null = null;

if (!exp) {
  root.innerHTML = `<div class="empty-state"><h3>没有找到这件实验</h3><p>编号可能失效，或对应的自创实验已经删掉。</p><a class="btn btn-primary" href="${base}experiments.html">返回馆藏</a></div>`;
} else {
  document.title = `${exp.title} · 无用快乐实验室`;
  render(exp);
  window.addEventListener('beforeunload', (event) => {
    if (!isNotebookDirty) return;
    event.preventDefault();
    event.returnValue = '';
  });
  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (document.querySelector('dialog[open]')) return;
    const target = event.target;
    if (target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable="true"]')) return;
    const pair = neighbors(state, exp.id);
    if (event.key === 'ArrowLeft' && pair.prev) {
      event.preventDefault();
      location.href = `${base}experiment.html?id=${encodeURIComponent(pair.prev.id)}`;
    } else if (event.key === 'ArrowRight' && pair.next) {
      event.preventDefault();
      location.href = `${base}experiment.html?id=${encodeURIComponent(pair.next.id)}`;
    }
  });
}

function render(active: Experiment): void {
  activeTimer?.destroy();
  activeTimer = null;
  const category = CATEGORIES[active.category];
  const log = state.logs[active.id];
  const activeMood = log ? MOOD_STAMPS.find((mood) => mood.id === log.mood) : null;
  const checked = new Set(state.checks[active.id] ?? []);
  const saved = isSaved(state, active.id);
  const isToday = currentToday(state)?.exp.id === active.id;
  const beside = neighbors(state, active.id);
  const stepPercent = active.steps.length ? Math.round((checked.size / active.steps.length) * 100) : 0;
  const sealStyle = activeMood ? ` style="--ink:${activeMood.color};--bg:${activeMood.bg}"` : '';
  root.innerHTML = `
    <div class="experiment-layout">
      <article class="experiment-guide" style="--accent:${category.color}">
        <div class="experiment-meta"><span class="tag">${specimenCode(active)}</span><span class="tag">${category.glyph} ${category.name}</span><span class="tag">${escapeHtml(active.duration)}</span>${log ? '<span class="tag is-stamped">已盖章</span>' : ''}</div>
        <h1>${escapeHtml(active.title)}</h1>
        <div class="uselessness"><span>无用指数</span><span aria-hidden="true">${stars(active.uselessness)}</span><span>${active.uselessness} / 5</span></div>
        <ol class="steps" id="steps">${active.steps.map((step, index) => `<li class="${checked.has(index) ? 'is-checked' : ''}"><label><input type="checkbox" data-step="${index}" ${checked.has(index) ? 'checked' : ''} /><span>${escapeHtml(step)}</span></label></li>`).join('')}</ol>
        <div class="step-bar" aria-hidden="true"><span id="step-bar-fill" style="width:${stepPercent}%"></span></div>
        <div class="step-progress-row"><p class="step-progress" id="step-progress">已点过 ${checked.size} / ${active.steps.length} 步。不用做完也可以盖章。</p><button class="text-link" id="reset-steps" type="button" ${checked.size ? '' : 'hidden'}>清空勾选</button></div>
        <div id="timer-slot"></div>
        <aside class="callout"><span>为什么要做</span><p>${escapeHtml(active.why)}</p></aside>
        <aside class="callout"><span>写手账时可以想</span><p>${escapeHtml(active.prompt)}</p></aside>
        <div class="row-actions">
          <button class="btn btn-secondary btn-sm" id="save-toggle" type="button" aria-pressed="${saved}">${saved ? '已在想做' : '先放进想做'}</button>
          <button class="btn btn-secondary btn-sm" id="pin-today" type="button" aria-pressed="${isToday}">${isToday ? '已是今日实验' : '设为今日实验'}</button>
          <button class="btn btn-secondary btn-sm" id="copy-experiment" type="button">复制给朋友</button>
          ${active.isCustom ? `<a class="btn btn-secondary btn-sm" href="${base}new.html?id=${encodeURIComponent(active.id)}">修改实验</a>` : ''}
        </div>
        <nav class="neighbors" aria-label="相邻实验">
          ${beside.prev ? `<a href="${base}experiment.html?id=${encodeURIComponent(beside.prev.id)}"><span>← 上一件</span><strong>${escapeHtml(beside.prev.title)}</strong></a>` : '<span>已经是第一件</span>'}
          ${beside.next ? `<a href="${base}experiment.html?id=${encodeURIComponent(beside.next.id)}"><span>下一件 →</span><strong>${escapeHtml(beside.next.title)}</strong></a>` : '<span>已经是最后一件</span>'}
        </nav>
      </article>
      <form class="notebook" id="notebook-form" novalidate>
        <h2 id="notebook-heading">${log ? '这页手账' : '盖一枚章'}</h2>
        <p>写给自己的一句就够，不必工整。</p>
        <div class="saved-seal ${log ? 'is-visible' : ''}" id="saved-seal"${sealStyle}><b>${activeMood?.mark || '印'}</b><div><strong id="seal-title">${log ? '印章已经盖下' : ''}</strong><span id="seal-meta">${log ? `${formatDate(log.completedAt)} · ${log.happiness}/10` : ''}</span></div></div>
        <div class="field"><label for="note">田野笔记</label><textarea class="textarea" id="note" rows="5" maxlength="500" placeholder="${escapeHtml(active.prompt)}">${escapeHtml(log?.note || '')}</textarea><div class="field-hint"><span id="char-count">${log?.note.length || 0}</span> / 500</div></div>
        <fieldset class="fieldset"><legend>此刻的心情</legend><div class="mood-picker">${moodOptions(log?.mood || MOOD_STAMPS[0].id)}</div></fieldset>
        <div class="field"><label for="happiness">快乐指数，1 到 10</label><div class="range-row"><input id="happiness" type="range" min="1" max="10" value="${log?.happiness || 8}" /><output id="happiness-output" for="happiness">${log?.happiness || 8}</output></div></div>
        <div class="notebook-actions"><button class="btn btn-primary" id="submit-log" type="submit">${log ? '更新这页手账' : '盖章完成'}</button></div>
        <div class="secondary-row">${log ? '<button class="text-link" id="unstamp" type="button">撤销盖章</button>' : ''}${active.isCustom ? '<button class="text-link" id="delete-custom" type="button">删除这个实验</button>' : ''}</div>
      </form>
    </div>`;

  const timerSlot = document.getElementById('timer-slot');
  if (timerSlot) {
    activeTimer = mountGentleTimer(timerSlot, active.duration, () => {
      toast('时间到了，慢慢收回来，准备好了就盖枚章。', 'info');
    });
  }
  const form = document.getElementById('notebook-form') as HTMLFormElement;
  const note = document.getElementById('note') as HTMLTextAreaElement;
  const range = document.getElementById('happiness') as HTMLInputElement;
  const syncDirty = (): void => {
    const savedLog = state.logs[active.id];
    const currentMood = (document.querySelector('input[name="mood"]:checked') as HTMLInputElement | null)?.value || MOOD_STAMPS[0].id;
    if (!savedLog) {
      isNotebookDirty = note.value.trim().length > 0;
      return;
    }
    isNotebookDirty = note.value.trim() !== savedLog.note || currentMood !== savedLog.mood || Number(range.value) !== savedLog.happiness;
  };
  isNotebookDirty = false;
  note.addEventListener('input', () => {
    document.getElementById('char-count')!.textContent = String(note.value.length);
    syncDirty();
  });
  note.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      form.requestSubmit();
    }
  });
  range.addEventListener('input', () => {
    (document.getElementById('happiness-output') as HTMLOutputElement).value = range.value;
    syncDirty();
  });
  form.addEventListener('change', syncDirty);

  const syncStepUi = (indexes: number[]): void => {
    const selected = new Set(indexes);
    document.querySelectorAll<HTMLInputElement>('[data-step]').forEach((input) => {
      input.checked = selected.has(Number(input.dataset.step));
    });
    document.querySelectorAll<HTMLLIElement>('#steps li').forEach((item, index) => item.classList.toggle('is-checked', selected.has(index)));
    const nextPercent = active.steps.length ? Math.round((selected.size / active.steps.length) * 100) : 0;
    document.getElementById('step-bar-fill')!.style.width = `${nextPercent}%`;
    document.getElementById('step-progress')!.textContent = `已点过 ${selected.size} / ${active.steps.length} 步。不用做完也可以盖章。`;
    const resetBtn = document.getElementById('reset-steps') as HTMLButtonElement | null;
    if (resetBtn) resetBtn.hidden = selected.size === 0;
  };

  document.getElementById('steps')!.addEventListener('change', () => {
    const indexes = [...document.querySelectorAll<HTMLInputElement>('[data-step]:checked')].map((input) => Number(input.dataset.step));
    const previous = state.checks[active.id] ? [...state.checks[active.id]] : [];
    setStepChecks(state, active.id, indexes);
    const result = saveState(state);
    if (!result.ok) {
      setStepChecks(state, active.id, previous);
      syncStepUi(previous);
      toast(result.message, 'error');
      return;
    }
    syncStepUi(indexes);
  });

  document.getElementById('reset-steps')?.addEventListener('click', () => {
    const previous = state.checks[active.id] ? [...state.checks[active.id]] : [];
    if (!previous.length) return;
    setStepChecks(state, active.id, []);
    const result = saveState(state);
    if (!result.ok) {
      setStepChecks(state, active.id, previous);
      toast(result.message, 'error');
      return;
    }
    syncStepUi([]);
    toast('已清空步骤勾选。', 'info');
  });

  document.getElementById('save-toggle')!.addEventListener('click', () => {
    const next = toggleSaved(state, active.id);
    const result = saveState(state);
    if (!result.ok) {
      toggleSaved(state, active.id);
      toast(result.message, 'error');
      return;
    }
    const button = document.getElementById('save-toggle')!;
    button.textContent = next ? '已在想做' : '先放进想做';
    button.setAttribute('aria-pressed', String(next));
    toast(next ? '已放进想做。' : '已从想做拿开。', 'info');
  });

  document.getElementById('pin-today')?.addEventListener('click', () => {
    const button = document.getElementById('pin-today') as HTMLButtonElement;
    if (currentToday(state)?.exp.id === active.id) {
      toast('这件已经是今天的实验了。', 'info');
      return;
    }
    const previous = state.todayPick;
    pinToday(state, active.id);
    const result = saveState(state);
    if (!result.ok) {
      state.todayPick = previous;
      toast(result.message, 'error');
      return;
    }
    button.textContent = '已是今日实验';
    button.setAttribute('aria-pressed', 'true');
    toast('已把这件放进「今日」。');
  });

  document.getElementById('copy-experiment')?.addEventListener('click', async () => {
    const lines = [
      `【无用快乐实验 · ${specimenCode(active)}】`,
      `${active.title}（${active.duration} · 无用指数 ${active.uselessness}/5）`,
      '',
      '步骤：',
      ...active.steps.map((step, index) => `${index + 1}. ${step}`),
      ...(active.why ? ['', `为什么要做：${active.why}`] : []),
      '',
      location.href,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      toast('已复制实验文案，发给朋友一起做吧。');
    } catch {
      toast('当前浏览器不支持自动复制。', 'error');
    }
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const now = new Date().toISOString();
    const existing = state.logs[active.id];
    const entry: LogEntry = {
      completedAt: existing?.completedAt || now,
      updatedAt: now,
      mood: (document.querySelector('input[name="mood"]:checked') as HTMLInputElement).value as MoodId,
      happiness: Number(range.value),
      note: note.value.trim().slice(0, 500),
    };
    state.logs[active.id] = entry;
    const result = saveState(state);
    if (!result.ok) {
      if (existing) state.logs[active.id] = existing;
      else delete state.logs[active.id];
      toast(result.message, 'error');
      return;
    }
    isNotebookDirty = false;
    const mood = MOOD_STAMPS.find((item) => item.id === entry.mood)!;
    const seal = document.getElementById('saved-seal')!;
    seal.style.setProperty('--ink', mood.color);
    seal.style.setProperty('--bg', mood.bg);
    seal.classList.remove('is-fresh');
    seal.classList.add('is-visible');
    void seal.offsetWidth;
    seal.classList.add('is-fresh');
    seal.querySelector('b')!.textContent = mood.mark;
    document.getElementById('notebook-heading')!.textContent = '这页手账';
    document.getElementById('seal-title')!.textContent = '印章已经盖下';
    document.getElementById('seal-meta')!.textContent = `${formatDate(entry.completedAt)} · ${entry.happiness}/10`;
    document.getElementById('submit-log')!.textContent = '更新这页手账';
    if (!document.getElementById('unstamp')) {
      const unstamp = document.createElement('button');
      unstamp.id = 'unstamp';
      unstamp.type = 'button';
      unstamp.className = 'text-link';
      unstamp.textContent = '撤销盖章';
      unstamp.addEventListener('click', () => { void undoStamp(active); });
      document.querySelector('.secondary-row')!.prepend(unstamp);
    }
    const meta = document.querySelector('.experiment-meta')!;
    if (!meta.textContent?.includes('已盖章')) meta.insertAdjacentHTML('beforeend', '<span class="tag is-stamped">已盖章</span>');
    toast(existing ? '手账已更新。' : `已盖下「${mood.label}」。`);
  });

  document.getElementById('unstamp')?.addEventListener('click', () => { void undoStamp(active); });
  document.getElementById('delete-custom')?.addEventListener('click', () => { void deleteCustom(active); });
}

async function undoStamp(active: Experiment): Promise<void> {
  const accepted = await confirmAction('撤销这枚印章？', '手账文字和心情会一起去掉，步骤勾选也会清空。', '撤销盖章');
  if (!accepted) return;
  const previous = state.logs[active.id];
  const previousChecks = state.checks[active.id] ? [...state.checks[active.id]] : undefined;
  if (!previous) return;
  delete state.logs[active.id];
  delete state.checks[active.id];
  const result = saveState(state);
  if (!result.ok) {
    state.logs[active.id] = previous;
    if (previousChecks) state.checks[active.id] = previousChecks;
    toast(result.message, 'error');
    return;
  }
  render(active);
  toast('已撤销这枚印章。', 'info');
}

async function deleteCustom(active: Experiment): Promise<void> {
  const accepted = await confirmAction(`删除「${active.title}」？`, '这个自创实验和它的手账会一起消失。', '删除');
  if (!accepted) return;
  const snapshot = structuredClone(state);
  removeCustomExperiment(state, active.id);
  const result = saveState(state);
  if (!result.ok) {
    Object.assign(state, snapshot);
    toast(result.message, 'error');
    return;
  }
  isNotebookDirty = false;
  flashToast(`已删除「${active.title}」。`, 'info');
  location.href = `${base}studio.html`;
}
