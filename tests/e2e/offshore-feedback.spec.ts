import { test, expect } from '@playwright/test';
const key = 'typing-fishing.save';
for (const [width, language, muted, spot] of [[1365, 'ja', false, 'offshore'], [390, 'en', false, 'offshore'], [390, 'ja', true, 'offshore'], [1365, 'ja', false, 'diving'], [1365, 'ja', false, 'deep'], [390, 'en', false, 'deep']] as const) {
  test(`boat and per-key feedback ${width}px ${language} muted=${muted} ${spot}`, async ({ page }) => {
    const ja = language === 'ja', errors: string[] = [], requests: string[] = [];
    page.on('pageerror', e => errors.push(e.message)); page.on('request', r => requests.push(r.url()));
    await page.addInitScript(() => {
      const target = window as unknown as { soundEvents: string[]; soundsDecoded: number };
      target.soundEvents = []; target.soundsDecoded = 0;
      const create = AudioContext.prototype.createBufferSource;
      AudioContext.prototype.createBufferSource = function() {
        const source = create.call(this), start = source.start;
        source.start = function(...args: Parameters<AudioBufferSourceNode['start']>) {
          const d = source.buffer?.duration ?? 0;
          target.soundEvents.push(Math.abs(d - .096) < .001 ? 'reel' : Math.abs(d - .078) < .001 ? 'miss' : Math.abs(d - .95) < .001 ? 'start' : 'other');
          return start.apply(source, args);
        }; return source;
      };
      const decode = AudioContext.prototype.decodeAudioData;
      AudioContext.prototype.decodeAudioData = function(bytes: ArrayBuffer) {
        return decode.call(this, bytes).then(buffer => { target.soundsDecoded++; return buffer; });
      };
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function() {
        const name = this.src.split('/').at(-1)?.replace('.wav', '');
        if (name && ['reel', 'miss', 'start'].includes(name)) target.soundEvents.push(name);
        return play.call(this);
      };
    });
    await page.setViewportSize({ width, height: 1000 }); await page.clock.install(); await page.goto('./');
    await page.getByRole('button', { name: '船長をつくる', exact: true }).click(); await page.getByLabel('ニックネーム').fill('BoatFeedback'); await page.getByRole('button', { name: 'この船長ではじめる', exact: true }).click();
    await expect.poll(() => page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? '{}').profiles?.length, key)).toBe(1);
    await page.evaluate(({key, muted}) => { const save = JSON.parse(localStorage.getItem(key)!); save.profiles[0].unlockedSpotIds = ['pier','beach','rocks','diving','offshore','deep']; save.profiles[0].settings.effectsMuted = muted; save.profiles[0].settings.ambientMuted = true; localStorage.setItem(key, JSON.stringify(save)); }, { key, muted });
    await page.reload(); if (!ja) await page.getByTestId('language-switch').first().selectOption('en');
    await page.getByRole('button', { name: ja ? '釣りにでかける' : 'Go fishing', exact: true }).click(); await page.locator('.spot-card').nth(spot === 'diving' ? 3 : spot === 'deep' ? 5 : 4).click(); await page.locator('.level-card').nth(2).click(); await page.getByRole('button', { name: /^30/ }).click();
    await page.getByRole('button', { name: ja ? spot === 'diving' ? '素潜りをはじめる' : '釣りをはじめる' : 'Start fishing', exact: true }).click();
    const keyboard = page.getByRole('button', { name: ja ? 'キーボードでプレイする' : 'Play with a keyboard', exact: true }); if (await keyboard.isVisible()) await keyboard.click();
    const scene = page.getByTestId('pixel-scene'); await expect(page.locator('.immersive-scene')).toHaveAttribute('data-renderer', '2d'); await page.clock.runFor(2300);
    if (spot === 'offshore' || spot === 'deep') { await expect(scene).toHaveAttribute('data-background', spot === 'deep' ? 'backgrounds/stage_deep_sea.png' : 'backgrounds/stage_offshore_boat.png'); await expect(scene).toHaveAttribute('data-actor', 'boat-angler'); }
    const cue = page.getByTestId('start-signal'); await expect(cue).toHaveAttribute('data-state', 'ready'); await expect(cue).toContainText(ja ? '準備OK' : 'Ready');
    await page.clock.fastForward(60000); await expect(page.getByTestId('remaining-time')).toHaveText('30'); await page.getByTestId('typing-area').focus(); await page.keyboard.press('Shift'); await expect(cue).toHaveAttribute('data-state', 'ready');
    await expect.poll(() => page.evaluate(() => (window as unknown as { soundsDecoded: number }).soundsDecoded)).toBe(7);
    await page.screenshot({ path: `test-results/offshore-ready-${width}-${language}-${spot}-${muted}.png`, fullPage: true });
    const before = await page.getByTestId('typing-area').boundingBox(), keyboardBefore = await page.locator('.keyboard-guide').boundingBox();
    await page.keyboard.type(await page.getByTestId('next-key').innerText()); await expect(cue).toHaveAttribute('data-state', 'started'); await expect(cue).toContainText(ja ? 'スタート！' : 'Start!');
    const after = await page.getByTestId('typing-area').boundingBox(), keyboardAfter = await page.locator('.keyboard-guide').boundingBox(); expect(after!.y).toBeCloseTo(before!.y, 0); expect(keyboardAfter!.y).toBeCloseTo(keyboardBefore!.y, 0);
    await page.screenshot({ path: `test-results/offshore-start-${width}-${language}-${spot}-${muted}.png`, fullPage: true });
    for (let i = 1; i < 15; i++) { const next = await page.getByTestId('next-key').innerText(); await page.keyboard.type(next === '␣' ? ' ' : next); }
    const next = await page.getByTestId('next-key').innerText(); await page.keyboard.type((next === 'z' ? 'q' : 'z').repeat(3));
    const events = () => page.evaluate(() => (window as unknown as { soundEvents: string[] }).soundEvents);
    expect((await events()).filter(x => x === 'reel')).toHaveLength(muted ? 0 : 15); expect((await events()).filter(x => x === 'miss')).toHaveLength(muted ? 0 : 3); expect((await events()).filter(x => x === 'start')).toHaveLength(muted ? 0 : 1);
    await page.clock.runFor(1300); await expect(cue).toHaveCount(0); await page.getByRole('button', { name: ja ? '一時停止' : 'Pause', exact: true }).click(); await page.getByRole('button', { name: ja ? 'つづける' : 'Resume', exact: true }).click();
    expect((await events()).filter(x => x === 'start')).toHaveLength(muted ? 0 : 1); expect(errors).toEqual([]); expect(requests.every(url => new URL(url).origin === 'http://127.0.0.1:4173')).toBe(true); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
