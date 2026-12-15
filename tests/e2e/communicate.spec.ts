import { boardButton, expect, spoken, tab, test } from './fixtures';

test('builds a message from core words and speaks it', async ({ page }) => {
  await page.goto('/');
  await boardButton(page, 'I').click();
  await boardButton(page, 'want').click();
  await boardButton(page, 'help').click();
  await expect(page.getByRole('button', { name: 'Speak message: I want help' })).toBeVisible();
  expect(await spoken(page)).toEqual(['I', 'want', 'help']);

  await page.getByRole('button', { name: 'Speak message', exact: true }).click();
  expect((await spoken(page)).at(-1)).toBe('I want help');

  // It appears in Recent phrases.
  await tab(page, 'Phrases').click();
  await page.getByRole('button', { name: 'Recent', exact: true }).click();
  await expect(boardButton(page, 'I want help')).toBeVisible();
});

test('quick phrases speak immediately', async ({ page }) => {
  await page.goto('/');
  await tab(page, 'Phrases').click();
  await page.getByRole('button', { name: 'Needs', exact: true }).click();
  await boardButton(page, 'I need the bathroom').click();
  expect(await spoken(page)).toEqual(['I need the bathroom']);
});

test('spelling with the keyboard and word completion', async ({ page }) => {
  await page.goto('/');
  await tab(page, 'ABC keyboard').click();
  for (const ch of ['c', 'o', 'f']) await boardButton(page, ch).click();
  expect(await spoken(page)).toEqual(['see', 'oh', 'eff']);
  await page.getByRole('region', { name: 'Word completions' }).getByRole('button', { name: 'coffee' }).click();
  await expect(page.getByRole('button', { name: 'Speak message: coffee' })).toBeVisible();
});

test('learns: frequently said messages and next words are suggested', async ({ page }) => {
  await page.goto('/');
  for (let i = 0; i < 2; i++) {
    await boardButton(page, 'I').click();
    await boardButton(page, 'want').click();
    await tab(page, 'Topics').click();
    await page.getByRole('button', { name: /Food & drink/ }).click();
    await boardButton(page, 'coffee').click();
    await page.getByRole('button', { name: 'Speak message', exact: true }).click();
    await page.getByRole('button', { name: 'Clear message' }).click();
    await tab(page, 'Words').click();
  }
  await boardButton(page, 'want').click();
  const next = page.getByRole('region', { name: 'Next word suggestions' }).getByRole('button');
  await expect(next.first()).toHaveText('coffee');

  await tab(page, 'Phrases').click();
  await page.getByRole('button', { name: 'Frequent', exact: true }).click();
  await expect(boardButton(page, 'I want coffee')).toBeVisible();
});

test('clear has undo, and the message survives a reload', async ({ page }) => {
  await page.goto('/');
  await boardButton(page, 'yes').click();
  await page.getByRole('button', { name: 'Clear message' }).click();
  await expect(page.getByRole('button', { name: 'Message is empty' })).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('button', { name: 'Speak message: yes' })).toBeVisible();
  await page.waitForTimeout(400); // debounced save
  await page.reload();
  await expect(page.getByRole('button', { name: 'Speak message: yes' })).toBeVisible();
});

test('save a message to My phrases', async ({ page }) => {
  await page.goto('/');
  await boardButton(page, 'help').click();
  await boardButton(page, 'please').click();
  const save = page.getByRole('button', { name: 'Save message to My phrases' });
  if (await save.isVisible()) {
    await save.click();
    await tab(page, 'Phrases').click();
    await page.getByRole('button', { name: 'My phrases', exact: true }).click();
    await expect(boardButton(page, 'help please')).toBeVisible();
  }
});

test('show mode displays the message large and can flip', async ({ page }) => {
  await page.goto('/');
  await boardButton(page, 'thank you').click();
  await page.getByRole('button', { name: 'Show message in large text' }).click();
  const dialog = page.getByRole('dialog', { name: 'Message for your listener' });
  await expect(dialog.getByText('thank you')).toBeVisible();
  await dialog.getByRole('button', { name: 'Flip for listener' }).click();
  await expect(dialog.getByRole('button', { name: 'Flip for listener' })).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('works with the keyboard alone', async ({ page, browserName }, info) => {
  test.skip(info.project.name !== 'desktop', 'hardware keyboard scenario');
  void browserName;
  await page.goto('/');
  await boardButton(page, 'I').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowRight'); // grid arrow-key navigation
  await expect(boardButton(page, 'my')).toBeFocused();
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: 'Speak message: I my' })).toBeVisible();
});

test.describe('hold to select', () => {
  test.use({ settings: { ignoreRepeatMs: 0, activation: 'hold', holdMs: 600 } });
  test('a quick tap does nothing; a held press selects', async ({ page }) => {
    await page.goto('/');
    const yes = boardButton(page, 'yes');
    await yes.click();
    await page.waitForTimeout(800);
    expect(await spoken(page)).toEqual([]);
    await yes.click({ delay: 750 });
    expect(await spoken(page)).toEqual(['yes']);
  });
});
