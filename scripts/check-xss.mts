/**
 * Shows API/user names are rendered as text and do not create elements.
 * Run with `npm run test:xss`.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseHTML } from 'linkedom';

import {
  careerIconHtml,
  careerIconKey,
  escapeHtml,
  gearPlannerHref,
  scoreSheetNameMarkup,
} from '../src/escapeHtml.ts';
import { renderRows } from '../src/ui/table.ts';
import { setModalLoading } from '../src/ui/modal.ts';
import { guildNotFoundMessage, playerNotFoundMessage } from '../src/searchStatus.ts';

const PAYLOAD = '<img src=x onerror=alert(1)>';
const BREAKOUT = '"><img src=x onerror=alert(1)>';

function mount(html: string) {
  const { document } = parseHTML('<!doctype html><html><body></body></html>');
  document.body.innerHTML = html;
  return document;
}

function assertPayloadIsText(root: Element, payload: string) {
  assert.equal(root.querySelector('img[src="x"]'), null, root.innerHTML);
  assert.equal(root.querySelector('script'), null, root.innerHTML);
  for (const el of root.querySelectorAll('*')) {
    const onerror = el.getAttribute('onerror') || '';
    assert.equal(onerror.includes('alert'), false, `${el.tagName} onerror=${onerror}`);
  }
  assert.equal((root.textContent || '').includes(payload), true, root.textContent || '');
}

const escaped = escapeHtml(`&<>"'`);
assert.equal(escaped, '&amp;&lt;&gt;&quot;&#39;');
assert.equal(escapeHtml('Ser Altin'), 'Ser Altin');
assert.equal(escapeHtml("O'Brien"), 'O&#39;Brien');

{
  const doc = mount(`<div class="char-line1">${scoreSheetNameMarkup(PAYLOAD)}</div>`);
  const strong = doc.querySelector('strong');
  assert.ok(strong);
  assert.equal(strong.textContent, PAYLOAD);
  assert.equal(strong.childElementCount, 0);
  assert.equal(doc.querySelector('img'), null);
  assertPayloadIsText(doc.body, PAYLOAD);
}

{
  const href = gearPlannerHref(PAYLOAD);
  assert.equal(href.startsWith('https://rorplanner.pages.dev/?loadCharacterA='), true);
  assert.equal(href.includes('<'), false);
  assert.equal(href.toLowerCase().includes('javascript:'), false);
  const doc = mount(`<a class="gear-link" href="${escapeHtml(href)}">${scoreSheetNameMarkup('Ser Altin')}</a>`);
  const link = doc.querySelector('a');
  assert.ok(link);
  assert.equal(link.textContent, 'Ser Altin');
  assert.equal(link.getAttribute('href')?.startsWith('https://rorplanner.pages.dev/?loadCharacterA='), true);
  assert.equal(link.getAttribute('href')?.includes('%3Cimg'), true);
  assert.equal(doc.querySelector('img'), null);
}

{
  assert.equal(careerIconKey('iron_breaker'), 'ironbreaker');
  assert.equal(careerIconKey('bright_wizard'), 'bright-wizard');
  const normal = mount(careerIconHtml('bright_wizard', { title: true }));
  const icon = normal.querySelector('img');
  assert.ok(icon);
  assert.equal(icon.getAttribute('src'), 'https://killboard.returnofreckoning.com/images/icons/bright-wizard.png');
  assert.equal(icon.getAttribute('alt'), 'Bright Wizard');
  assert.equal(icon.getAttribute('title'), 'Bright Wizard');
  assert.equal(icon.getAttribute('data-fallback'), '/icons/careers/bright-wizard.png');
  assert.equal(icon.getAttribute('onerror'), 'this.onerror=null;this.src=this.dataset.fallback;');
  assert.equal(normal.querySelectorAll('img').length, 1);

  const iron = mount(careerIconHtml('iron_breaker', { lazy: true }));
  assert.equal(
    iron.querySelector('img')?.getAttribute('src'),
    'https://killboard.returnofreckoning.com/images/icons/ironbreaker.png',
  );
  assert.equal(iron.querySelector('img')?.getAttribute('loading'), 'lazy');
  assert.equal(iron.querySelector('img')?.hasAttribute('title'), false);

  const hostile = mount(careerIconHtml(BREAKOUT, { title: true }));
  const hostileImg = hostile.querySelector('img');
  assert.ok(hostileImg);
  assert.equal(hostile.querySelectorAll('img').length, 1);
  assert.equal(hostile.querySelector('img[src="x"]'), null);
  assert.notEqual(hostileImg.getAttribute('src'), 'x');
  assert.equal(hostileImg.getAttribute('src')?.startsWith('https://killboard.returnofreckoning.com/images/icons/'), true);
  assert.equal(hostileImg.getAttribute('src')?.includes('<'), false);
  assert.equal(hostileImg.getAttribute('onerror'), 'this.onerror=null;this.src=this.dataset.fallback;');
  assert.match(hostileImg.getAttribute('alt') || '', /</);
  assert.match(hostileImg.getAttribute('alt') || '', /img/i);
}

{
  const dom = parseHTML('<!doctype html><html><body><div id="charModalBody"></div><table><tbody id="tbody"></tbody></table></body></html>');
  (globalThis as { document: unknown }).document = dom.document;
  (globalThis as { HTMLElement: unknown }).HTMLElement = dom.HTMLElement;

  setModalLoading(PAYLOAD);
  const loading = dom.document.getElementById('charModalBody');
  assert.ok(loading);
  assert.equal(loading.textContent, PAYLOAD);
  assert.equal(loading.querySelector('img'), null);
  assert.equal(loading.querySelector('.muted')?.childElementCount, 0);

  const tbody = dom.document.getElementById('tbody');
  assert.ok(tbody);

  renderRows([
    {
      rank: 4,
      kills: 10,
      deaths: 2,
      character: {
        id: '4',
        name: 'Ser Altin',
        career: 'bright_wizard',
        level: 40,
        renownRank: 80,
        guild: { id: '2', name: 'Ember & Oak', realm: 'ORDER' },
      },
    },
  ], tbody, { clickableNames: true, mode: 'players' });

  assert.equal(tbody.querySelector('.char-name')?.textContent, 'Ser Altin');
  assert.equal(tbody.querySelector('a.open-guild-from-row')?.textContent, 'Ember & Oak');
  assert.equal(tbody.querySelector('a.open-guild-from-row')?.getAttribute('data-guild-name'), 'Ember & Oak');
  assert.equal(
    tbody.querySelector('img.career-icon[alt="Bright Wizard"]')?.getAttribute('src'),
    'https://killboard.returnofreckoning.com/images/icons/bright-wizard.png',
  );
  assert.equal(tbody.querySelector('.char-meta')?.textContent, 'Lvl 40, RR 80');
  assert.equal(tbody.querySelectorAll('img').length, 2);

  renderRows([
    {
      rank: 1,
      kills: 1,
      deaths: 0,
      character: {
        id: BREAKOUT,
        name: PAYLOAD,
        career: BREAKOUT,
        level: PAYLOAD as unknown as number,
        renownRank: 10,
        guild: { id: BREAKOUT, name: PAYLOAD, realm: BREAKOUT },
      },
    },
  ], tbody, { clickableNames: true, mode: 'players' });

  const nameEl = tbody.querySelector('.char-name');
  assert.ok(nameEl);
  assert.equal(nameEl.textContent, PAYLOAD);
  assert.equal(nameEl.childElementCount, 0);
  assert.equal(nameEl.querySelector('img'), null);
  const guild = tbody.querySelector('a.open-guild-from-row');
  assert.ok(guild);
  assert.equal(guild.textContent, PAYLOAD);
  assert.equal(guild.childElementCount, 0);
  assert.equal(guild.getAttribute('data-guild-name'), PAYLOAD);
  assert.equal(guild.getAttribute('data-guild-id'), BREAKOUT);
  assert.equal(tbody.querySelector('.char-meta')?.textContent?.includes(PAYLOAD), true);
  assert.equal(tbody.querySelector('.char-meta img'), null);
  assert.equal(tbody.querySelector('img[src="x"]'), null);
  assert.equal(tbody.querySelectorAll('img').length, 1);
  assert.equal(
    tbody.querySelector('img')?.getAttribute('onerror'),
    'this.onerror=null;this.src=this.dataset.fallback;',
  );
  assertPayloadIsText(tbody, PAYLOAD);

  renderRows([
    {
      rank: 2,
      kills: 3,
      deaths: 1,
      character: { id: '9', name: PAYLOAD, realm: `ORDER${BREAKOUT}` },
    },
  ], tbody, { clickableNames: true, mode: 'guilds' });

  const guildName = tbody.querySelector('.char-name');
  assert.ok(guildName);
  assert.equal(guildName.textContent, PAYLOAD);
  assert.equal(guildName.childElementCount, 0);
  assert.equal(guildName.getAttribute('data-guild-realm'), `ORDER${BREAKOUT}`);
  assert.equal(tbody.querySelector('img'), null);
  assertPayloadIsText(tbody, PAYLOAD);
}

{
  const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
  const table = readFileSync(new URL('../src/ui/table.ts', import.meta.url), 'utf8');
  assert.match(main, /scoreSheetNameMarkup\(name\)/);
  assert.doesNotMatch(main, /<strong>\$\{name\}<\/strong>/);
  assert.doesNotMatch(main, /const label = String\(x\.name/);
  assert.match(main, /const label = escapeHtml\(String\(x\.name/);
  assert.doesNotMatch(main, /onerror="this\.onerror=null;this\.src='\$\{/);
  assert.match(table, /escapeHtml\(origName\)/);
  assert.match(table, /escapeHtml\(guildName\)/);
  assert.doesNotMatch(table, /onerror="this\.onerror=null;this\.src='\$\{/);
}

{
  const { document } = parseHTML('<!doctype html><html><body><span id="status" class="muted"></span></body></html>');
  const status = document.getElementById('status');
  assert.ok(status);
  status.textContent = playerNotFoundMessage(PAYLOAD);
  assert.equal(status.textContent, `No player named "${PAYLOAD}" found`);
  assert.equal(status.childElementCount, 0);
  assert.equal(status.querySelector('img'), null);
  assert.equal(document.querySelector('img[src="x"]'), null);
  assert.match(status.innerHTML, /&lt;img/);
  status.textContent = guildNotFoundMessage(PAYLOAD);
  assert.equal(status.textContent, `No guild named "${PAYLOAD}" found`);
  assert.equal(status.childElementCount, 0);
  assert.equal(status.querySelector('img'), null);
  assert.equal(document.querySelector('img[src="x"]'), null);
}

{
  const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
  assert.match(main, /status\.textContent = text/);
  assert.doesNotMatch(main, /status\.innerHTML/);
  assert.match(main, /playerNotFoundMessage\(/);
  assert.match(main, /guildNotFoundMessage\(/);
}

console.log('XSS check passed: payload renders as text and creates no element.');
