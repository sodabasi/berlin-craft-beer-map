import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const places = JSON.parse(readFileSync('site/data/places.json', 'utf8'));
const notes = JSON.parse(readFileSync('site/data/notes.json', 'utf8'));
const VIEWS = ['tonight', 'map', 'routes', 'passport', 'route-potsdam', 'p009'];

// Every test also fails on a console error or a request to another site.
test.beforeEach(async ({ page }, info) => {
  info.problems = [];
  page.on('pageerror', (error) => info.problems.push(error.message));
  page.on('console', (line) => line.type() === 'error' && info.problems.push(line.text()));
  page.on('request', (request) => {
    if (!/^(http:\/\/localhost:8080|data:|blob:)/.test(request.url())) {
      info.problems.push('external request: ' + request.url());
    }
  });
});
test.afterEach(({}, info) => expect(info.problems).toEqual([]));

async function open(page, hash) {
  await page.goto('/#' + hash);
  await expect(page.locator('#panel h1')).toHaveCount(1);
}

for (const view of VIEWS) {
  test(`${view} fits the screen and passes WCAG 2.1 AA checks`, async ({ page }) => {
    await open(page, view);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    expect(overflow).toBe(false);
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .exclude('#map')
      .analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
  });
}

test('every place opens with readable details, even without WebGL', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await open(page, 'map');
  const sheets = await page.evaluate(
    async (ids) => {
      const found = [];
      for (const id of ids) {
        const changed = new Promise((done) => addEventListener('hashchange', done, { once: true }));
        location.hash = id;
        await changed;
        const sheet = document.querySelector('#sheet');
        found.push([id, sheet.querySelector('h1')?.textContent, sheet.textContent]);
      }
      return found;
    },
    places.map((place) => place.id),
  );
  for (const [i, [id, title, text]] of sheets.entries()) {
    expect(title, id).toBe(places[i].n);
    expect(text, id).not.toMatch(/undefined|NaN|\bnull\b|Invalid Date/);
  }
});

test('every note belongs to a place that exists', () => {
  const ids = places.map((place) => place.id);
  expect(ids).toEqual(expect.arrayContaining([...Object.keys(notes.places), ...notes.dog]));
});

test('a stamp is still there on the next visit', async ({ page }) => {
  await open(page, 'p002');
  await page.getByRole('button', { name: 'I’ve been here' }).click();
  await page.goto('about:blank');
  await open(page, 'passport');
  await expect(page.locator('.pass button')).toHaveCount(1);
});

test('search ignores accents and capitals', async ({ page, isMobile }) => {
  await open(page, 'map');
  if (isMobile) await page.locator('#tools [data-do=list]').click();
  await page.locator('#q').fill('NEUKOLLN');
  await expect(page.locator('#results li').first()).toContainText('Neukölln');
});

test('after midnight it still counts as the evening before', async ({ page }) => {
  await page.clock.setFixedTime('2027-02-06T01:30:00+01:00'); // early on Saturday
  await open(page, 'tonight');
  await expect(page.locator('.day')).toHaveText(/Friday/);
});

test('beer lists hold names only, and show up on the page', async ({ page }) => {
  const beers = JSON.parse(readFileSync('site/data/untappd.json', 'utf8'));
  for (const [id, list] of Object.entries(beers)) {
    expect(
      places.some((place) => place.id === id),
      id,
    ).toBe(true);
    expect(['beers', 'buy'], id).toEqual(expect.arrayContaining(Object.keys(list)));
    for (const beer of list.beers)
      expect(['b', 'by']).toEqual(expect.arrayContaining(Object.keys(beer)));
  }
  await open(page, 'p007');
  await expect(page.getByRole('heading', { name: 'Beers tried here' })).toBeVisible();
  await expect(page.locator('.taps li')).toHaveCount(beers.p007.beers.length);
});

test('the Impressum and the privacy page are always within reach', async ({ page }) => {
  const impressum = 'https://mein.online-impressum.de/beermap-berlin/#impressum';
  for (const view of ['tonight', 'map', 'routes', 'passport', 'p007']) {
    await open(page, view);
    const link = page.locator('#brand a');
    await expect(link, view).toBeInViewport();
    await expect(link, view).toHaveAttribute('href', impressum);
  }
  await page.goto('/privacy.html');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Privacy');
  await expect(page.locator('footer').getByRole('link', { name: 'Impressum' })).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
});

test('the visit count never holds the open place, and can be turned off', async ({ page }) => {
  await open(page, 'p007');
  const sent = await page.evaluate(() => window.goatcounter.get_data());
  expect(sent.p).toBe('/');
  expect(JSON.stringify(sent)).not.toContain('p007');

  await page.goto('/privacy.html');
  await page.getByRole('button', { name: 'Stop counting my visits' }).click();
  await expect(page.getByRole('status')).toHaveText(
    'Your visits from this browser are not counted.',
  );
  await open(page, 'tonight');
  await page.evaluate(() => (window.goatcounter.allow_local = true));
  expect(await page.evaluate(() => window.goatcounter.filter())).toContain('disabled');

  await page.goto('/privacy.html');
  await page.getByRole('button', { name: 'Count my visits again' }).click();
  await open(page, 'tonight');
  await page.evaluate(() => (window.goatcounter.allow_local = true));
  expect(await page.evaluate(() => window.goatcounter.filter())).toBe(false);
});
