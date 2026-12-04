const BASE = import.meta.env.BASE_URL;

const links = [
  { href: `${BASE}`, label: '首页', page: 'home' },
  { href: `${BASE}experiments.html`, label: '实验目录', page: 'experiments' },
  { href: `${BASE}report.html`, label: '松弛报告', page: 'report' },
  { href: `${BASE}poster.html`, label: '海报印制', page: 'poster' },
  { href: `${BASE}data.html`, label: '手账数据', page: 'data' },
];

export function renderShell(): void {
  const page = document.body.dataset.page || 'home';
  const header = document.querySelector('[data-site-header]');
  if (header) {
    header.innerHTML = `
      <div class="container nav-bar">
        <a class="brand" href="${BASE}" aria-label="无用快乐实验室首页">
          <span class="brand-mark" aria-hidden="true">闲</span>
          <span><strong>无用快乐实验室</strong><small>ANTI-HUSTLE LIFE LAB</small></span>
        </a>
        <nav class="main-nav" aria-label="主导航">
          ${links.map((link) => `<a href="${link.href}" ${link.page === page ? 'aria-current="page"' : ''}>${link.label}</a>`).join('')}
        </nav>
        <a class="nav-cta" href="${BASE}new.html">+ 自创实验</a>
      </div>`;
  }

  const footer = document.querySelector('[data-site-footer]');
  if (footer) {
    footer.innerHTML = `
      <div class="container footer-grid">
        <div><strong>无用快乐实验室</strong><p>不生产什么，也很好。</p></div>
        <nav aria-label="页脚导航">${links.map((link) => `<a href="${link.href}">${link.label}</a>`).join('')}</nav>
        <p class="mono">30 MICRO-EXPERIMENTS · ZERO KPI<br />MADE FOR UNHURRIED DAYS</p>
      </div>`;
  }

  const dock = document.querySelector('[data-mobile-dock]');
  if (dock) {
    dock.innerHTML = `
      <a href="${BASE}experiments.html"><span aria-hidden="true">▦</span>目录</a>
      <a class="dock-primary" href="${BASE}index.html?draw=1"><span aria-hidden="true">✧</span>抽一个</a>
      <a href="${BASE}report.html"><span aria-hidden="true">↗</span>报告</a>`;
  }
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
