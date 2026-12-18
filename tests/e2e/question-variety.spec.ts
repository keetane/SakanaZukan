import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Question } from '../../src/types';
import { romajiGroups } from '../../src/features/typing/romaji';
import { createRandomStream } from '../../src/utils/random';
const questions = JSON.parse(readFileSync('src/data/questions/questions.json', 'utf8')) as Question[];
const meanings = JSON.parse(readFileSync('src/data/questions/meanings.ja.json', 'utf8')) as Record<string, string>;
function firstQuestion(level: string, seed: number) {
  const pool = questions.filter(q => q.levelId === level), rng = createRandomStream(seed);
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool[0];
}

for (const level of ['JP8', 'EN6'] as const) {
  const target = questions.filter(q => q.levelId === level && q.id.includes('-variety-')).sort((a, b) => b.reading.length - a.reading.length)[0];
  let seed = 1;
  while (firstQuestion(level, seed).id !== target.id && seed < 10000) seed++;
  if (seed === 10000) throw new Error(`No test seed for ${target.id}`);
  for (const width of [390, 1365]) test(`new long ${level} text remains playable at ${width}px`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(seed => {
      const original = Crypto.prototype.getRandomValues;
      Crypto.prototype.getRandomValues = function<T extends ArrayBufferView | null>(values: T): T {
        if (values instanceof Uint32Array && values.length === 1) { values[0] = seed; return values; }
        if (values === null) throw new TypeError('Expected a typed array');
        return original.call(this, values) as T;
      };
    }, seed);
    await page.setViewportSize({ width, height: 1000 });
    await page.clock.install(); await page.goto('./');
    await page.getByRole('button', { name: '船長をつくる', exact: true }).click();
    await page.getByLabel('ニックネーム').fill('NewStories');
    await page.getByRole('button', { name: 'この船長ではじめる', exact: true }).click();
    await page.getByRole('button', { name: '釣りにでかける', exact: true }).click();
    await page.locator('.level-card').nth(level === 'JP8' ? 7 : 13).click();
    await page.getByRole('button', { name: /^30/ }).click();
    await page.getByRole('button', { name: '釣りをはじめる', exact: true }).click();
    const notice = page.getByRole('button', { name: 'キーボードでプレイする', exact: true });
    if (await notice.isVisible()) await notice.click();
    await page.clock.runFor(2300);
    await expect(page.getByTestId('start-signal')).toHaveAttribute('data-state', 'ready');
    await expect(page.getByTestId('question')).toHaveText(target.display);
    if (level === 'EN6') await expect(page.getByTestId('question-meaning')).toContainText(meanings[target.id as keyof typeof meanings]);
    await expect(page.getByTestId('remaining-time')).toHaveText('30');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `test-results/new-story-${level}-${width}.png`, fullPage: true });
    await page.getByTestId('typing-area').focus();
    await page.keyboard.type(target.inputType === 'literal' ? target.reading : romajiGroups(target.reading).map(group => group[0]).join(''));
    await expect(page.getByTestId('question')).not.toHaveText(target.display);
    const nextText = await page.getByTestId('question').innerText();
    const next = questions.find(q => q.levelId === level && q.display === nextText)!;
    expect(next).toBeDefined();
    if (level === 'EN6') await expect(page.getByTestId('question-meaning')).toContainText(meanings[next.id as keyof typeof meanings]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(errors).toEqual([]);
  });
}
