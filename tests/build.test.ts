import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const dist = resolve('dist');
const base = '/anti-hustle-experiments/';
const pages = ['index', 'experiments', 'experiment', 'journal', 'stamps', 'studio', 'new', 'report', 'poster', 'data'];

test('production build contains every independent page', () => {
  for (const page of pages) assert.ok(existsSync(resolve(dist, `${page}.html`)), `Missing ${page}.html`);
  assert.ok(existsSync(resolve(dist, 'assets/hero-still-life.webp')));
  assert.ok(existsSync(resolve(dist, 'assets/theme-specimens.webp')));
  assert.ok(existsSync(resolve(dist, 'assets/slow-landscape.webp')));
  assert.ok(existsSync(resolve(dist, 'favicon.svg')));
});

test('built pages use base-path assets that exist locally', () => {
  for (const page of pages) {
    const html = readFileSync(resolve(dist, `${page}.html`), 'utf8');
    const dom = new JSDOM(html);
    assert.equal(dom.window.document.documentElement.lang, 'zh-CN');
    assert.ok(!html.includes('/src/pages/'), `${page} leaks source paths`);
    for (const element of dom.window.document.querySelectorAll('script[src], link[href], img[src]')) {
      const url = element.getAttribute('src') || element.getAttribute('href') || '';
      if (!url || url.startsWith('data:') || url.startsWith('http:') || url.startsWith('https:') || url.startsWith('//')) continue;
      assert.ok(!url.startsWith('/') || url.startsWith(base), `${page} uses a root URL that breaks project Pages: ${url}`);
      const relative = (url.startsWith(base) ? url.slice(base.length) : url).replace(/^\.\//, '');
      assert.ok(existsSync(resolve(dist, relative)), `${page} references missing ${url}`);
    }
  }
});

test('page IDs are unique and navigation placeholders exist', () => {
  for (const page of pages) {
    const dom = new JSDOM(readFileSync(resolve(dist, `${page}.html`), 'utf8'));
    const ids = [...dom.window.document.querySelectorAll('[id]')].map((element) => element.id);
    assert.equal(new Set(ids).size, ids.length, `${page} has duplicate IDs`);
    assert.ok(dom.window.document.querySelector('[data-site-header]'));
    assert.ok(dom.window.document.querySelector('[data-site-footer]'));
    assert.ok(dom.window.document.getElementById('main'));
  }
});
