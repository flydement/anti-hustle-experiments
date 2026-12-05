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

export function renderShell(): void {
  const page = document.body.dataset.page || 'home';
  const header = document.querySelector('[data-site-header]');
  if (header) {
    header.innerHTML = `
      <div class="topbar">
        <a class="brand" href="${BASE}" aria-label="无用快乐实验室，回到今日">
          <span class="brand-mark" aria-hidden="true">闲</span>
          <span><strong>无用快乐</strong><small>ANTI-HUSTLE</small></span>
        </a>
        <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="side-panel">菜单</button>
      </div>
      <div class="side-panel" id="side-panel">
        <p class="side-label">房间</p>
        <nav class="side-nav" aria-label="主导航">${rooms.map((item) => navLink(item, page)).join('')}</nav>
        <p class="side-label">工作室</p>
        <nav class="side-nav" aria-label="工作室">${studio.map((item) => navLink(item, page)).join('')}</nav>
        <a class="btn btn-primary side-cta" href="${BASE}new.html">写一个实验</a>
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
    window.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !header.classList.contains('is-open')) return;
      header.classList.remove('is-open');
      toggle?.setAttribute('aria-expanded', 'false');
    });
  }

  const footer = document.querySelector('[data-site-footer]');
  if (footer) {
    footer.innerHTML = `<div class="footer-bar"><p>不生产什么，也很好。</p><p>记录只留在这台浏览器里。</p></div>`;
  }

  const dock = document.querySelector('[data-mobile-dock]');
  if (dock) {
    const dockOrder = ['home', 'experiments', 'stamps', 'journal'];
    dock.innerHTML = dockOrder
      .map((id) => rooms.find((item) => item.page === id))
      .filter((item): item is (typeof rooms)[number] => Boolean(item))
      .map((item) => `<a href="${item.href}" ${item.page === page ? 'aria-current="page"' : ''}><span aria-hidden="true">${item.label.slice(0, 1)}</span>${item.label}</a>`)
      .join('');
  }
}

export function scrollContent(): void {
  window.scrollTo(0, 0);
  document.getElementById('main')?.focus({ preventScroll: true });
}

export function toast(message: string, variant: 'success' | 'error' | 'info' = 'success'): void {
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
