import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, tab, test } from './fixtures';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

async function scan(page: Page, label: string) {
  const results = await new AxeBuilder({ page: page as never }).withTags(TAGS).analyze();
  const summary = results.violations.map((v) => `${label}: ${v.id} — ${v.help} (${v.nodes.length}) ${v.nodes[0]?.target}`);
  expect(summary).toEqual([]);
}

for (const theme of ['light', 'dark', 'contrast'] as const) {
  test.describe(`${theme} theme`, () => {
    test.use({ settings: { ignoreRepeatMs: 0, theme } });

    test('every board has no axe violations', async ({ page }) => {
      await page.goto('/');
      await page.locator('main').getByRole('button', { name: 'I', exact: true }).click();
      await scan(page, 'words');
      await tab(page, 'Topics').click();
      await scan(page, 'topics');
      await page.getByRole('button', { name: /People/ }).click();
      await scan(page, 'topic board');
      await tab(page, 'Phrases').click();
      await scan(page, 'phrases');
      await tab(page, 'ABC keyboard').click();
      await scan(page, 'keyboard');
      await tab(page, '123 numbers').click();
      await scan(page, 'numbers');
      await tab(page, 'Settings').click();
      await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
      await scan(page, 'settings');
    });
  });
}

test('communication targets are at least 44×44 CSS px (WCAG 2.5.5 AAA)', async ({ page }) => {
  await page.goto('/');
  const small = await page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLElement>('.app button'))
      .filter((b) => b.offsetParent !== null)
      .map((b) => ({ name: b.getAttribute('aria-label') ?? b.textContent, r: b.getBoundingClientRect() }))
      .filter(({ r }) => r.width < 44 || r.height < 44)
      .map(({ name, r }) => `${name}: ${Math.round(r.width)}×${Math.round(r.height)}`),
  );
  expect(small).toEqual([]);
});

test('keyboard focus is clearly visible', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await page.goto('/');
  await expect(page.locator('main').getByRole('button').first()).toBeVisible();
  await page.keyboard.press('Tab'); // skip link
  await expect(page.getByRole('link', { name: 'Skip to board' })).toBeFocused();
  await page.keyboard.press('Tab');
  const outline = await page.evaluate(() => {
    const el = document.activeElement!;
    const face = el.querySelector('.aac-btn__face') ?? el;
    return getComputedStyle(face).outlineWidth;
  });
  expect(parseFloat(outline)).toBeGreaterThanOrEqual(3);
});

test.describe('phone in landscape', () => {
  test.use({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  test('board buttons stay at least 44×44', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('main').getByRole('button').first()).toBeVisible();
    const small = await page.evaluate(() =>
      Array.from(document.querySelectorAll<HTMLElement>('.app button'))
        .filter((b) => b.offsetParent !== null)
        .map((b) => ({ name: b.getAttribute('aria-label') ?? b.textContent, r: b.getBoundingClientRect() }))
        .filter(({ r }) => r.width < 44 || r.height < 44)
        .map(({ name, r }) => `${name}: ${Math.round(r.width)}×${Math.round(r.height)}`),
    );
    expect(small).toEqual([]);
  });
});
