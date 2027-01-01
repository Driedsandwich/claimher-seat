import { expect, test } from '@playwright/test';
import { example } from '../src/samples.mjs';

const projectPath = '/claimher-seat/';

test('trying the example lets the student keep a personal draft or replace it', async ({ page }) => {
  await page.goto(projectPath);
  await page.getByRole('link', { name: 'Start your own' }).click();
  await page.locator('#brief-select').selectOption('mosaic');
  const answer = 'I explained the weekly tasks.';
  await page.locator('#answer-2').fill(answer);
  await page.locator('#build').click();
  await expect(page.locator('#memo-body')).toContainText(answer);

  page.once('dialog', dialog => dialog.dismiss());
  await page.locator('#try-example').click();
  expect(await page.locator('#answer-2').inputValue()).toBe(answer);
  await expect(page.locator('#brief-select')).toHaveValue('mosaic');
  await expect(page.locator('#memo-body')).toContainText(answer);
  await expect(page.locator('#example-results')).toBeHidden();

  page.once('dialog', dialog => dialog.accept());
  await page.locator('#try-example').click();
  await expect(page.locator('#answer-2')).toHaveValue(example.answers[1]);
  await expect(page.locator('#example-results')).toBeVisible();
  await expect(page.locator('#memo-body')).not.toContainText(answer);
});

test('undo cannot bring a deleted answer into a new session', async ({ page }) => {
  await page.goto(projectPath);
  await page.locator('#brief').fill('Communication');
  const answer = page.locator('#answer-1');
  await answer.fill('I explained the schedule.');
  await page.locator('#build').click();
  await answer.press('ControlOrMeta+a');
  await answer.press('Delete');
  await expect(answer).toHaveValue('');

  await page.locator('#clear').click();
  await page.locator('#brief-select').selectOption('mosaic');
  await answer.press('ControlOrMeta+z');
  expect(await answer.inputValue()).toBe('');
  await answer.fill('I translated a letter.');
  await page.locator('#build').click();
  await expect(page.locator('#memo-body')).toContainText('I translated a letter.');
  await expect(page.locator('#memo-body')).not.toContainText('I explained the schedule.');
});

test('answering AI questions on the example keeps them until the brief changes', async ({ page }) => {
  const questions = ['What information did you share?', 'How did you explain the change?', 'What did you learn?'];
  await page.addInitScript(prompts => {
    Object.defineProperty(navigator, 'gpu', { value: { requestAdapter: async () => ({}) } });
    window.Worker = class {
      postMessage({ action }) {
        const result = action === 'load' ? null : { questions: prompts };
        queueMicrotask(() => this.onmessage({ data: { result } }));
      }
      terminate() {}
    };
  }, questions);
  await page.goto(projectPath);
  const labels = page.locator('.question-text');
  const starters = await labels.allTextContents();
  await page.locator('#try-example').click();
  await page.locator('#enable').click();
  await page.locator('#ask').click();
  await expect(labels).toHaveText(questions);

  await page.locator('#answer-1').fill('I explained a change.');
  expect(await labels.allTextContents()).toEqual(questions);
  await expect(page.locator('#answer-2')).toHaveValue('');
  await expect(page.locator('#answer-3')).toHaveValue('');
  await expect(page.locator('#evidence')).toBeHidden();
  await page.locator('#brief').fill('Initiative');
  await expect(labels).toHaveText(starters);
});
