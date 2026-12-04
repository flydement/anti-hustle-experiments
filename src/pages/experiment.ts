import '../styles/main.css';
import { CATEGORIES, MOOD_STAMPS } from '../data/experiments';
import { findExperiment } from '../domain/experiments';
import { escapeHtml, formatDate, specimenCode, stars } from '../domain/format';
import { loadState, saveState } from '../state/store';
import { moodOptions } from '../ui/components';
import { renderShell, toast } from '../ui/shell';

renderShell();
const loaded = loadState();
const state = loaded.state;
if (loaded.warning) toast(loaded.warning, 'error');

const root = document.getElementById('experiment-root')!;
const id = new URLSearchParams(location.search).get('id');
const exp = findExperiment(state, id);
if (!exp) {
  root.innerHTML = `<div class="empty-state"><span class="empty-icon">❖</span><h3>没有找到这本手账</h3><p>实验编号可能已失效，或对应自创实验已被删除。</p><a class="btn btn-primary" href="experiments.html">返回实验目录</a></div>`;
} else {
  const category = CATEGORIES[exp.category];
  const log = state.logs[exp.id];
  root.innerHTML = `
    <div class="experiment-layout">
      <article class="experiment-guide">
        <div class="experiment-meta"><span class="tag">${specimenCode(exp)}</span><span class="tag">${category.glyph} ${category.name}</span><span class="tag">${exp.duration}</span>${log ? '<span class="tag">已完成</span>' : ''}</div>
        <h1>${escapeHtml(exp.title)}</h1>
        <div class="uselessness"><span>无用指数</span><span aria-hidden="true">${stars(exp.uselessness)}</span><span>${exp.uselessness} / 5</span></div>
        <ol class="steps">${exp.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join('')}</ol>
        <aside class="callout"><span>WHY DO THIS · 反效率小注释</span><p>${escapeHtml(exp.why)}</p></aside>
        <aside class="callout"><span>GENTLE PROMPT · 温柔观察提问</span><p>${escapeHtml(exp.prompt)}</p></aside>
      </article>
      <form class="notebook" id="notebook-form" novalidate>
        <h2>实验田野手账</h2>
        <p>写给自己的真实碎片，不必工整。</p>
        <div class="saved-seal ${log ? 'is-visible' : ''}" id="saved-seal"><b>${log ? MOOD_STAMPS.find((mood) => mood.id === log.mood)?.mark : '✓'}</b><div><strong>这枚印章已盖下</strong><br /><span id="seal-meta">${log ? `${formatDate(log.completedAt)} · ${log.happiness}/10` : ''}</span></div></div>
        <div class="field"><label for="note">田野笔记（选填）</label><textarea class="textarea" id="note" rows="5" maxlength="500" placeholder="${escapeHtml(exp.prompt)}">${escapeHtml(log?.note || '')}</textarea><div class="field-hint"><span id="char-count">${log?.note.length || 0}</span> / 500</div></div>
        <fieldset class="fieldset"><legend>选择一枚当下心情印章</legend><div class="mood-picker">${moodOptions(log?.mood || MOOD_STAMPS[0].id)}</div></fieldset>
        <div class="field"><label for="happiness">这次有多快乐 (1–10)</label><div class="range-row"><input id="happiness" type="range" min="1" max="10" value="${log?.happiness || 8}" /><output id="happiness-output" for="happiness">${log?.happiness || 8}</output></div></div>
        <div class="notebook-actions"><button class="btn btn-primary" type="submit">${log ? '更新手账并重新盖章' : '盖章完成实验'}</button><div class="secondary-row">${log ? '<button class="text-link" id="unstamp" type="button">撤销盖章</button>' : ''}${exp.isCustom ? '<button class="text-link" id="delete-custom" type="button">删除此自创实验</button>' : ''}</div></div>
      </form>
    </div>`;

  const form = document.getElementById('notebook-form') as HTMLFormElement;
  const note = document.getElementById('note') as HTMLTextAreaElement;
  const range = document.getElementById('happiness') as HTMLInputElement;
  const output = document.getElementById('happiness-output') as HTMLOutputElement;
  note.addEventListener('input', () => { document.getElementById('char-count')!.textContent = String(note.value.length); });
  range.addEventListener('input', () => { output.value = range.value; });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const now = new Date().toISOString();
    const existing = state.logs[exp.id];
    state.logs[exp.id] = {
      completedAt: existing?.completedAt || now,
      updatedAt: now,
      mood: (form.querySelector('input[name="mood"]:checked') as HTMLInputElement).value as typeof MOOD_STAMPS[number]['id'],
      happiness: Number(range.value),
      note: note.value.trim().slice(0, 500),
    };
    const result = saveState(state);
    if (!result.ok) {
      if (existing) state.logs[exp.id] = existing;
      else delete state.logs[exp.id];
      toast(result.message, 'error');
      return;
    }
    const mood = MOOD_STAMPS.find((item) => item.id === state.logs[exp.id].mood)!;
    document.getElementById('saved-seal')!.classList.add('is-visible');
    document.getElementById('saved-seal')!.querySelector('b')!.textContent = mood.mark;
    document.getElementById('seal-meta')!.textContent = `${formatDate()} · ${range.value}/10`;
    form.querySelector('button[type="submit"]')!.textContent = '更新手账并重新盖章';
    if (!document.getElementById('unstamp')) {
      const unstamp = document.createElement('button');
      unstamp.id = 'unstamp';
      unstamp.type = 'button';
      unstamp.className = 'text-link';
      unstamp.textContent = '撤销盖章';
      unstamp.addEventListener('click', unstampExperiment);
      form.querySelector('.secondary-row')!.appendChild(unstamp);
    }
    toast(existing ? '手账已更新，松弛报告已同步。' : `咚！已盖下「${mood.label}」印章。`);
  });

  function unstampExperiment(): void {
    if (!confirm('确定撤销这枚印章和对应手账吗？此操作无法撤销。')) return;
    const activeExp = findExperiment(state, id);
    if (!activeExp) return;
    const previous = state.logs[activeExp.id];
    if (!previous) return;
    delete state.logs[activeExp.id];
    const result = saveState(state);
    if (!result.ok) { state.logs[activeExp.id] = previous; toast(result.message, 'error'); return; }
    location.reload();
  }
  document.getElementById('unstamp')?.addEventListener('click', unstampExperiment);

  document.getElementById('delete-custom')?.addEventListener('click', () => {
    if (!confirm(`确定删除自创实验「${exp.title}」和它的手账吗？此操作无法撤销。`)) return;
    const previousLog = state.logs[exp.id];
    state.customExperiments = state.customExperiments.filter((item) => item.id !== exp.id);
    delete state.logs[exp.id];
    const result = saveState(state);
    if (!result.ok) {
      state.customExperiments.push(exp);
      if (previousLog) state.logs[exp.id] = previousLog;
      toast(result.message, 'error');
      return;
    }
    location.href = `${import.meta.env.BASE_URL}experiments.html`;
  });
}
