import { expect, test } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const projectPath = '/claimher-seat/';
const screenshotDir = process.env.CLAIMHER_SCREEN_DIR;

test.beforeEach(async ({ page }) => {
  // Keep this suite in Sample mode even on a developer machine with WebGPU.
  await page.addInitScript(() => Object.defineProperty(navigator, 'gpu', { configurable: true, value: undefined }));
});

test('production Sample mode: first screen, one-click results, one-page memo, and clear', async ({ page }) => {
  const external = [];
  const errors = [];
  page.on('request', request => {
    if (!request.url().startsWith('http://127.0.0.1:4177/')) external.push(request.url());
  });
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(projectPath, { waitUntil: 'load' });
  await expect(page.getByRole('heading', { level: 1 })).toContainText('You have more');
  await expect(page.getByText('Sample mode', { exact: true })).toBeVisible();
  await expect(page.getByText('Try the example or use your own text in Sample mode right away.')).toBeInViewport();
  await expect(page.getByRole('button', { name: 'Enable local AI' })).toHaveAccessibleDescription(/Optional AI.*about 0.66 GB.*disappears when you close the page/);
  await expect(page.getByText('Your text stays on this device')).toBeVisible();
  await expect(page.getByText('Free to use')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Try a fictional example' })).toBeInViewport();
  for (const file of ['llms.txt', 'agent.json']) {
    const response = await page.request.get(projectPath + file);
    expect(response.ok()).toBe(true);
    expect(await response.text()).toContain('ClaimHer Seat');
  }
  if (screenshotDir) {
    await mkdir(screenshotDir, { recursive: true });
    await page.screenshot({ path: `${screenshotDir}/01-opening-desktop.png` });
    await page.evaluate(() => document.querySelector('#try-example').addEventListener('click', () => {
      performance.mark('sample-click');
      requestAnimationFrame(() => requestAnimationFrame(() => performance.mark('sample-next-paint')));
    }, { once: true, capture: true }));
  }

  await page.getByRole('button', { name: 'Try a fictional example' }).click();
  const resultsLink = page.getByRole('link', { name: '3 possible matches found · See results' });
  await expect(resultsLink).toHaveAttribute('href', '#evidence');
  await expect(page.locator('#evidence')).toBeFocused();
  await expect(page.locator('#result-summary')).toContainText('3 possible matches found.');
  await expect(page.locator('#result-summary')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#evidence').getByRole('heading', { name: 'How your answers match the scholarship criteria' })).toBeVisible();
  await expect(page.getByText('Fictional example loaded', { exact: true })).toBeVisible();
  await expect(page.getByText('3 of 4 recognized criteria have possible matches.')).toBeVisible();
  await expect(page.locator('#result-origin')).toContainText('CPU-generated');
  await expect(page.locator('#questions textarea')).toHaveCount(3);
  await expect(page.locator('#questions label').first()).toContainText('What everyday task');
  await expect(page.locator('#outline-lines li')).toHaveCount(3);
  for (const [i, value] of (await page.locator('#questions textarea').evaluateAll(nodes => nodes.map(node => node.value))).entries()) {
    await expect(page.locator('#outline-lines')).toContainText(value);
    await expect(page.locator('#outline-lines')).toContainText(`A${i + 1}.1`);
  }
  await expect(page.getByText('Needs evidence', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Teacher recommendation request' })).toBeVisible();
  if (screenshotDir) {
    const metrics = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0];
      const interaction = performance.measure('sample-click-to-render-window', 'sample-click', 'sample-next-paint');
      return { browser: navigator.userAgent, loadMs: nav.loadEventEnd, domContentLoadedMs: nav.domContentLoadedEventEnd, sampleClickToPaintWindowMs: interaction.duration };
    });
    await writeFile(`${screenshotDir}/load-metrics.json`, JSON.stringify(metrics, null, 2) + '\n');
    await page.screenshot({ path: `${screenshotDir}/02-example-workspace.png`, fullPage: true });
    await page.locator('#evidence').screenshot({ path: `${screenshotDir}/03-evidence-and-memo.png` });
  }

  await page.evaluate(() => { window.print = () => { document.body.dataset.printed = 'yes'; }; });
  const print = page.getByRole('button', { name: 'Print / save as PDF' });
  await expect(print).toHaveAccessibleDescription(/Only the teacher request and its selected quotes.*The app sends nothing/);
  await print.click();
  await expect(page.locator('body')).toHaveAttribute('data-printed', 'yes');
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByRole('heading', { name: 'Teacher recommendation request' })).toBeVisible();
  await expect(page.locator('.site-header')).toBeHidden();
  await expect(page.locator('#print-note')).toBeHidden();
  const printed = await page.pdf({ preferCSSPageSize: true });
  expect(printed.toString('latin1').match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
  await page.emulateMedia({ media: 'screen' });

  await page.getByRole('button', { name: 'Clear session' }).click();
  await expect(page.locator('#brief')).toHaveValue('');
  for (const answer of await page.locator('#questions textarea').all()) await expect(answer).toHaveValue('');
  await expect(page.locator('#evidence')).toBeHidden();
  await expect(resultsLink).toBeHidden();
  await expect(page.locator('#memo-body')).toBeEmpty();
  await expect(page.getByText('Fictional preview', { exact: true })).toBeVisible();
  expect(await page.evaluate(async () => ({
    local: localStorage.length,
    session: sessionStorage.length,
    cookies: document.cookie,
    caches: (await caches.keys()).length,
  }))).toEqual({ local: 0, session: 0, cookies: '', caches: 0 });
  expect(external).toEqual([]);
  expect(errors).toEqual([]);
});

test('editing a result clears stale output and a pasted brief works without WebGPU', async ({ page }) => {
  await page.goto(projectPath);
  await page.getByRole('button', { name: 'Enable local AI' }).click();
  await expect(page.locator('#device-note')).toContainText('WebGPU is unavailable');
  await expect(page.getByText('Sample mode', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Try a fictional example' }).click();
  await page.locator('#brief').fill('Review criteria:\nLeadership\nCommunication');
  await expect(page.locator('#evidence')).toBeHidden();
  await expect(page.locator('#example-results')).toBeHidden();
  await expect(page.locator('#brief-select')).toHaveValue('custom');
  await expect(page.locator('#brief')).toHaveAccessibleDescription(/Your brief stays on this device and disappears when you close the page/);
  await expect(page.locator('#answer-1')).toHaveAccessibleDescription(/Your answers stay on this device and disappear when you close the page/);
  for (const answer of await page.locator('#questions textarea').all()) await expect(answer).toHaveValue('');
  await page.locator('#answer-1').fill('I organized a cleanup. I organized the <em>signs</em>.');
  await page.locator('#answer-2').fill('');
  await page.locator('#answer-3').fill('');
  await page.getByRole('button', { name: 'Match my answers to the criteria' }).click();
  await expect(page.locator('#result-summary')).toContainText('1 possible match found.');
  await expect(page.locator('#result-origin')).toContainText('Rule-based');
  await expect(page.locator('#outline-lines')).toContainText('I organized a cleanup.');
  await expect(page.locator('#outline-lines')).not.toContainText('I translated');
  await expect(page.locator('#match-cards')).toContainText('<em>signs</em>');
  await expect(page.locator('#match-cards em')).toHaveCount(0);
  await expect(page.locator('#evidence')).toBeFocused();
  await page.locator('#answer-1').fill('I never organized a cleanup.');
  await expect(page.locator('#evidence')).toBeHidden();
  await expect(page.locator('#outline-lines')).toBeEmpty();

  const context = page.context();
  await page.close();
  const reopened = await context.newPage();
  await reopened.goto(projectPath);
  await expect(reopened.locator('#brief')).toHaveValue('');
  await expect(reopened.locator('#answer-1')).toHaveValue('');
  await expect(reopened.locator('#evidence')).toBeHidden();
});

test('mobile opening fits the viewport and the sample action leads to its outline', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(projectPath);
  await expect(page.getByRole('button', { name: 'Try a fictional example' })).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  for (const width of [320, 375]) {
    await page.setViewportSize({ width, height: 760 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await expect(page.getByRole('button', { name: 'Enable local AI' })).toBeInViewport({ ratio: 1 });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  if (screenshotDir) await page.screenshot({ path: `${screenshotDir}/04-opening-mobile.png` });
  await page.getByRole('button', { name: 'Try a fictional example' }).click();
  await expect(page.locator('#result-summary')).toBeInViewport({ ratio: 1 });
  await page.getByRole('link', { name: '3 possible matches found · See results' }).click();
  await expect(page).toHaveURL(/#evidence$/);
  await expect(page.getByRole('heading', { name: 'Your evidence & outline' })).toBeInViewport();
});

test('teacher memo remains one page with three maximum-length notes', async ({ page }) => {
  await page.goto(projectPath);
  await page.locator('#brief').fill('Review criteria:\nLeadership\nCommunication\nInitiative');
  for (const [index, action] of ['I organized ', 'I translated ', 'I started '].entries()) {
    await page.locator(`#answer-${index + 1}`).fill(action + 'W'.repeat(699 - action.length) + '.');
  }
  await page.getByRole('button', { name: 'Match my answers to the criteria' }).click();
  await expect(page.locator('#outline-lines li')).toHaveCount(3);
  await expect(page.locator('#memo-body li').filter({ hasText: 'Excerpt · Answer' })).toHaveCount(3);
  const printed = await page.pdf({ preferCSSPageSize: true });
  expect(printed.toString('latin1').match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
});
