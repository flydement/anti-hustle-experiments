import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');

async function loadApp() {
  const dom = new JSDOM(html, { url: 'http://localhost/', runScripts: 'outside-only' });
  dom.window.HTMLCanvasElement.prototype.getContext = () => null;
  dom.window.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
  dom.window.HTMLElement.prototype.scrollIntoView = () => {};
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.localStorage = dom.window.localStorage;
  globalThis.FileReader = dom.window.FileReader;
  globalThis.Blob = dom.window.Blob;
  globalThis.URL = dom.window.URL;
  await import(`./app.js?test=${Date.now()}`);
  return dom;
}

test('modal traps focus, makes background inert, and restores focus', async () => {
  const dom = await loadApp();
  const doc = dom.window.document;
  const trigger = doc.querySelector('.exp-card');
  trigger.focus();
  trigger.click();

  assert.equal(doc.getElementById('experiment-modal').hidden, false);
  assert.equal(doc.querySelector('header').inert, true);
  assert.equal(doc.activeElement.id, 'btn-close-exp-modal');

  doc.getElementById('btn-close-exp-modal').dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }));
  assert.notEqual(doc.activeElement.id, 'btn-close-exp-modal');

  doc.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert.equal(doc.getElementById('experiment-modal').hidden, true);
  assert.equal(doc.querySelector('header').inert, false);
  assert.equal(doc.activeElement, trigger);
});

test('theme shortcuts, sorting, and view switching work', async () => {
  const dom = await loadApp();
  const doc = dom.window.document;
  assert.equal(doc.querySelectorAll('.theme-quick-link').length, 5);

  doc.querySelector('.theme-quick-link').click();
  assert.equal(doc.querySelectorAll('.exp-card').length, 6);
  assert.ok(doc.querySelector('.index-tab.is-active').textContent.includes('感官重启'));

  doc.getElementById('sort-select').value = 'todo';
  doc.getElementById('sort-select').dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  doc.querySelector('.view-btn[data-view="list"]').click();
  assert.ok(doc.getElementById('experiments-grid').classList.contains('is-list-view'));
  assert.equal(doc.querySelector('.view-btn[data-view="list"]').getAttribute('aria-pressed'), 'true');
});

test('backup import asks for confirmation before replacing data', async () => {
  const dom = await loadApp();
  const doc = dom.window.document;
  const fileInput = doc.getElementById('import-file-input');
  const file = new dom.window.File([JSON.stringify({
    logs: { 'exp-01': { mood: 'calm', happiness: 9, note: '安全导入' } },
    customExperiments: [],
  })], 'backup.json', { type: 'application/json' });

  Object.defineProperty(fileInput, 'files', { configurable: true, value: [file] });
  fileInput.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  await new Promise((resolve) => setTimeout(resolve, 20));

  assert.equal(doc.getElementById('import-confirm-modal').hidden, false);
  assert.match(doc.getElementById('import-summary').textContent, /1 条打卡印章/);
  doc.getElementById('import-mode-replace').checked = true;
  doc.getElementById('btn-confirm-import').click();

  assert.equal(doc.getElementById('import-confirm-modal').hidden, true);
  const saved = JSON.parse(localStorage.getItem('anti_hustle_lab_v1'));
  assert.equal(saved.logs['exp-01'].note, '安全导入');
});
