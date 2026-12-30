import { expect, test } from '@playwright/test';
import { modelId } from '../src/prompts.mjs';

test('a partial model download still offers removal after reload', async ({ page }) => {
  await page.goto('/claimher-seat/');
  await expect(page.locator('#remove-model')).toBeHidden();
  // The config is cached before the model weights. Simulate a download interrupted there.
  await page.evaluate(async id => {
    const cache = await caches.open('webllm/config');
    await cache.put(`./${id}/resolve/main/mlc-chat-config.json`, Response.json({}));
  }, modelId);
  await page.reload();
  await expect(page.locator('#remove-model')).toBeVisible();
  await expect(page.locator('#remove-model')).toBeEnabled();
  await expect(page.locator('#mode-name')).toHaveText('Sample mode');
});
