import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
const key = 'typing-fishing.save';
const fish = JSON.parse(readFileSync('src/data/fish.json', 'utf8')) as {id:string;name:string;englishName:string}[];

for (const language of ['ja', 'en'] as const) for (const width of [1365, 390]) {
  test(`biology details, sources and unchanged game records in ${language} at ${width}px`, async ({ page }) => {
    const ja = language === 'ja', requests: string[] = [], errors: string[] = [];
    page.on('request', request => requests.push(request.url()));
    page.on('pageerror', error => errors.push(error.message));
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('./');
    await page.getByRole('button', { name: '船長をつくる', exact: true }).click();
    await page.getByLabel('ニックネーム').fill('EcologyReview');
    await page.getByRole('button', { name: 'この船長ではじめる', exact: true }).click();
    await expect.poll(() => page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? '{}').profiles?.length, key)).toBe(1);
    await page.evaluate(key => {
      const save = JSON.parse(localStorage.getItem(key)!);
      save.profiles[0].sessions = [{ id: 'ecology-fixture', endedAt: '2026-12-13T00:00:00.000Z', localDate: '2026-12-13', spotId: 'pier', levelId: 'JP1', durationSeconds: 30, mode: 'normal', correct: 1, incorrect: 0, maxCombo: 1, points: 1, accuracy: 100, cpm: 2, normalizedScore: 2, catchRank: 1, catch: {fishId: 'starfish', lengthCm: 25, weightKg: .5}, keyStats: {a: {correct: 1, incorrect: 0}} }];
      localStorage.setItem(key, JSON.stringify(save));
    }, key);
    await page.reload();
    if (!ja) await page.getByTestId('language-switch').first().selectOption('en');
    await page.getByRole('button', { name: ja ? '魚図鑑' : 'Collection', exact: true }).click();
    const before = await page.evaluate(key => localStorage.getItem(key), key);
    const select = page.getByRole('combobox', { name: ja ? '捕獲状況' : 'Discovery status', exact: true });
    for (const id of ['starfish', 'balaenoptera-musculus', 'haliotis-gigantea', 'sepioteuthis-lessoniana', 'saxidomus-purpurata', 'chelonia-mydas', 'otodus-megalodon', 'helicoprion-sp']) {
      if (id !== 'starfish') await select.selectOption('unknown');
      const creature = fish.find(f => f.id === id)!;
      const name = ja ? creature.name : creature.englishName;
      await page.getByRole('button', { name: ja ? `${name}の詳細` : `Details for ${name}`, exact: true }).click();
      const modal = page.locator('.fish-detail-modal'), facts = modal.getByTestId('species-facts');
      for (const heading of ja ? ['生息地', '特徴', '豆知識・観察のヒント'] : ['Habitat', 'Features', 'Facts & observation tips']) await expect(facts.getByRole('heading', { name: heading, exact: true })).toBeVisible();
      if (id === 'starfish') { await expect(modal).toContainText('25.0 cm'); await expect(modal).toContainText('0.500 kg'); await expect(facts).toContainText('50 cm'); }
      else await expect(modal).not.toContainText(ja ? '自己最大重量' : 'Personal best weight');
      if (id === 'balaenoptera-musculus') await expect(facts).toContainText('33.5 m');
      if (id === 'sepioteuthis-lessoniana') await expect(facts.locator('.species-measurements > div').nth(1)).toContainText('400–2,200 g');
      if (id === 'chelonia-mydas') { await expect(facts).toContainText('91.44–121.92 cm'); await expect(facts).toContainText('136.08–158.76 kg'); }
      if (id === 'otodus-megalodon') { await expect(facts).toContainText('15.9 m'); await expect(facts).toContainText('61.56 t'); await expect(facts).toContainText(ja ? '推定' : 'estimate'); }
      if (id === 'helicoprion-sp') { await expect(facts).toContainText('7.62 m'); await expect(facts).toContainText(ja ? '標準体重は未確認' : 'Typical living mass remains unverified'); }
      const source = facts.getByRole('button', { name: ja ? '生態情報の出典' : 'Ecology sources', exact: true });
      await source.click();
      const sources = page.locator('.species-source-modal'); await expect(sources).toBeVisible();
      for (const link of await sources.getByRole('link').all()) { await expect(link).toHaveAttribute('href', /^https:\/\//); await expect(link).toHaveAttribute('rel', 'noopener noreferrer'); await expect(link).toHaveAttribute('referrerpolicy', 'no-referrer'); }
      await page.keyboard.press('Escape'); await expect(sources).toHaveCount(0); await expect(source).toBeFocused();
      if (id === 'balaenoptera-musculus') {
        await facts.scrollIntoViewIfNeeded(); await page.screenshot({ path: `test-results/ecology-${language}-${width}.png` });
        await expect(modal.locator('.comparison-image')).toHaveCount(2); await expect(modal.getByRole('button', { name: ja ? '画像を拡大' : 'Enlarge image', exact: true })).toHaveCount(0);
      }
      expect(await modal.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
      await page.keyboard.press('Escape');
    }
    expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe(before);
    expect(requests.every(url => new URL(url).origin === 'http://127.0.0.1:4173')).toBe(true);
    expect(errors).toEqual([]);
  });
}
