import { openDialog, wireDialog } from './modal';
import { resolveTheme, toggleTheme, type ThemeMode } from './theme';

const BASE = import.meta.env.BASE_URL;

const rooms = [
  { href: `${BASE}`, label: '今日', page: 'home', hint: '一件小事' },
  { href: `${BASE}experiments.html`, label: '馆藏', page: 'experiments', hint: '全部实验' },
  { href: `${BASE}journal.html`, label: '手账', page: 'journal', hint: '写下的话' },
  { href: `${BASE}stamps.html`, label: '印章', page: 'stamps', hint: '每天一格' },
  { href: `${BASE}report.html`, label: '洞察', page: 'report', hint: '只看统计' },
];

const studio = [
  { href: `${BASE}studio.html`, label: '工坊', page: 'studio' },
  { href: `${BASE}poster.html`, label: '印册', page: 'poster' },
  { href: `${BASE}data.html`, label: '档案', page: 'data' },
];

function navLink(item: { href: string; label: string; page: string; hint?: string }, page: string): string {
  const current = item.page === page ? ' aria-current="page"' : '';
  return `<a href="${item.href}"${current}><span>${item.label}</span>${item.hint ? `<small>${item.hint}</small>` : ''}</a>`;
}

function themeLabel(mode: ThemeMode): string {
  return mode === 'dark' ? '切回暖纸' : '夜间暖灯';
}

export function openShortcutsDialog(): void {
  if (document.getElementById('shortcuts-dialog')) return;
  const dialog = document.createElement('dialog');
  dialog.id = 'shortcuts-dialog';
  dialog.innerHTML = `
    <div class="dialog-head"><h2>键盘快捷键</h2><button class="icon-btn" type="button" data-close aria-label="关闭">✕</button></div>
    <div class="dialog-body">
      <dl class="shortcut-list">
        <div><dt><kbd>/</kbd></dt><dd>聚焦馆藏或手账搜索框</dd></div>
        <div><dt><kbd>Esc</kbd></dt><dd>清空搜索词、收起菜单或关闭弹窗</dd></div>
        <div><dt><kbd>←</kbd> <kbd>→</kbd></dt><dd>馆藏/手账/工坊翻页；印章日历换月；实验页切相邻一件</dd></div>
        <div><dt><kbd>R</kbd></dt><dd>今日页快速换一件实验</dd></div>
        <div><dt><kbd>T</kbd></dt><dd>印章日历一键回到本月</dd></div>
        <div><dt><kbd>⌘/Ctrl</kbd> + <kbd>Enter</kbd></dt><dd>实验页快速提交并盖章</dd></div>
        <div><dt><kbd>?</kbd></dt><dd>打开或查看本快捷键清单</dd></div>
      </dl>
    </div>`;
  document.body.appendChild(dialog);
  wireDialog(dialog);
  dialog.querySelector('[data-close]')!.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  openDialog(dialog);
}

export function renderShell(): void {
  const page = document.body.dataset.page || 'home';
  const currentTheme = resolveTheme();
  const header = document.querySelector('[data-site-header]');
  if (header) {
    header.innerHTML = `
      <div class="topbar">
        <a class="brand" href="${BASE}" aria-label="无用快乐实验室，回到今日">
          <span class="brand-mark" aria-hidden="true">闲</span>
          <span><strong>无用快乐</strong><small>ANTI-HUSTLE</small></span>
        </a>
        <div class="topbar-actions">
          <button class="theme-toggle" type="button" data-theme-toggle aria-pressed="${currentTheme === 'dark'}" aria-label="切换日间暖纸与夜间暖灯">${currentTheme === 'dark' ? '☀' : '☾'}</button>
          <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="side-panel">菜单</button>
        </div>
      </div>
      <div class="side-panel" id="side-panel">
        <p class="side-label">房间</p>
        <nav class="side-nav" aria-label="主导航">${rooms.map((item) => navLink(item, page)).join('')}</nav>
        <p class="side-label">工作室</p>
        <nav class="side-nav" aria-label="工作室">${studio.map((item) => navLink(item, page)).join('')}</nav>
        <div class="side-foot">
          <button class="side-theme-btn" type="button" data-theme-toggle aria-pressed="${currentTheme === 'dark'}">${themeLabel(currentTheme)}</button>
          <a class="btn btn-primary side-cta" href="${BASE}new.html">写一个实验</a>
        </div>
      </div>`;
    const toggle = header.querySelector<HTMLButtonElement>('.menu-toggle');
    toggle?.addEventListener('click', () => {
      const open = !header.classList.contains('is-open');
      header.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
    });
    header.querySelectorAll('a').forEach((anchor) => {
      anchor.addEventListener('click', () => {
        header.classList.remove('is-open');
        toggle?.setAttribute('aria-expanded', 'false');
      });
    });
    const syncThemeButtons = (mode: ThemeMode): void => {
      header.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(mode === 'dark'));
        if (btn.classList.contains('side-theme-btn')) btn.textContent = themeLabel(mode);
        else btn.textContent = mode === 'dark' ? '☀' : '☾';
      });
    };
    header.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = toggleTheme();
        syncThemeButtons(next);
        toast(next === 'dark' ? '已点亮夜间暖灯。' : '已切回日间暖纸。', 'info');
      });
    });
    const closeMenu = (): void => {
      if (!header.classList.contains('is-open')) return;
      header.classList.remove('is-open');
      toggle?.setAttribute('aria-expanded', 'false');
    };
    window.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeMenu();
    });
    document.addEventListener('click', (event) => {
      if (!header.contains(event.target as Node)) closeMenu();
    });
  }

  const footer = document.querySelector('[data-site-footer]');
  if (footer) {
    footer.innerHTML = `<div class="footer-bar"><p>不生产什么，也很好。</p><p>记录只留在这台浏览器里 · <button class="footer-link" type="button" id="open-shortcuts">快捷键 ?</button></p></div>`;
    footer.querySelector('#open-shortcuts')?.addEventListener('click', openShortcutsDialog);
  }

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key !== '?') return;
    if (document.querySelector('dialog[open]')) return;
    const target = event.target;
    if (target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable="true"]')) return;
    event.preventDefault();
    openShortcutsDialog();
  });

  const dock = document.querySelector('[data-mobile-dock]');
  if (dock) {
    const dockIcons: Record<string, string> = {
      home: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>',
      experiments: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
      stamps: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>',
      journal: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    };
    const dockOrder = ['home', 'experiments', 'stamps', 'journal'];
    dock.innerHTML = dockOrder
      .map((id) => rooms.find((item) => item.page === id))
      .filter((item): item is (typeof rooms)[number] => Boolean(item))
      .map((item) => `<a href="${item.href}" ${item.page === page ? 'aria-current="page"' : ''}>${dockIcons[item.page] || ''}<span>${item.label}</span></a>`)
      .join('');
  }
}

export function scrollContent(): void {
  window.scrollTo(0, 0);
  document.getElementById('main')?.focus({ preventScroll: true });
}

const FLASH_TOAST_KEY = 'anti_hustle_flash_toast';

export type ToastVariant = 'success' | 'error' | 'info';

export function toast(message: string, variant: ToastVariant = 'success'): void {
  let region = document.getElementById('toast-region');
  if (!region) {
    region = document.createElement('div');
    region.id = 'toast-region';
    region.className = 'toast-region';
    region.setAttribute('role', 'status');
    region.setAttribute('aria-live', 'polite');
    document.body.appendChild(region);
  }
  const item = document.createElement('div');
  item.className = `toast toast-${variant}`;
  item.textContent = message;
  region.appendChild(item);
  window.setTimeout(() => {
    item.classList.add('is-leaving');
    window.setTimeout(() => item.remove(), 220);
  }, 4200);
}

export function flashToast(message: string, variant: ToastVariant = 'success'): void {
  try {
    sessionStorage.setItem(FLASH_TOAST_KEY, JSON.stringify({ message, variant }));
  } catch {
    /* Ignore blocked sessionStorage. */
  }
}

export function consumeFlashToast(): void {
  try {
    const raw = sessionStorage.getItem(FLASH_TOAST_KEY);
    if (!raw) return;
    sessionStorage.removeItem(FLASH_TOAST_KEY);
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && 'message' in parsed && typeof parsed.message === 'string') {
      const variant = 'variant' in parsed && (parsed.variant === 'error' || parsed.variant === 'info') ? parsed.variant : 'success';
      toast(parsed.message, variant);
    }
  } catch {
    /* Ignore blocked or malformed flash toast. */
  }
}

export function setFieldError(input: HTMLElement, message: string): void {
  input.setAttribute('aria-invalid', 'true');
  const id = input.getAttribute('aria-describedby');
  let description = id ? document.getElementById(id) : null;
  if (!description) {
    description = document.createElement('p');
    description.className = 'field-error';
    description.id = `${input.id}-error`;
    input.setAttribute('aria-describedby', description.id);
    input.insertAdjacentElement('afterend', description);
  }
  description.textContent = message;
}

export function clearFieldError(input: HTMLElement): void {
  input.removeAttribute('aria-invalid');
  const id = input.getAttribute('aria-describedby');
  if (id) document.getElementById(id)?.remove();
  input.removeAttribute('aria-describedby');
}
