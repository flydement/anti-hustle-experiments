import {
  CATEGORIES,
  CURATED_EXPERIMENTS,
  DURATION_OPTIONS,
  MANIFESTOS,
  MOOD_STAMPS,
} from './experiments.js';
import { normalizeBackup } from './state-utils.js';

const STORAGE_KEY = 'anti_hustle_lab_v1';

const USELESSNESS_TEXT = {
  1: '略微无用，但很舒心',
  2: '恰到好处的轻松放空',
  3: '毫无 KPI，却悄悄回血',
  4: '理直气壮地浪费五分钟',
  5: '登峰造极的纯粹无用快乐',
};

const HAPPINESS_LABELS = [
  { max: 2, text: '微微松了一口气' },
  { max: 4, text: '比刚才轻盈了一点点' },
  { max: 6, text: '嘴角不自觉上扬' },
  { max: 8, text: '心里像晒了暖暖的太阳' },
  { max: 10, text: '彻底被无用快乐击中' },
];

const DURATION_MINUTES = {
  '5 分钟': 5,
  '15 分钟': 15,
  '半小时': 30,
  '随时': 5,
};

const MOOD_MAP = Object.fromEntries(MOOD_STAMPS.map((m) => [m.id, m]));

/* ==========================================================================
   Application State
   ========================================================================== */

const state = {
  logs: {},
  customExperiments: [],
  prefs: {
    author: '无用快乐研究员',
    manifestoIndex: 0,
    customManifesto: '',
    selectedNoteExpId: '',
  },
  filterCategory: 'all',
  filterStatus: 'all',
  searchQuery: '',
  sortMode: 'default',
  viewMode: 'grid',
  activeExpId: null,
  drawnExpId: null,
  isDrawing: false,
  customUselessness: 4,
  pendingConfirmAction: null,
  pendingConfirmTimer: null,
  pendingImport: null,
  drawAnimationTimer: null,
  drawOpenTimer: null,
  posterRenderTimer: null,
  lastFocusedBeforeModal: null,
};

/* ==========================================================================
   DOM References
   ========================================================================== */

const dom = {
  // Hero & Stamp Wall
  btnDrawRandom: document.getElementById('btn-draw-random'),
  btnMobileDraw: document.getElementById('btn-mobile-draw'),
  btnThemeSurprise: document.getElementById('btn-theme-surprise'),
  themeQuickLinks: document.getElementById('theme-quick-links'),
  btnHeaderCustom: document.getElementById('btn-header-custom'),
  heroStatusLine: document.getElementById('hero-status-line'),
  heroCompletedCount: document.getElementById('hero-completed-count'),
  heroCustomBadge: document.getElementById('hero-custom-badge'),
  heroProgressPct: document.getElementById('hero-progress-pct'),
  heroProgressBar: document.getElementById('hero-progress-bar'),
  heroProgressFill: document.getElementById('hero-progress-fill'),
  heroStampWall: document.getElementById('hero-stamp-wall'),

  // Draw Ticket Stage
  drawStage: document.getElementById('draw-stage'),
  drawTicket: document.getElementById('draw-ticket'),
  drawKicker: document.getElementById('draw-kicker'),
  drawDayCode: document.getElementById('draw-day-code'),
  drawResultTitle: document.getElementById('draw-result-title'),
  drawResultMeta: document.getElementById('draw-result-meta'),
  btnDrawOpen: document.getElementById('btn-draw-open'),
  btnDrawAgain: document.getElementById('btn-draw-again'),
  btnDrawClose: document.getElementById('btn-draw-close'),

  // Catalog
  categoryTabs: document.getElementById('category-tabs'),
  statusFilterGroup: document.getElementById('status-filter-group'),
  searchInput: document.getElementById('search-input'),
  sortSelect: document.getElementById('sort-select'),
  viewSwitch: document.querySelector('.view-switch'),
  resultsCount: document.getElementById('results-count'),
  experimentsGrid: document.getElementById('experiments-grid'),
  emptyCatalog: document.getElementById('empty-catalog'),
  emptyCatalogTitle: document.getElementById('empty-catalog-title'),
  btnResetFilters: document.getElementById('btn-reset-filters'),
  btnOpenCustomModal: document.getElementById('btn-open-custom-modal'),

  // Report & Poster Studio
  statDoneCount: document.getElementById('stat-done-count'),
  statDoneSub: document.getElementById('stat-done-sub'),
  statAvgHappy: document.getElementById('stat-avg-happy'),
  statTopMood: document.getElementById('stat-top-mood'),
  statTopMoodSub: document.getElementById('stat-top-mood-sub'),
  statTimeSpent: document.getElementById('stat-time-spent'),
  moodChart: document.getElementById('mood-chart'),
  notesArchiveCount: document.getElementById('notes-archive-count'),
  recentNotesList: document.getElementById('recent-notes-list'),
  posterAuthorInput: document.getElementById('poster-author-input'),
  posterNoteSelect: document.getElementById('poster-note-select'),
  posterManifestoSelect: document.getElementById('poster-manifesto-select'),
  customManifestoWrap: document.getElementById('custom-manifesto-wrap'),
  posterManifestoCustom: document.getElementById('poster-manifesto-custom'),
  posterCanvas: document.getElementById('poster-canvas'),
  btnDownloadPoster: document.getElementById('btn-download-poster'),
  btnRefreshPoster: document.getElementById('btn-refresh-poster'),

  // Data Backup
  btnExportJson: document.getElementById('btn-export-json'),
  btnImportJson: document.getElementById('btn-import-json'),
  importFileInput: document.getElementById('import-file-input'),

  // Experiment Notebook Modal
  experimentModal: document.getElementById('experiment-modal'),
  btnCloseExpModal: document.getElementById('btn-close-exp-modal'),
  modalDayTag: document.getElementById('modal-day-tag'),
  modalCategoryChip: document.getElementById('modal-category-chip'),
  modalDurationTag: document.getElementById('modal-duration-tag'),
  modalExpTitle: document.getElementById('modal-exp-title'),
  modalUselessnessStars: document.getElementById('modal-uselessness-stars'),
  modalUselessnessText: document.getElementById('modal-uselessness-text'),
  modalStepsList: document.getElementById('modal-steps-list'),
  modalWhyText: document.getElementById('modal-why-text'),
  modalPromptText: document.getElementById('modal-prompt-text'),
  notebookForm: document.getElementById('notebook-form'),
  modalStampSeal: document.getElementById('modal-stamp-seal'),
  stampSealMood: document.getElementById('stamp-seal-mood'),
  stampSealScore: document.getElementById('stamp-seal-score'),
  stampSealDate: document.getElementById('stamp-seal-date'),
  noteTextarea: document.getElementById('note-textarea'),
  noteCharCount: document.getElementById('note-char-count'),
  moodStampGroup: document.getElementById('mood-stamp-group'),
  happinessRange: document.getElementById('happiness-range'),
  happinessValue: document.getElementById('happiness-value'),
  happinessDesc: document.getElementById('happiness-desc'),
  btnSaveStamp: document.getElementById('btn-save-stamp'),
  btnSaveStampText: document.getElementById('btn-save-stamp-text'),
  btnUnstamp: document.getElementById('btn-unstamp'),
  btnDeleteCustom: document.getElementById('btn-delete-custom'),

  // Custom Experiment Modal
  customExpModal: document.getElementById('custom-exp-modal'),
  btnCloseCustomModal: document.getElementById('btn-close-custom-modal'),
  btnCancelCustom: document.getElementById('btn-cancel-custom'),
  customExpForm: document.getElementById('custom-exp-form'),
  customTitleInput: document.getElementById('custom-title-input'),
  customCategorySelect: document.getElementById('custom-category-select'),
  customDurationSelect: document.getElementById('custom-duration-select'),
  customUselessnessPicker: document.getElementById('custom-uselessness-picker'),
  customStepsInput: document.getElementById('custom-steps-input'),
  customWhyInput: document.getElementById('custom-why-input'),
  customPromptInput: document.getElementById('custom-prompt-input'),

  // Import confirmation
  importConfirmModal: document.getElementById('import-confirm-modal'),
  btnCloseImportModal: document.getElementById('btn-close-import-modal'),
  btnCancelImport: document.getElementById('btn-cancel-import'),
  btnConfirmImport: document.getElementById('btn-confirm-import'),
  importSummary: document.getElementById('import-summary'),
  importReplaceRadio: document.getElementById('import-mode-replace'),

  // Toast
  toastRegion: document.getElementById('toast-region'),
};

/* ==========================================================================
   Persistence & Helpers
   ========================================================================== */

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const normalized = normalizeBackup(JSON.parse(raw));
    state.logs = normalized.logs;
    state.customExperiments = normalized.customExperiments;
    state.prefs = normalized.prefs;
  } catch (err) {
    console.warn('Failed to parse localStorage state:', err);
  }
}

function saveState() {
  try {
    const payload = {
      version: 1,
      updatedAt: new Date().toISOString(),
      logs: state.logs,
      customExperiments: state.customExperiments,
      prefs: state.prefs,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch (err) {
    console.warn('Failed to save localStorage state:', err);
    showToast('本地存储空间不足，建议先导出 JSON 备份。', 'error');
  }
}

function getAllExperiments() {
  return [...CURATED_EXPERIMENTS, ...state.customExperiments];
}

function getExperimentById(id) {
  return getAllExperiments().find((exp) => exp.id === id) || null;
}

function formatSpecimenCode(exp) {
  if (exp.isCustom) {
    return `LAB ${String(exp.customIndex || 1).padStart(2, '0')}`;
  }
  return `DAY ${String(exp.day).padStart(2, '0')}`;
}

function formatUselessnessStars(count) {
  const n = Math.max(1, Math.min(5, Number(count) || 3));
  return '★'.repeat(n) + '☆'.repeat(5 - n);
}

function formatDateDot(isoString) {
  const d = isoString ? new Date(isoString) : new Date();
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}.${m}.${day}`;
}

function formatDateFilename() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}${m}${day}`;
}

function formatDurationTotal(totalMinutes) {
  if (totalMinutes <= 0) return '0 分钟';
  if (totalMinutes < 60) return `${totalMinutes} 分钟`;
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins === 0 ? `${hrs} 小时` : `${hrs} 小时 ${mins} 分`;
}

function getHappinessDescriptor(score) {
  const found = HAPPINESS_LABELS.find((item) => score <= item.max);
  return found ? found.text : HAPPINESS_LABELS[HAPPINESS_LABELS.length - 1].text;
}

function deterministicRotation(id) {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) % 13;
  }
  return `${hash - 8}deg`;
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function showToast(message, variant = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast-item toast-${variant}`;
  toast.textContent = message;
  dom.toastRegion.appendChild(toast);

  window.setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
    toast.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
    window.setTimeout(() => toast.remove(), 220);
  }, 3200);
}

function isModalOpen() {
  return [dom.experimentModal, dom.customExpModal, dom.importConfirmModal].some((modal) => !modal.hidden);
}

function setPageInactive(inactive) {
  document.querySelectorAll('body > header, body > main, body > footer').forEach((element) => {
    element.inert = inactive;
  });
}

function showModal(modal, focusTarget) {
  setPageInactive(true);
  document.body.classList.add('modal-open');
  modal.hidden = false;
  if (focusTarget) focusTarget.focus();
}

function hideModal(modal) {
  modal.hidden = true;
  if (isModalOpen()) return;
  setPageInactive(false);
  document.body.classList.remove('modal-open');
  if (state.lastFocusedBeforeModal && typeof state.lastFocusedBeforeModal.focus === 'function') {
    state.lastFocusedBeforeModal.focus();
  }
  state.lastFocusedBeforeModal = null;
}

function trapModalFocus(event) {
  if (event.key !== 'Tab') return;
  const modal = [dom.experimentModal, dom.customExpModal, dom.importConfirmModal].find((item) => !item.hidden);
  if (!modal) return;

  const focusable = [...modal.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')]
    .filter((element) => !element.closest('[hidden]') && window.getComputedStyle(element).display !== 'none');
  if (focusable.length === 0) return;

  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

/* ==========================================================================
   Analytics Computation
   ========================================================================== */

function computeStats() {
  const all = getAllExperiments();
  const curatedDone = CURATED_EXPERIMENTS.filter((e) => Boolean(state.logs[e.id]));
  const customDone = state.customExperiments.filter((e) => Boolean(state.logs[e.id]));
  const donePairs = all
    .filter((e) => Boolean(state.logs[e.id]))
    .map((exp) => ({ exp, log: state.logs[exp.id] }))
    .sort((a, b) => new Date(b.log.completedAt) - new Date(a.log.completedAt));

  const totalDone = donePairs.length;
  const avgHappiness =
    totalDone > 0
      ? donePairs.reduce((sum, pair) => sum + (Number(pair.log.happiness) || 0), 0) / totalDone
      : 0;

  const moodCounts = Object.fromEntries(MOOD_STAMPS.map((m) => [m.id, 0]));
  let totalMinutes = 0;

  for (const { exp, log } of donePairs) {
    if (moodCounts[log.mood] !== undefined) {
      moodCounts[log.mood] += 1;
    }
    totalMinutes += DURATION_MINUTES[exp.duration] || 5;
  }

  let topMood = null;
  let topCount = 0;
  for (const mood of MOOD_STAMPS) {
    if (moodCounts[mood.id] > topCount) {
      topCount = moodCounts[mood.id];
      topMood = mood;
    }
  }

  return {
    allCount: all.length,
    curatedDoneCount: curatedDone.length,
    customDoneCount: customDone.length,
    totalDone,
    donePairs,
    avgHappiness,
    moodCounts,
    topMood,
    topMoodCount: topCount,
    totalMinutes,
  };
}

/* ==========================================================================
   Rendering: Hero Stamp Wall & Category Tabs & Experiment Grid
   ========================================================================== */

function renderHeroAndStampWall(stats) {
  const pct = Math.round((stats.curatedDoneCount / 30) * 100);
  dom.heroCompletedCount.textContent = String(stats.curatedDoneCount).padStart(2, '0');
  dom.heroProgressPct.textContent = `${pct}%`;
  dom.heroProgressBar.setAttribute('aria-valuenow', String(stats.curatedDoneCount));
  dom.heroProgressFill.style.width = `${pct}%`;

  if (stats.customDoneCount > 0 || state.customExperiments.length > 0) {
    dom.heroCustomBadge.hidden = false;
    dom.heroCustomBadge.textContent = `+${stats.customDoneCount}/${state.customExperiments.length} 自创`;
  } else {
    dom.heroCustomBadge.hidden = true;
  }

  if (stats.totalDone === 0) {
    dom.heroStatusLine.textContent =
      '实验室已备好 30 枚空白印章格。点击上方按钮，抽今天的第一件无用小事吧。';
  } else if (stats.curatedDoneCount < 30) {
    const remain = 30 - stats.curatedDoneCount;
    dom.heroStatusLine.textContent = `已盖下 ${stats.totalDone} 枚快乐印章，平均快乐指数 ${stats.avgHappiness.toFixed(1)}/10，还有 ${remain} 个策展实验待探索。`;
  } else {
    dom.heroStatusLine.textContent = `太棒了！你已集齐全部 30 天反效率印章（平均快乐 ${stats.avgHappiness.toFixed(1)}/10），可以随时重温或提交新实验。`;
  }

  const fragment = document.createDocumentFragment();
  for (const exp of CURATED_EXPERIMENTS) {
    const log = state.logs[exp.id];
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = log ? 'stamp-cell is-done' : 'stamp-cell';
    cell.id = `stamp-wall-day-${String(exp.day).padStart(2, '0')}`;

    const dayStr = String(exp.day).padStart(2, '0');
    if (log) {
      const mood = MOOD_MAP[log.mood] || MOOD_STAMPS[0];
      cell.style.setProperty('--cell-ink', mood.color);
      cell.style.setProperty('--cell-bg', mood.bg);
      cell.title = `DAY ${dayStr} ${exp.title}（已盖章 · ${mood.label} · ${log.happiness}/10）`;
      cell.setAttribute('aria-label', cell.title);
      cell.innerHTML = `<span class="stamp-cell-mark">${escapeHtml(mood.mark)}</span><span class="stamp-cell-day-mini">${dayStr}</span>`;
    } else {
      cell.title = `DAY ${dayStr} ${exp.title}（待体验）`;
      cell.setAttribute('aria-label', cell.title);
      cell.textContent = dayStr;
    }

    cell.addEventListener('click', () => openExperimentModal(exp.id));
    fragment.appendChild(cell);
  }

  dom.heroStampWall.innerHTML = '';
  dom.heroStampWall.appendChild(fragment);
}

function renderCategoryTabs() {
  const all = getAllExperiments();
  const counts = { all: all.length };
  for (const key of Object.keys(CATEGORIES)) {
    counts[key] = all.filter((e) => e.category === key).length;
  }

  const tabs = [
    { id: 'all', name: '全部实验', color: '#1F2B24', count: counts.all },
    ...Object.values(CATEGORIES).map((c) => ({
      id: c.id,
      name: c.name,
      color: c.color,
      count: counts[c.id] || 0,
    })),
  ];

  const fragment = document.createDocumentFragment();
  for (const tab of tabs) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = `cat-tab-${tab.id}`;
    btn.className = state.filterCategory === tab.id ? 'index-tab is-active' : 'index-tab';
    btn.setAttribute('aria-pressed', String(state.filterCategory === tab.id));
    btn.innerHTML = `
      <span class="tab-dot" style="background-color:${tab.color}" aria-hidden="true"></span>
      <span>${escapeHtml(tab.name)}</span>
      <span class="tab-count">${tab.count}</span>
    `;
    btn.addEventListener('click', () => {
      state.filterCategory = tab.id;
      renderCategoryTabs();
      renderExperimentsGrid();
    });
    fragment.appendChild(btn);
  }

  dom.categoryTabs.innerHTML = '';
  dom.categoryTabs.appendChild(fragment);
}

function renderThemeQuickLinks() {
  const fragment = document.createDocumentFragment();
  for (const category of Object.values(CATEGORIES)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'theme-quick-link';
    button.style.setProperty('--theme-ink', category.color);
    button.style.setProperty('--theme-soft', category.softBg);
    button.innerHTML = `<span class="theme-quick-glyph" aria-hidden="true">${category.glyph}</span><span>${escapeHtml(category.name)}</span><span class="theme-quick-arrow" aria-hidden="true">↗</span>`;
    button.addEventListener('click', () => {
      state.filterCategory = category.id;
      state.filterStatus = 'all';
      state.searchQuery = '';
      dom.searchInput.value = '';
      syncStatusTabsUI();
      renderCategoryTabs();
      renderExperimentsGrid();
      document.getElementById('catalog-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    fragment.appendChild(button);
  }
  dom.themeQuickLinks.replaceChildren(fragment);
}

function syncViewUI() {
  dom.experimentsGrid.classList.toggle('is-list-view', state.viewMode === 'list');
  dom.viewSwitch.querySelectorAll('.view-btn').forEach((button) => {
    const active = button.dataset.view === state.viewMode;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

function getFilteredExperiments() {
  const q = state.searchQuery.trim().toLowerCase();
  const list = getAllExperiments().filter((exp) => {
    if (state.filterCategory !== 'all' && exp.category !== state.filterCategory) {
      return false;
    }
    const isDone = Boolean(state.logs[exp.id]);
    if (state.filterStatus === 'done' && !isDone) return false;
    if (state.filterStatus === 'todo' && isDone) return false;

    if (q) {
      const cat = CATEGORIES[exp.category];
      const log = state.logs[exp.id];
      const haystack = [
        exp.title,
        exp.why,
        exp.prompt,
        exp.duration,
        cat ? cat.name : '',
        formatSpecimenCode(exp),
        log ? log.note : '',
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  if (state.sortMode === 'todo') {
    return list.sort((a, b) => Number(Boolean(state.logs[a.id])) - Number(Boolean(state.logs[b.id])));
  }
  if (state.sortMode === 'happy') {
    return list.sort((a, b) => (Number(state.logs[b.id]?.happiness) || 0) - (Number(state.logs[a.id]?.happiness) || 0));
  }
  return list;
}

function renderExperimentsGrid() {
  const list = getFilteredExperiments();
  dom.resultsCount.textContent = `共 ${list.length} 项`;

  if (list.length === 0) {
    dom.experimentsGrid.innerHTML = '';
    dom.emptyCatalog.hidden = false;
    dom.emptyCatalogTitle.textContent =
      state.filterStatus === 'done'
        ? '这个分类下还没有盖过印章的实验'
        : '没有找到符合条件的实验';
    return;
  }

  dom.emptyCatalog.hidden = true;
  const fragment = document.createDocumentFragment();

  for (const exp of list) {
    const cat = CATEGORIES[exp.category] || CATEGORIES.poetic;
    const log = state.logs[exp.id];
    const mood = log ? MOOD_MAP[log.mood] || MOOD_STAMPS[0] : null;
    const code = formatSpecimenCode(exp);

    const card = document.createElement('article');
    card.id = `card-${exp.id}`;
    card.className = [
      'exp-card',
      log ? 'is-done' : '',
      state.drawnExpId === exp.id ? 'is-highlighted' : '',
    ]
      .filter(Boolean)
      .join(' ');
    card.style.setProperty('--cat-ink', cat.color);
    card.setAttribute('role', 'listitem');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', `${code} ${exp.title}`);

    const stampHtml = log
      ? `<div class="card-ink-stamp" style="--stamp-ink:${mood.color};--stamp-rot:${deterministicRotation(exp.id)}" aria-label="已完成，心情${mood.label}，快乐指数${log.happiness}分">
           <span class="stamp-char">${escapeHtml(mood.label)}</span>
           <span class="stamp-score">${log.happiness}/10</span>
         </div>`
      : '';

    const notePreviewHtml =
      log && log.note && log.note.trim()
        ? `<p class="exp-card-note-preview" style="--stamp-ink:${mood.color}">“${escapeHtml(log.note.trim())}”</p>`
        : `<p class="exp-card-excerpt">${escapeHtml(exp.why)}</p>`;

    card.innerHTML = `
      ${stampHtml}
      <div class="exp-card-top">
        <div class="exp-code-group">
          <span class="exp-day-num ${exp.isCustom ? 'is-custom' : ''}">${escapeHtml(code)}</span>
          <span class="exp-category-tag" style="--cat-ink:${cat.color};--cat-soft:${cat.softBg}">
            <span aria-hidden="true">${cat.glyph}</span>${escapeHtml(cat.name)}
          </span>
        </div>
        <span class="exp-duration">${escapeHtml(exp.duration)}</span>
      </div>
      <h3 class="exp-card-title">${escapeHtml(exp.title)}</h3>
      ${notePreviewHtml}
      <div class="exp-card-footer">
        <span class="exp-useless-meter" title="无用指数 ${exp.uselessness} / 5">
          <span>无用指数</span>
          <span class="exp-stars" aria-hidden="true">${formatUselessnessStars(exp.uselessness)}</span>
        </span>
        <span class="exp-open-cue">${log ? '翻阅手账 →' : '翻开实验 →'}</span>
      </div>
    `;

    card.addEventListener('click', () => openExperimentModal(exp.id));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openExperimentModal(exp.id);
      }
    });

    fragment.appendChild(card);
  }

  dom.experimentsGrid.innerHTML = '';
  dom.experimentsGrid.appendChild(fragment);
}

/* ==========================================================================
   Rendering: Relaxation Report & Mood Bars & Poster Controls
   ========================================================================== */

function renderReport(stats) {
  dom.statDoneCount.textContent = `${stats.curatedDoneCount} / 30`;
  dom.statDoneSub.textContent =
    stats.customDoneCount > 0
      ? `另完成 ${stats.customDoneCount} 项自创实验`
      : stats.totalDone === 0
      ? '等待第一枚印章'
      : `已完成总进度的 ${Math.round((stats.curatedDoneCount / 30) * 100)}%`;

  dom.statAvgHappy.textContent =
    stats.totalDone > 0 ? `${stats.avgHappiness.toFixed(1)}` : '—';

  if (stats.topMood) {
    dom.statTopMood.textContent = stats.topMood.label;
    dom.statTopMood.style.color = stats.topMood.color;
    dom.statTopMoodSub.textContent = `共盖下 ${stats.topMoodCount} 次 · ${stats.topMood.tagline}`;
  } else {
    dom.statTopMood.textContent = '尚未揭晓';
    dom.statTopMood.style.color = '';
    dom.statTopMoodSub.textContent = '完成实验后自动统计';
  }

  dom.statTimeSpent.textContent = formatDurationTotal(stats.totalMinutes);

  // Mood distribution bar chart
  const moodFrag = document.createDocumentFragment();
  for (const mood of MOOD_STAMPS) {
    const count = stats.moodCounts[mood.id] || 0;
    const pct = stats.totalDone > 0 ? Math.round((count / stats.totalDone) * 100) : 0;

    const row = document.createElement('div');
    row.className = 'mood-bar-row';
    row.style.setProperty('--mood-ink', mood.color);
    row.style.setProperty('--mood-bg', mood.bg);
    row.innerHTML = `
      <span class="mood-bar-label">
        <span class="mood-mini-seal">${escapeHtml(mood.mark)}</span>
        <span>${escapeHtml(mood.label)}</span>
      </span>
      <div class="mood-bar-track" aria-hidden="true">
        <div class="mood-bar-fill" style="width:${pct}%"></div>
      </div>
      <span class="mood-bar-val">${count}次 · ${pct}%</span>
    `;
    moodFrag.appendChild(row);
  }
  dom.moodChart.innerHTML = '';
  dom.moodChart.appendChild(moodFrag);

  // Recent field notes list
  dom.notesArchiveCount.textContent = `${stats.totalDone} 条记录`;
  if (stats.donePairs.length === 0) {
    dom.recentNotesList.innerHTML =
      '<p class="recent-notes-empty">还没有盖过印章的田野手账。完成任意一个小实验，你写下的碎片感受就会静静收藏在这里，并同步印到右侧的纪念海报上。</p>';
  } else {
    const notesFrag = document.createDocumentFragment();
    for (const { exp, log } of stats.donePairs.slice(0, 5)) {
      const mood = MOOD_MAP[log.mood] || MOOD_STAMPS[0];
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'recent-note-item';
      const noteText =
        log.note && log.note.trim()
          ? log.note.trim()
          : `盖下了一枚「${mood.label}」印章，记录快乐指数 ${log.happiness}/10。`;
      item.innerHTML = `
        <div class="recent-note-top">
          <span class="recent-note-title">${escapeHtml(formatSpecimenCode(exp))} · ${escapeHtml(exp.title)}</span>
          <span class="recent-note-meta mono-code" style="color:${mood.color}">${escapeHtml(mood.label)} ${log.happiness}/10 · ${formatDateDot(log.completedAt)}</span>
        </div>
        <p class="recent-note-body">${escapeHtml(noteText)}</p>
      `;
      item.addEventListener('click', () => openExperimentModal(exp.id));
      notesFrag.appendChild(item);
    }
    dom.recentNotesList.innerHTML = '';
    dom.recentNotesList.appendChild(notesFrag);
  }

  // Update Poster featured note selector
  const prevSelected = state.prefs.selectedNoteExpId || '';
  dom.posterNoteSelect.innerHTML = '<option value="">自动选取最新手账</option>';
  for (const { exp, log } of stats.donePairs) {
    const opt = document.createElement('option');
    opt.value = exp.id;
    const preview = log.note && log.note.trim() ? `「${log.note.trim().slice(0, 14)}…」` : '（印章存档）';
    opt.textContent = `${formatSpecimenCode(exp)} · ${exp.title.slice(0, 12)} ${preview}`;
    dom.posterNoteSelect.appendChild(opt);
  }
  if (prevSelected && state.logs[prevSelected]) {
    dom.posterNoteSelect.value = prevSelected;
  } else {
    state.prefs.selectedNoteExpId = '';
    dom.posterNoteSelect.value = '';
  }

  renderPosterCanvas(stats);
}

/* ==========================================================================
   Risograph Print Poster Canvas Renderer (1080 × 1520)
   ========================================================================== */

function getActiveManifesto() {
  if (state.prefs.manifestoIndex === 'custom') {
    const custom = (state.prefs.customManifesto || '').trim();
    return custom || MANIFESTOS[0];
  }
  const idx = Number(state.prefs.manifestoIndex) || 0;
  return MANIFESTOS[idx] || MANIFESTOS[0];
}

function wrapTextLines(ctx, text, maxWidth, maxLines = 4) {
  const lines = [];
  const paragraphs = String(text || '').split(/\r?\n/);

  for (const para of paragraphs) {
    let current = '';
    for (const ch of para) {
      const test = current + ch;
      if (ctx.measureText(test).width > maxWidth && current.length > 0) {
        lines.push(current);
        current = ch;
        if (lines.length >= maxLines) break;
      } else {
        current = test;
      }
    }
    if (lines.length >= maxLines) break;
    if (current) lines.push(current);
    if (lines.length >= maxLines) break;
  }

  if (lines.length === maxLines) {
    const joined = paragraphs.join('');
    const rendered = lines.join('');
    if (rendered.length < joined.length) {
      lines[maxLines - 1] = lines[maxLines - 1].slice(0, -1) + '…';
    }
  }
  return lines;
}

function renderPosterCanvas(providedStats) {
  const stats = providedStats || computeStats();
  const canvas = dom.posterCanvas;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const W = 1080;
  const H = 1520;
  const serif = "'Noto Serif SC', 'Songti SC', Georgia, serif";
  const sans = "'Noto Sans SC', -apple-system, sans-serif";
  const mono = "'JetBrains Mono', monospace";

  // 1. Newsprint Cream Base
  ctx.fillStyle = '#F7F4EC';
  ctx.fillRect(0, 0, W, H);

  // Subtle deterministic Risograph paper flecks (fast & crisp)
  ctx.fillStyle = 'rgba(31, 43, 36, 0.032)';
  let seed = 4219;
  for (let i = 0; i < 900; i += 1) {
    seed = (seed * 16807) % 2147483647;
    const x = (seed % W);
    seed = (seed * 16807) % 2147483647;
    const y = (seed % H);
    const sz = (seed % 3 === 0) ? 2 : 1.2;
    ctx.fillRect(x, y, sz, sz);
  }

  // 2. Corner Print Registration Crop Marks
  const M = 48;
  ctx.strokeStyle = 'rgba(31, 43, 36, 0.35)';
  ctx.lineWidth = 1.5;
  const markLen = 18;
  const corners = [
    [M - 12, M - 12],
    [W - M + 12, M - 12],
    [M - 12, H - M + 12],
    [W - M + 12, H - M + 12],
  ];
  for (const [cx, cy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx - markLen / 2, cy);
    ctx.lineTo(cx + markLen / 2, cy);
    ctx.moveTo(cx, cy - markLen / 2);
    ctx.lineTo(cx, cy + markLen / 2);
    ctx.stroke();
  }

  // 3. Outer & Inner Editorial Frame
  ctx.strokeStyle = '#1F2B24';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(M, M, W - M * 2, H - M * 2);
  ctx.strokeStyle = 'rgba(31, 43, 36, 0.22)';
  ctx.lineWidth = 1;
  ctx.strokeRect(M + 8, M + 8, W - (M + 8) * 2, H - (M + 8) * 2);

  const innerX = M + 40;
  const innerW = W - innerX * 2;

  // 4. Masthead Header
  ctx.fillStyle = '#2B6A8E';
  ctx.font = `600 18px ${mono}`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillText('EDITION № 01  ·  ANTI-HUSTLE LIFE LAB  ·  SPECIMEN REPORT', innerX, M + 36);

  ctx.fillStyle = '#1F2B24';
  ctx.font = `900 56px ${serif}`;
  ctx.fillText('反效率生活实验报告', innerX, M + 74);

  const authorName = (state.prefs.author || '无用快乐研究员').trim() || '无用快乐研究员';
  ctx.fillStyle = '#5F6A63';
  ctx.font = `500 22px ${sans}`;
  ctx.fillText(`研究员：${authorName}    ·    印制日期：${formatDateDot()}`, innerX, M + 148);

  // Circular Risograph Seal at top-right
  ctx.save();
  ctx.translate(W - M - 110, M + 114);
  ctx.rotate((-12 * Math.PI) / 180);
  ctx.strokeStyle = '#DC5B42';
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 52, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#DC5B42';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 19px ${serif}`;
  ctx.fillText('无用快乐', 0, -14);
  ctx.font = `600 12px ${mono}`;
  ctx.fillText('CERTIFIED', 0, 6);
  ctx.font = `600 15px ${serif}`;
  ctx.fillText('松弛认证', 0, 26);
  ctx.restore();

  // Horizontal rule under header
  const metricsY = M + 204;
  ctx.strokeStyle = '#1F2B24';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(innerX, metricsY);
  ctx.lineTo(innerX + innerW, metricsY);
  ctx.stroke();

  // 5. Three-Column Metrics Strip
  const colW = innerW / 3;
  const metricsH = 122;
  ctx.fillStyle = '#FCFBF7';
  ctx.fillRect(innerX, metricsY + 1, innerW, metricsH);

  // Vertical separators
  ctx.strokeStyle = 'rgba(31, 43, 36, 0.16)';
  ctx.lineWidth = 1;
  for (let c = 1; c < 3; c += 1) {
    ctx.beginPath();
    ctx.moveTo(innerX + colW * c, metricsY + 14);
    ctx.lineTo(innerX + colW * c, metricsY + metricsH - 14);
    ctx.stroke();
  }

  const metricItems = [
    {
      label: '已完成实验 DAYS',
      value: `${String(stats.curatedDoneCount).padStart(2, '0')} / 30`,
      sub: stats.customDoneCount > 0 ? `含 +${stats.customDoneCount} 项自创实验` : `理直气壮虚度 ${formatDurationTotal(stats.totalMinutes)}`,
      color: '#DC5B42',
      isMono: true,
    },
    {
      label: '平均快乐指数 JOY',
      value: stats.totalDone > 0 ? `${stats.avgHappiness.toFixed(1)} / 10` : '— / 10',
      sub: stats.totalDone > 0 ? '每一次盖章的真实打分' : '等待你的第一次评分',
      color: '#2B6A8E',
      isMono: true,
    },
    {
      label: '高频情绪印章 MOOD',
      value: stats.topMood ? stats.topMood.label : '待盖章',
      sub: stats.topMood ? `出现 ${stats.topMoodCount} 次 · ${stats.topMood.en}` : '5 种油墨情绪待解锁',
      color: stats.topMood ? stats.topMood.color : '#5F6A63',
      isMono: false,
    },
  ];

  metricItems.forEach((item, i) => {
    const cx = innerX + colW * i + 22;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#5F6A63';
    ctx.font = `500 15px ${mono}`;
    ctx.fillText(item.label, cx, metricsY + 18);

    ctx.fillStyle = item.color;
    ctx.font = item.isMono ? `700 36px ${mono}` : `900 36px ${serif}`;
    ctx.fillText(item.value, cx, metricsY + 46);

    ctx.fillStyle = '#5F6A63';
    ctx.font = `400 15px ${sans}`;
    ctx.fillText(item.sub, cx, metricsY + 92);
  });

  // Bottom border of metrics strip
  ctx.strokeStyle = '#1F2B24';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(innerX, metricsY + metricsH);
  ctx.lineTo(innerX + innerW, metricsY + metricsH);
  ctx.stroke();

  // 6. 30-Day Stamp Matrix (6 columns × 5 rows)
  const matrixHeaderY = metricsY + metricsH + 34;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#1F2B24';
  ctx.font = `700 24px ${serif}`;
  ctx.fillText('30 天松弛印章阵列', innerX, matrixHeaderY);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#5F6A63';
  ctx.font = `500 15px ${mono}`;
  ctx.fillText('30-DAY STAMP SPECIMEN GRID', innerX + innerW, matrixHeaderY + 6);

  const gridTop = matrixHeaderY + 42;
  const cols = 6;
  const rows = 5;
  const gap = 14;
  const cellW = (innerW - gap * (cols - 1)) / cols;
  const cellH = 88;

  CURATED_EXPERIMENTS.forEach((exp, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = innerX + col * (cellW + gap);
    const y = gridTop + row * (cellH + gap);
    const log = state.logs[exp.id];
    const dayStr = String(exp.day).padStart(2, '0');

    if (log) {
      const mood = MOOD_MAP[log.mood] || MOOD_STAMPS[0];
      // Tinted riso card
      ctx.fillStyle = mood.bg;
      ctx.fillRect(x, y, cellW, cellH);

      ctx.strokeStyle = mood.color;
      ctx.lineWidth = 2.2;
      ctx.strokeRect(x, y, cellW, cellH);

      // Day number top-left
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = mood.color;
      ctx.font = `600 13px ${mono}`;
      ctx.fillText(`D${dayStr}`, x + 9, y + 8);

      // Score top-right
      ctx.textAlign = 'right';
      ctx.fillText(`${log.happiness}/10`, x + cellW - 9, y + 8);

      // Rotated rubber stamp circle in center-bottom
      ctx.save();
      ctx.translate(x + cellW / 2, y + 54);
      const jitter = (((idx * 7) % 11) - 5) * 0.025;
      ctx.rotate(jitter);
      ctx.strokeStyle = mood.color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 21, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = mood.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `900 20px ${serif}`;
      ctx.fillText(mood.mark, 0, 1);
      ctx.restore();
    } else {
      ctx.fillStyle = '#FCFBF7';
      ctx.fillRect(x, y, cellW, cellH);

      ctx.save();
      ctx.strokeStyle = 'rgba(31, 43, 36, 0.22)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(x, y, cellW, cellH);
      ctx.restore();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(95, 106, 99, 0.55)';
      ctx.font = `500 18px ${mono}`;
      ctx.fillText(dayStr, x + cellW / 2, y + cellH / 2);
    }
  });

  // 7. Featured Personal Field Note Box
  const noteBoxY = gridTop + rows * cellH + (rows - 1) * gap + 34;
  const noteBoxH = 266;

  let featuredPair = null;
  if (state.prefs.selectedNoteExpId && state.logs[state.prefs.selectedNoteExpId]) {
    const exp = getExperimentById(state.prefs.selectedNoteExpId);
    if (exp) featuredPair = { exp, log: state.logs[exp.id] };
  }
  if (!featuredPair && stats.donePairs.length > 0) {
    featuredPair =
      stats.donePairs.find((p) => p.log.note && p.log.note.trim().length > 0) ||
      stats.donePairs[0];
  }

  const accentInk = featuredPair
    ? (MOOD_MAP[featuredPair.log.mood] || MOOD_STAMPS[0]).color
    : '#4B7A58';

  ctx.fillStyle = '#FCFBF7';
  ctx.fillRect(innerX, noteBoxY, innerW, noteBoxH);
  ctx.strokeStyle = 'rgba(31, 43, 36, 0.26)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(innerX, noteBoxY, innerW, noteBoxH);

  // Left thick riso ink edge
  ctx.fillStyle = accentInk;
  ctx.fillRect(innerX, noteBoxY, 8, noteBoxH);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = accentInk;
  ctx.font = `600 15px ${mono}`;
  ctx.fillText('FEATURED FIELD NOTE  ·  精选田野手账', innerX + 30, noteBoxY + 22);

  if (featuredPair) {
    const { exp, log } = featuredPair;
    const mood = MOOD_MAP[log.mood] || MOOD_STAMPS[0];
    ctx.fillStyle = '#1F2B24';
    ctx.font = `700 24px ${serif}`;
    const headerLine = `${formatSpecimenCode(exp)} · ${exp.title}`;
    const trimmedHeader = headerLine.length > 29 ? `${headerLine.slice(0, 28)}…` : headerLine;
    ctx.fillText(trimmedHeader, innerX + 30, noteBoxY + 52);

    ctx.textAlign = 'right';
    ctx.fillStyle = mood.color;
    ctx.font = `600 17px ${mono}`;
    ctx.fillText(`${mood.label} · ${log.happiness}/10`, innerX + innerW - 26, noteBoxY + 56);

    ctx.textAlign = 'left';
    const quoteBody =
      log.note && log.note.trim()
        ? `“${log.note.trim()}”`
        : `“今天认真完成了这件毫无 KPI 的小事，盖下一枚「${mood.label}」印章，给此刻的快乐打 ${log.happiness} 分。”`;
    ctx.fillStyle = '#3C4941';
    ctx.font = `400 22px ${serif}`;
    const lines = wrapTextLines(ctx, quoteBody, innerW - 64, 4);
    lines.forEach((line, idx) => {
      ctx.fillText(line, innerX + 30, noteBoxY + 100 + idx * 34);
    });

    ctx.fillStyle = '#849088';
    ctx.font = `500 15px ${mono}`;
    ctx.fillText(`RECORDED ON ${formatDateDot(log.completedAt)}`, innerX + 30, noteBoxY + noteBoxH - 34);
  } else {
    ctx.fillStyle = '#1F2B24';
    ctx.font = `700 24px ${serif}`;
    ctx.fillText('第 0 天的空白田野手账', innerX + 30, noteBoxY + 54);

    ctx.fillStyle = '#5F6A63';
    ctx.font = `400 22px ${serif}`;
    const placeholderLines = wrapTextLines(
      ctx,
      '“当你完成第一个反效率微实验并盖下印章，你亲手写下的那一刻细节，就会被郑重地印在这张 Risograph 纪念海报上。”',
      innerW - 64,
      3
    );
    placeholderLines.forEach((line, idx) => {
      ctx.fillText(line, innerX + 30, noteBoxY + 104 + idx * 36);
    });
  }

  // 8. Manifesto & Bottom Colophon
  const manifestoY = noteBoxY + noteBoxH + 34;
  ctx.strokeStyle = 'rgba(31, 43, 36, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(innerX, manifestoY);
  ctx.lineTo(innerX + innerW, manifestoY);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#DC5B42';
  ctx.font = `600 14px ${mono}`;
  ctx.fillText('ANTI-HUSTLE MANIFESTO · 反效率宣言', innerX, manifestoY + 20);

  const manifestoText = `「${getActiveManifesto()}」`;
  ctx.fillStyle = '#1F2B24';
  ctx.font = `700 25px ${serif}`;
  const mLines = wrapTextLines(ctx, manifestoText, innerW, 2);
  mLines.forEach((line, idx) => {
    ctx.fillText(line, innerX, manifestoY + 50 + idx * 36);
  });

  // Colophon bar at bottom
  const footerY = H - M - 40;
  ctx.fillStyle = '#5F6A63';
  ctx.font = `500 14px ${mono}`;
  ctx.textAlign = 'left';
  ctx.fillText('无用快乐实验室 · ANTI-HUSTLE LIFE LAB', innerX, footerY);
  ctx.textAlign = 'right';
  ctx.fillText('ZERO KPI · 100% UNHURRIED JOY', innerX + innerW, footerY);
}

function downloadPosterPng() {
  renderPosterCanvas();
  try {
    const dataUrl = dom.posterCanvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `anti-hustle-report-${formatDateFilename()}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    showToast('Risograph 纪念海报已导出为高清 PNG！');
  } catch (err) {
    console.error('Poster export error:', err);
    showToast('海报导出失败，请重试。', 'error');
  }
}

/* ==========================================================================
   Random Draw Feature (Interactive Shuffle + Locate & Open)
   ========================================================================== */

function cancelPendingDraw() {
  window.clearTimeout(state.drawAnimationTimer);
  window.clearTimeout(state.drawOpenTimer);
  state.drawAnimationTimer = null;
  state.drawOpenTimer = null;
  state.isDrawing = false;
  dom.drawTicket.classList.remove('is-shuffling');
  dom.btnDrawOpen.disabled = true;
}

function startRandomDraw() {
  if (state.isDrawing) return;
  cancelPendingDraw();

  const all = getAllExperiments();
  const uncompleted = all.filter((exp) => !state.logs[exp.id]);
  const isReplay = uncompleted.length === 0;
  const pool = isReplay ? all : uncompleted;

  if (pool.length === 0) return;

  // Avoid immediately repeating the exact same drawn experiment when pool has > 1
  const candidates =
    pool.length > 1 && state.drawnExpId
      ? pool.filter((e) => e.id !== state.drawnExpId)
      : pool;
  const chosen = candidates[Math.floor(Math.random() * candidates.length)];

  state.isDrawing = true;
  dom.drawStage.hidden = false;
  dom.drawTicket.classList.add('is-shuffling');
  dom.btnDrawOpen.disabled = true;
  dom.drawKicker.textContent = isReplay
    ? 'ALL 30 COMPLETED · 正在为你重温一枚快乐旧梦…'
    : 'TODAY’S USELESS DRAW · 正在翻找一个未完成的无用实验…';

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finalizeDraw = () => {
    state.isDrawing = false;
    state.drawnExpId = chosen.id;
    dom.drawTicket.classList.remove('is-shuffling');
    dom.btnDrawOpen.disabled = false;

    const cat = CATEGORIES[chosen.category] || CATEGORIES.poetic;
    dom.drawKicker.textContent = isReplay
      ? 'REPLAY EDITION · 全部已完成！为你抽中重温实验'
      : 'TODAY’S USELESS DRAW · 今日无用实验已揭晓';
    dom.drawDayCode.textContent = formatSpecimenCode(chosen);
    dom.drawResultTitle.textContent = chosen.title;
    dom.drawResultMeta.textContent = `${cat.name} · 预计耗时 ${chosen.duration} · 无用指数 ${formatUselessnessStars(chosen.uselessness)}`;

    // Ensure the chosen card is visible in catalog so we can locate & highlight it
    const matchesCurrentFilter = getFilteredExperiments().some((e) => e.id === chosen.id);
    if (!matchesCurrentFilter) {
      state.filterCategory = 'all';
      state.filterStatus = 'all';
      state.searchQuery = '';
      dom.searchInput.value = '';
      syncStatusTabsUI();
      renderCategoryTabs();
    }
    renderExperimentsGrid();

    const targetCard = document.getElementById(`card-${chosen.id}`);
    if (targetCard) {
      targetCard.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'center' });
    }

    // Open the Field Notebook modal directly after a short beat to savor the reveal
    state.drawOpenTimer = window.setTimeout(() => {
      state.drawOpenTimer = null;
      if (state.drawnExpId === chosen.id && !dom.drawStage.hidden) {
        openExperimentModal(chosen.id);
      }
    }, prefersReduced ? 80 : 480);
  };

  if (prefersReduced) {
    finalizeDraw();
    return;
  }

  dom.drawStage.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  const totalTicks = 12;
  let tick = 0;
  const stepDelay = (t) => 45 + t * 14;

  function runTick() {
    const sample = pool[Math.floor(Math.random() * pool.length)];
    dom.drawDayCode.textContent = formatSpecimenCode(sample);
    dom.drawResultTitle.textContent = sample.title;
    dom.drawResultMeta.textContent = `${(CATEGORIES[sample.category] || CATEGORIES.poetic).name} · ${sample.duration}`;
    tick += 1;
    if (tick < totalTicks) {
      state.drawAnimationTimer = window.setTimeout(runTick, stepDelay(tick));
    } else {
      finalizeDraw();
    }
  }

  runTick();
}

/* ==========================================================================
   Modal 1: Immersive Field Notebook Modal
   ========================================================================== */

function clearPendingConfirm() {
  if (state.pendingConfirmTimer) {
    window.clearTimeout(state.pendingConfirmTimer);
    state.pendingConfirmTimer = null;
  }
  state.pendingConfirmAction = null;
  dom.btnUnstamp.textContent = '撤销盖章';
  dom.btnDeleteCustom.textContent = '删除此自创实验';
}

function renderMoodStampOptions(selectedMoodId) {
  const frag = document.createDocumentFragment();
  for (const mood of MOOD_STAMPS) {
    const label = document.createElement('label');
    label.className = 'mood-option';
    label.style.setProperty('--mood-ink', mood.color);
    label.style.setProperty('--mood-bg', mood.bg);
    label.title = mood.tagline;

    const checked = mood.id === selectedMoodId ? 'checked' : '';
    label.innerHTML = `
      <input type="radio" name="mood-stamp" value="${mood.id}" id="mood-radio-${mood.id}" ${checked} />
      <span class="mood-option-card">
        <span class="mood-seal-glyph">${escapeHtml(mood.mark)}</span>
        <span class="mood-seal-name">${escapeHtml(mood.label)}</span>
      </span>
    `;
    frag.appendChild(label);
  }
  dom.moodStampGroup.innerHTML = '';
  dom.moodStampGroup.appendChild(frag);
}

function updateHappinessReadout(val) {
  const score = Number(val) || 8;
  dom.happinessValue.textContent = String(score);
  dom.happinessDesc.textContent = getHappinessDescriptor(score);
}

function updateModalStampSeal(log, animate = false) {
  if (!log) {
    dom.modalStampSeal.hidden = true;
    dom.modalStampSeal.classList.remove('is-animating');
    return;
  }
  const mood = MOOD_MAP[log.mood] || MOOD_STAMPS[0];
  dom.modalStampSeal.hidden = false;
  dom.modalStampSeal.style.setProperty('--seal-ink', mood.color);
  dom.stampSealMood.textContent = mood.label;
  dom.stampSealScore.textContent = `${log.happiness}/10`;
  dom.stampSealDate.textContent = formatDateDot(log.completedAt);

  if (animate) {
    dom.modalStampSeal.classList.remove('is-animating');
    void dom.modalStampSeal.offsetWidth; // trigger reflow for replay
    dom.modalStampSeal.classList.add('is-animating');
  }
}

function openExperimentModal(expId) {
  const exp = getExperimentById(expId);
  if (!exp) return;

  clearPendingConfirm();
  state.activeExpId = exp.id;
  state.lastFocusedBeforeModal = document.activeElement;

  const cat = CATEGORIES[exp.category] || CATEGORIES.poetic;
  const existingLog = state.logs[exp.id] || null;

  dom.modalDayTag.textContent = formatSpecimenCode(exp);
  dom.modalCategoryChip.textContent = `${cat.glyph} ${cat.name}`;
  dom.modalCategoryChip.style.setProperty('--cat-ink', cat.color);
  dom.modalCategoryChip.style.setProperty('--cat-soft', cat.softBg);
  dom.modalDurationTag.textContent = `预计耗时 ${exp.duration}`;

  dom.modalExpTitle.textContent = exp.title;
  dom.modalUselessnessStars.textContent = formatUselessnessStars(exp.uselessness);
  dom.modalUselessnessStars.setAttribute('aria-label', `无用指数 ${exp.uselessness} 星（满分 5 星）`);
  dom.modalUselessnessText.textContent = USELESSNESS_TEXT[exp.uselessness] || USELESSNESS_TEXT[4];

  dom.modalStepsList.innerHTML = '';
  for (const step of exp.steps) {
    const li = document.createElement('li');
    li.textContent = step;
    dom.modalStepsList.appendChild(li);
  }

  dom.modalWhyText.textContent = exp.why;
  dom.modalPromptText.textContent = exp.prompt;

  // Populate notebook form
  dom.noteTextarea.value = existingLog ? existingLog.note || '' : '';
  dom.noteTextarea.placeholder = exp.prompt || '写下你刚注意到的细节、画面、或一个没来由的笑点…';
  dom.noteCharCount.textContent = `${dom.noteTextarea.value.length} / 500`;

  const selectedMood = existingLog ? existingLog.mood : MOOD_STAMPS[0].id;
  renderMoodStampOptions(selectedMood);

  const happyVal = existingLog ? existingLog.happiness : 8;
  dom.happinessRange.value = String(happyVal);
  updateHappinessReadout(happyVal);

  updateModalStampSeal(existingLog, false);
  dom.btnSaveStampText.textContent = existingLog ? '更新手账并重新盖章' : '盖章完成实验';
  dom.btnUnstamp.hidden = !existingLog;
  dom.btnDeleteCustom.hidden = !exp.isCustom;

  showModal(dom.experimentModal, dom.btnCloseExpModal);
}

function closeExperimentModal() {
  clearPendingConfirm();
  state.activeExpId = null;
  hideModal(dom.experimentModal);
}

function handleStampSubmit(e) {
  e.preventDefault();
  if (!state.activeExpId) return;

  const exp = getExperimentById(state.activeExpId);
  if (!exp) return;

  const checkedMood = dom.moodStampGroup.querySelector('input[name="mood-stamp"]:checked');
  const moodId = checkedMood ? checkedMood.value : MOOD_STAMPS[0].id;
  const happiness = Math.max(1, Math.min(10, Number(dom.happinessRange.value) || 8));
  const note = dom.noteTextarea.value.trim();

  const wasAlreadyDone = Boolean(state.logs[exp.id]);
  const entry = {
    completedAt: wasAlreadyDone ? state.logs[exp.id].completedAt : new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    mood: moodId,
    happiness,
    note,
  };

  state.logs[exp.id] = entry;
  saveState();

  updateModalStampSeal(entry, true);
  dom.btnSaveStampText.textContent = '更新手账并重新盖章';
  dom.btnUnstamp.hidden = false;

  renderAll();
  const mood = MOOD_MAP[moodId] || MOOD_STAMPS[0];
  showToast(
    wasAlreadyDone
      ? `已更新 ${formatSpecimenCode(exp)} 的田野手账（${mood.label} · ${happiness}/10）`
      : `咚！已为 ${formatSpecimenCode(exp)} 盖下「${mood.label}」印章`
  );
}

function handleUnstampClick() {
  if (!state.activeExpId || !state.logs[state.activeExpId]) return;

  if (state.pendingConfirmAction !== 'unstamp') {
    clearPendingConfirm();
    state.pendingConfirmAction = 'unstamp';
    dom.btnUnstamp.textContent = '再点一次确认撤销';
    state.pendingConfirmTimer = window.setTimeout(clearPendingConfirm, 4000);
    return;
  }

  const exp = getExperimentById(state.activeExpId);
  delete state.logs[state.activeExpId];
  saveState();
  clearPendingConfirm();
  updateModalStampSeal(null, false);
  dom.btnSaveStampText.textContent = '盖章完成实验';
  dom.btnUnstamp.hidden = true;
  renderAll();
  showToast(`已撤销 ${exp ? formatSpecimenCode(exp) : '该实验'} 的盖章记录。`);
}

function handleDeleteCustomClick() {
  if (!state.activeExpId) return;
  const exp = getExperimentById(state.activeExpId);
  if (!exp || !exp.isCustom) return;

  if (state.pendingConfirmAction !== 'deleteCustom') {
    clearPendingConfirm();
    state.pendingConfirmAction = 'deleteCustom';
    dom.btnDeleteCustom.textContent = '再点一次确认删除';
    state.pendingConfirmTimer = window.setTimeout(clearPendingConfirm, 4000);
    return;
  }

  state.customExperiments = state.customExperiments.filter((item) => item.id !== exp.id);
  delete state.logs[exp.id];
  if (state.drawnExpId === exp.id) state.drawnExpId = null;
  saveState();
  closeExperimentModal();
  renderAll();
  showToast(`已从实验室移除自创实验「${exp.title}」。`);
}

/* ==========================================================================
   Modal 2: Submit Custom Experiment
   ========================================================================== */

function renderCustomUselessnessPicker() {
  const frag = document.createDocumentFragment();
  for (let i = 1; i <= 5; i += 1) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = `custom-star-${i}`;
    btn.className = i === state.customUselessness ? 'star-pick-btn is-selected' : 'star-pick-btn';
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(i === state.customUselessness));
    btn.textContent = `${'★'.repeat(i)} ${i}星`;
    btn.tabIndex = i === state.customUselessness ? 0 : -1;
    btn.addEventListener('click', () => {
      state.customUselessness = i;
      renderCustomUselessnessPicker();
      document.getElementById(`custom-star-${i}`).focus();
    });
    btn.addEventListener('keydown', (event) => {
      const direction = ['ArrowRight', 'ArrowDown'].includes(event.key)
        ? 1
        : ['ArrowLeft', 'ArrowUp'].includes(event.key)
        ? -1
        : 0;
      if (!direction) return;
      event.preventDefault();
      state.customUselessness = ((i - 1 + direction + 5) % 5) + 1;
      renderCustomUselessnessPicker();
      document.getElementById(`custom-star-${state.customUselessness}`).focus();
    });
    frag.appendChild(btn);
  }
  dom.customUselessnessPicker.innerHTML = '';
  dom.customUselessnessPicker.appendChild(frag);
}

function openCustomModal() {
  state.lastFocusedBeforeModal = document.activeElement;
  dom.customExpForm.reset();
  state.customUselessness = 4;
  renderCustomUselessnessPicker();
  showModal(dom.customExpModal, dom.customTitleInput);
}

function closeCustomModal() {
  hideModal(dom.customExpModal);
}

function handleCustomExpSubmit(e) {
  e.preventDefault();
  const title = dom.customTitleInput.value.trim();
  const category = dom.customCategorySelect.value;
  const duration = dom.customDurationSelect.value;
  const rawSteps = dom.customStepsInput.value
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*\d+[.、)\s]+/, '').trim())
    .filter(Boolean);

  if (!title) {
    showToast('请先给你的无用实验起一个标题。', 'error');
    dom.customTitleInput.focus();
    return;
  }
  if (rawSteps.length === 0) {
    showToast('请至少写下一步具体玩法哦。', 'error');
    dom.customStepsInput.focus();
    return;
  }

  const nextIndex =
    state.customExperiments.reduce((max, item) => Math.max(max, Number(item.customIndex) || 0), 0) +
    1;

  const newExp = {
    id: `custom-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    isCustom: true,
    customIndex: nextIndex,
    title,
    category: CATEGORIES[category] ? category : 'poetic',
    duration: DURATION_OPTIONS.includes(duration) ? duration : '5 分钟',
    uselessness: state.customUselessness,
    steps: rawSteps.slice(0, 6),
    why:
      dom.customWhyInput.value.trim() ||
      '这是你自己发掘的独家反效率小实验——不必向任何人解释它的意义，开心就是全部理由。',
    prompt:
      dom.customPromptInput.value.trim() || '完成这个自创小实验后，此刻你脑海里留下的第一个画面是什么？',
  };

  state.customExperiments.push(newExp);
  saveState();
  closeCustomModal();

  // Switch filter to show the new experiment cleanly
  state.filterCategory = 'all';
  state.filterStatus = 'all';
  state.searchQuery = '';
  dom.searchInput.value = '';
  syncStatusTabsUI();
  renderAll();

  showToast(`已收录自创实验 ${formatSpecimenCode(newExp)}「${newExp.title}」`);
  openExperimentModal(newExp.id);
}

/* ==========================================================================
   Data Backup: Export & Import JSON
   ========================================================================== */

function exportNotebookJson() {
  const payload = {
    app: 'anti-hustle-life-lab',
    version: 1,
    exportedAt: new Date().toISOString(),
    logs: state.logs,
    customExperiments: state.customExperiments,
    prefs: state.prefs,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `anti-hustle-lab-backup-${formatDateFilename()}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast('手账数据已导出为 JSON 备份文件。');
}

function handleImportJsonFile(e) {
  const file = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const normalized = normalizeBackup(JSON.parse(String(reader.result || '')));
      state.pendingImport = normalized;
      const logCount = Object.keys(normalized.logs).length;
      dom.importSummary.textContent = `检测到 ${logCount} 条打卡印章与 ${normalized.customExperiments.length} 项自创实验。合并会保留现有数据，同编号记录以备份为准；替换会覆盖当前手账。`;
      dom.importReplaceRadio.checked = false;
      state.lastFocusedBeforeModal = document.activeElement;
      showModal(dom.importConfirmModal, dom.btnCloseImportModal);
    } catch (err) {
      console.error('Import JSON failed:', err);
      showToast('导入失败：文件不是有效的无用快乐实验室 JSON 备份。', 'error');
    }
  };
  reader.onerror = () => showToast('读取备份文件失败，请重试。', 'error');
  reader.readAsText(file, 'utf-8');
}

function closeImportModal() {
  state.pendingImport = null;
  hideModal(dom.importConfirmModal);
}

function confirmImport() {
  const incoming = state.pendingImport;
  if (!incoming) return;

  if (dom.importReplaceRadio.checked) {
    state.logs = incoming.logs;
    state.customExperiments = incoming.customExperiments;
    state.prefs = incoming.prefs;
  } else {
    state.logs = { ...state.logs, ...incoming.logs };
    const customById = new Map(state.customExperiments.map((item) => [item.id, item]));
    incoming.customExperiments.forEach((item) => customById.set(item.id, item));
    state.customExperiments = [...customById.values()];
    state.prefs = { ...state.prefs, ...incoming.prefs };
  }

  saveState();
  closeImportModal();
  syncPosterControlsFromPrefs();
  renderAll();
  showToast('手账备份已恢复，印章墙和松弛报告已同步更新。');
}

/* ==========================================================================
   Initialization & Event Wiring
   ========================================================================== */

function syncStatusTabsUI() {
  const buttons = dom.statusFilterGroup.querySelectorAll('.status-tab');
  buttons.forEach((btn) => {
    const active = btn.dataset.status === state.filterStatus;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

function syncPosterControlsFromPrefs() {
  dom.posterAuthorInput.value = state.prefs.author || '无用快乐研究员';
  dom.posterManifestoSelect.value = String(state.prefs.manifestoIndex ?? 0);
  dom.posterManifestoCustom.value = state.prefs.customManifesto || '';
  dom.customManifestoWrap.hidden = state.prefs.manifestoIndex !== 'custom';
}

function populateStaticSelects() {
  // Custom experiment categories
  dom.customCategorySelect.innerHTML = '';
  for (const cat of Object.values(CATEGORIES)) {
    const opt = document.createElement('option');
    opt.value = cat.id;
    opt.textContent = `${cat.glyph} ${cat.name}`;
    dom.customCategorySelect.appendChild(opt);
  }

  // Poster manifestos
  dom.posterManifestoSelect.innerHTML = '';
  MANIFESTOS.forEach((text, idx) => {
    const opt = document.createElement('option');
    opt.value = String(idx);
    opt.textContent = text;
    dom.posterManifestoSelect.appendChild(opt);
  });
  const customOpt = document.createElement('option');
  customOpt.value = 'custom';
  customOpt.textContent = '✎ 自定义一句我的反效率宣言…';
  dom.posterManifestoSelect.appendChild(customOpt);
}

function renderAll() {
  const stats = computeStats();
  renderHeroAndStampWall(stats);
  renderCategoryTabs();
  renderThemeQuickLinks();
  syncViewUI();
  renderExperimentsGrid();
  renderReport(stats);
}

function schedulePosterRender() {
  window.clearTimeout(state.posterRenderTimer);
  state.posterRenderTimer = window.setTimeout(() => {
    state.posterRenderTimer = null;
    renderPosterCanvas();
  }, 120);
}

function bindEvents() {
  // Random draw buttons
  dom.btnDrawRandom.addEventListener('click', startRandomDraw);
  dom.btnMobileDraw.addEventListener('click', () => {
    document.getElementById('top').scrollIntoView({ behavior: 'smooth' });
    startRandomDraw();
  });
  dom.btnThemeSurprise.addEventListener('click', startRandomDraw);
  dom.btnDrawAgain.addEventListener('click', startRandomDraw);
  dom.btnDrawOpen.addEventListener('click', () => {
    if (state.drawnExpId) openExperimentModal(state.drawnExpId);
  });
  dom.btnDrawClose.addEventListener('click', () => {
    cancelPendingDraw();
    dom.drawStage.hidden = true;
  });

  // Status filter buttons
  dom.statusFilterGroup.addEventListener('click', (e) => {
    const btn = e.target.closest('.status-tab');
    if (!btn) return;
    state.filterStatus = btn.dataset.status || 'all';
    syncStatusTabsUI();
    renderExperimentsGrid();
  });

  // Search, sort, and view controls
  dom.searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderExperimentsGrid();
  });

  dom.sortSelect.addEventListener('change', (e) => {
    state.sortMode = e.target.value;
    renderExperimentsGrid();
  });

  dom.viewSwitch.addEventListener('click', (e) => {
    const button = e.target.closest('.view-btn');
    if (!button) return;
    state.viewMode = button.dataset.view === 'list' ? 'list' : 'grid';
    syncViewUI();
  });

  dom.btnResetFilters.addEventListener('click', () => {
    state.filterCategory = 'all';
    state.filterStatus = 'all';
    state.searchQuery = '';
    dom.searchInput.value = '';
    syncStatusTabsUI();
    renderCategoryTabs();
    renderExperimentsGrid();
  });

  // Open custom modal buttons
  dom.btnOpenCustomModal.addEventListener('click', openCustomModal);
  dom.btnHeaderCustom.addEventListener('click', openCustomModal);
  dom.btnCloseCustomModal.addEventListener('click', closeCustomModal);
  dom.btnCancelCustom.addEventListener('click', closeCustomModal);
  dom.customExpForm.addEventListener('submit', handleCustomExpSubmit);

  // Experiment modal events
  dom.btnCloseExpModal.addEventListener('click', closeExperimentModal);
  dom.notebookForm.addEventListener('submit', handleStampSubmit);
  dom.btnUnstamp.addEventListener('click', handleUnstampClick);
  dom.btnDeleteCustom.addEventListener('click', handleDeleteCustomClick);

  dom.noteTextarea.addEventListener('input', () => {
    dom.noteCharCount.textContent = `${dom.noteTextarea.value.length} / 500`;
  });

  dom.happinessRange.addEventListener('input', (e) => {
    updateHappinessReadout(e.target.value);
  });

  // Close modals on backdrop click or Escape key
  dom.experimentModal.addEventListener('click', (e) => {
    if (e.target === dom.experimentModal) closeExperimentModal();
  });
  dom.customExpModal.addEventListener('click', (e) => {
    if (e.target === dom.customExpModal) closeCustomModal();
  });
  document.addEventListener('keydown', (e) => {
    trapModalFocus(e);
    if (e.key !== 'Escape') return;
    if (!dom.experimentModal.hidden) closeExperimentModal();
    else if (!dom.customExpModal.hidden) closeCustomModal();
    else if (!dom.importConfirmModal.hidden) closeImportModal();
  });

  // Safe backup restore events
  dom.btnCloseImportModal.addEventListener('click', closeImportModal);
  dom.btnCancelImport.addEventListener('click', closeImportModal);
  dom.btnConfirmImport.addEventListener('click', confirmImport);
  dom.importConfirmModal.addEventListener('click', (e) => {
    if (e.target === dom.importConfirmModal) closeImportModal();
  });

  // Poster Studio controls
  dom.posterAuthorInput.addEventListener('input', (e) => {
    state.prefs.author = e.target.value;
    saveState();
    schedulePosterRender();
  });

  dom.posterNoteSelect.addEventListener('change', (e) => {
    state.prefs.selectedNoteExpId = e.target.value;
    saveState();
    schedulePosterRender();
  });

  dom.posterManifestoSelect.addEventListener('change', (e) => {
    const val = e.target.value;
    state.prefs.manifestoIndex = val === 'custom' ? 'custom' : Number(val);
    dom.customManifestoWrap.hidden = val !== 'custom';
    saveState();
    schedulePosterRender();
  });

  dom.posterManifestoCustom.addEventListener('input', (e) => {
    state.prefs.customManifesto = e.target.value;
    saveState();
    schedulePosterRender();
  });

  dom.btnRefreshPoster.addEventListener('click', () => {
    renderPosterCanvas();
    showToast('已重新印制纪念海报预览。');
  });
  dom.btnDownloadPoster.addEventListener('click', downloadPosterPng);

  // Backup JSON export & import
  dom.btnExportJson.addEventListener('click', exportNotebookJson);
  dom.btnImportJson.addEventListener('click', () => dom.importFileInput.click());
  dom.importFileInput.addEventListener('change', handleImportJsonFile);
}

function init() {
  loadState();
  populateStaticSelects();
  syncPosterControlsFromPrefs();
  syncStatusTabsUI();
  bindEvents();
  renderAll();

  // Re-render poster once Google Fonts finish loading so Canvas serif/mono typography is sharp
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      renderPosterCanvas();
    });
  }
}

init();
