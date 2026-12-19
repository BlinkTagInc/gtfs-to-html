import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import pug from 'pug';
import puppeteer from 'puppeteer';

import * as templateFunctions from '../src/lib/template-functions.ts';

const cases = [
  ['https://example.org/stop?a=1&b=2', true],
  ['HTTP://example.org:8080/route#section', true],
  ['https://', false],
  ['https://example.org:bad', false],
  ['https://user@example.org', false],
  ['http://user:password@example.org', false],
  ['//example.org', false],
  ['mailto:info@example.org', false],
  ['javascript:', false],
  ['data:', false],
  [null, false],
  [['https://example.org'], false],
];

test('Pug stop links require absolute HTTP(S) URLs without credentials', () => {
  const render = pug.compileFile(
    fileURLToPath(
      new URL('../views/default/timetable_stop_name.pug', import.meta.url),
    ),
  );
  for (const [url, allowed] of cases) {
    const html = render({
      ...templateFunctions,
      config: { linkStopUrls: true },
      stop: { stop_name: 'Central', stop_url: url },
      timetable: { notes: [] },
    });
    assert.equal(html.includes('<a '), allowed, String(url));
    assert.ok(html.includes('Central'));
  }
});

test('both browser maps apply the same URL rules to route links', async (t) => {
  const browser = await puppeteer.launch();
  t.after(() => browser.close());
  for (const script of ['system-map', 'timetable-map']) {
    const page = await browser.newPage();
    for (const path of [
      '../dist/browser/is-valid-http-url.js',
      `../views/default/js/${script}.js`,
    ]) {
      await page.addScriptTag({
        path: fileURLToPath(new URL(path, import.meta.url)),
      });
    }
    const links = await page.evaluate(
      (values) =>
        values.map((route_url) =>
          formatRoute({ route_url }).getAttribute('href'),
        ),
      cases.map(([url]) => url),
    );
    assert.deepEqual(
      links,
      cases.map(([url, allowed]) => (allowed ? url : null)),
      script,
    );
  }
});
