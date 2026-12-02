const { test, expect } = require('@playwright/test');

const API = '/planning-poker/api/rooms';
const cards = ['XL', 'L', 'M', 'S', 'XS', '?', '☕'];

test('room-wide T-shirt sizing, special cards, reveal, reload and return to points', async ({ page, browser }, testInfo) => {
  await page.goto('/planning-poker');
  await page.getByTestId('boardroom-title-input').fill('T-shirt sizing preview');
  await page.getByTestId('create-btn').click();
  await page.getByTestId('pick').first().click();
  await page.getByTestId('join-btn').click();
  const guestContext = await browser.newContext();
  try {
    const guest = await guestContext.newPage();
    await guest.goto(page.url());
    await guest.getByTestId('pick').nth(1).click();
    await guest.getByTestId('join-btn').click();
    await page.getByTestId('sizing-mode').selectOption('tshirt');
    await expect(guest.getByTestId('sizing-mode')).toHaveValue('tshirt');
    await expect(page.getByTestId('card')).toHaveText(cards);
    await expect(guest.getByTestId('card')).toHaveText(cards);
    for (const special of ['?', '☕']) {
      await page.getByTestId('card').filter({ hasText: new RegExp('^' + (special === '?' ? '\\?' : special) + '$') }).click();
      await expect(page.locator('.player.me')).toHaveClass(/voted/);
      await expect(guest.locator('.player.voted .vote')).toHaveText('🔒');
    }
    await page.getByTestId('card').filter({ hasText: /^M$/ }).click();
    await guest.getByTestId('card').filter({ hasText: /^L$/ }).click();
    await page.getByTestId('reveal-btn').click();
    await expect(page.getByTestId('vote-summary')).toContainText('Most picked');
    await expect(page.getByTestId('summary-median')).toHaveText('L / M');
    await expect(guest.getByTestId('boardroom')).toContainText('M');
    await page.reload();
    await expect(page.getByTestId('sizing-mode')).toHaveValue('tshirt');
    await expect(page.getByTestId('card')).toHaveText(cards);
    await page.getByTestId('next-btn').click();
    await expect(page.locator('#round')).toHaveText('2');
    await expect(page.getByTestId('card').first()).toBeEnabled();
    await page.getByTestId('question').fill('How big is this story?');
    await page.getByTestId('question').blur();
    await page.screenshot({ path: `/home/fduvivier/.openclaw/workspace/artifacts/poker-tshirt-${testInfo.project.name}.png`, fullPage: true });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByTestId('card').filter({ hasText: /^XS$/ }).click();
    await expect(page.locator('.player.me')).toHaveClass(/voted/);
    page.once('dialog', dialog => dialog.dismiss());
    await page.getByTestId('sizing-mode').selectOption('points');
    await expect(page.getByTestId('sizing-mode')).toHaveValue('tshirt');
    page.once('dialog', dialog => dialog.accept());
    await page.getByTestId('sizing-mode').selectOption('points');
    await expect(guest.getByTestId('sizing-mode')).toHaveValue('points');
    await expect(page.getByTestId('card')).toHaveCount(12);
    await expect(page.locator('.player.voted')).toHaveCount(0);
    await page.locator('#historyDetails').evaluate(el => { el.open = true; });
    await expect(page.getByTestId('history-list')).toContainText('T-shirt · most picked L / M');
  } finally { await guestContext.close(); }
});
