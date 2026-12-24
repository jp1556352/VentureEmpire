const { test, expect } = require('@playwright/test');

test('Landing page loads successfully', async ({ page }) => {
  const response = await page.goto('/landing.html');
  expect(response.status()).toBe(200);
  await expect(page.locator('body')).toBeVisible();
});

test('Game page loads successfully', async ({ page }) => {
  const response = await page.goto('/index.html');
  expect(response.status()).toBe(200);
  await expect(page.locator('body')).toBeVisible();
});

test('Game has no uncaught JavaScript errors', async ({ page }) => {
  const errors = [];

  page.on('pageerror', error => {
    errors.push(error.message);
  });

  await page.goto('/index.html');
  await page.waitForLoadState('load');

  expect(errors).toEqual([]);
});

test('Landing page fits the screen', async ({ page }) => {
  await page.goto('/landing.html');

  const fits = await page.evaluate(() => {
    return document.documentElement.scrollWidth <= window.innerWidth;
  });

  expect(fits).toBe(true);
});
