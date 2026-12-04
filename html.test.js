import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');

test('page has unique IDs and required dialogs', () => {
  const dom = new JSDOM(html);
  const ids = [...dom.window.document.querySelectorAll('[id]')].map((element) => element.id);
  assert.equal(new Set(ids).size, ids.length, 'HTML IDs must be unique');
  for (const id of ['experiment-modal', 'custom-exp-modal', 'import-confirm-modal']) {
    assert.ok(dom.window.document.getElementById(id), `${id} must exist`);
  }
});

test('every DOM id referenced by app.js exists in the page', () => {
  const dom = new JSDOM(html);
  const app = readFileSync(new URL('./app.js', import.meta.url), 'utf8');
  const ids = [...app.matchAll(/getElementById\('([^']+)'\)/g)].map((match) => match[1]);
  for (const id of ids) {
    assert.ok(dom.window.document.getElementById(id), `Missing element: ${id}`);
  }
});

test('local illustration assets exist and every image has alt text', () => {
  const dom = new JSDOM(html);
  for (const image of dom.window.document.querySelectorAll('img[src^="assets/"]')) {
    assert.ok(existsSync(new URL(image.getAttribute('src'), import.meta.url)), `Missing image: ${image.src}`);
    assert.ok(image.getAttribute('alt'), 'Illustrations need descriptive alt text');
  }
});

test('dialogs and backup import controls have accessible names', () => {
  const dom = new JSDOM(html);
  for (const id of ['experiment-modal', 'custom-exp-modal', 'import-confirm-modal']) {
    const modal = dom.window.document.getElementById(id);
    assert.equal(modal.getAttribute('aria-modal'), 'true');
    const labelledBy = modal.getAttribute('aria-labelledby');
    assert.ok(labelledBy && dom.window.document.getElementById(labelledBy));
  }
  assert.equal(dom.window.document.querySelectorAll('input[name="import-mode"]').length, 2);
});
