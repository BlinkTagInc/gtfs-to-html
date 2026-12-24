import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import puppeteer from 'puppeteer';

const assets = new URL('../views/default/', import.meta.url);
const columns = Array.from({ length: 12 }, (_, i) => i + 1);
const row = `<tr><th class="stop-name-container" scope="row">Main Street</th>
  ${columns.map((i) => `<td>${i}:30pm</td>`).join('')}</tr>`;
const html = `<!doctype html>
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <style>${readFileSync(new URL('css/timetable_styles.css', assets), 'utf8')}</style>
  <script>${readFileSync(new URL('js/timetable.js', assets), 'utf8')}</script>
  <div class="timetable-page"><div class="timetable" style="padding-bottom:100vh">
    <div class="table-container">
      <table class="table-horizontal">
        <thead><tr><th>Stop</th>${columns.map((i) => `<th>Run #${i}</th>`).join('')}</tr></thead>
        <tbody>${row.repeat(30)}</tbody>
      </table>
    </div>
  </div></div>`;

test('mobile headers stay aligned without JavaScript scroll events', async (t) => {
  const browser = await puppeteer.launch();
  t.after(() => browser.close());

  for (const mode of ['single-axis', 'timeline', 'table']) {
    await t.test(mode, async (t) => {
      const page = await browser.newPage();
      t.after(() => page.close());
      await page.setViewport({
        width: 360,
        height: 640,
        isMobile: true,
        hasTouch: true,
      });
      // Exercise the fallbacks in Chrome by disabling newer CSS capabilities.
      await page.evaluate((mode) => {
        const supports = CSS.supports.bind(CSS);
        CSS.supports = (query) => {
          if (
            mode === 'table' ||
            (mode === 'timeline' && query.startsWith('named-feature'))
          ) {
            return false;
          }
          return supports(query);
        };
      }, mode);
      await page.setContent(html);
      await page.waitForSelector(`[data-sticky="${mode}"]`);

      const result = await page.evaluate(async (internalScroll) => {
        const table = document.querySelector('table');
        const wrapper = table.parentElement;
        const scroller = internalScroll ? wrapper : window;
        const headers = table.tHead.rows[0].cells;
        const row = table.tBodies[0].rows[8];
        const frame = () =>
          new Promise((resolve) => requestAnimationFrame(resolve));
        window.addEventListener(
          'scroll',
          (event) => event.stopImmediatePropagation(),
          true,
        );
        wrapper.scrollLeft = 180;
        const drift = [];
        for (const y of [80, 160, 320, 240]) {
          scroller.scrollTo({ top: y });
          await frame();
          const top = internalScroll ? wrapper.getBoundingClientRect().top : 0;
          drift.push(Math.abs(headers[4].getBoundingClientRect().top - top));
        }
        const { left, top } = headers[0].getBoundingClientRect();
        return {
          drift: Math.max(...drift),
          scrolled:
            wrapper.scrollLeft > 0 && table.getBoundingClientRect().top < 0,
          corner: document.elementFromPoint(left + 5, top + 5).textContent,
          stopPinned:
            row.cells[0].getBoundingClientRect().left ===
            wrapper.getBoundingClientRect().left,
          aligned:
            headers[4].getBoundingClientRect().left ===
            row.cells[4].getBoundingClientRect().left,
          internalScroll: wrapper.scrollHeight > wrapper.clientHeight,
        };
      }, mode === 'table');
      assert.deepEqual(result, {
        drift: 0,
        scrolled: true,
        corner: 'Stop',
        stopPinned: true,
        aligned: true,
        internalScroll: mode === 'table',
      });

      await page.evaluate(() => {
        window.scrollBy(
          0,
          document.querySelector('.table-container').getBoundingClientRect()
            .bottom - 10,
        );
      });
      await page.waitForFunction(
        () => document.querySelector('th').getBoundingClientRect().bottom <= 11,
      );

      await page.emulateMediaType('print');
      assert.deepEqual(
        await page.$eval('thead', (head) => [
          getComputedStyle(head).position,
          getComputedStyle(head.querySelector('th')).transform,
        ]),
        ['static', 'none'],
      );
    });
  }
});
