import { test, expect } from '@playwright/test';
import { installExistingLibrary } from './library-fixture';
import { createPreviewSample } from '../src/lib/preview-sample';

test('empty experiment preview gets a persistent sample and can immediately practise', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.set-open')).toContainText('Mandarin · sample set');
    await page.getByRole('button', { name: 'Study cards', exact: true }).click();
    await page.getByRole('button', { name: 'Writing', exact: true }).click();
    await page.getByRole('button', { name: 'Start writing', exact: true }).click();
    await expect(page.locator('.writing-instructions')).toContainText('0 / 1 strokes');
    await expect(page.locator('.writing-prompt h1')).toHaveText('one');
    await page.reload();
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('mori-v2:guest')!).state);
    expect(saved.entries).toHaveLength(23); expect(saved.sets).toHaveLength(1); expect(saved.folders).toHaveLength(1);
});

test('a previously saved empty preview library also receives the sample', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('mori-v2:guest', JSON.stringify({ state: { folders: [], sets: [], entries: [], progress: {}, stars: {} }, pending: false, baseRevision: null })));
    await page.goto('/');
    await expect(page.locator('.set-open')).toContainText('Mandarin · sample set');
});

test('existing preview vocabulary is preserved without adding samples', async ({ page }) => {
    await installExistingLibrary(page);
    await page.goto('/');
    await expect(page.locator('.set-open')).toHaveCount(1);
    await expect(page.locator('.set-open')).toContainText('Unit 1');
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('mori-v2:guest')!).state);
    expect(saved.entries).toHaveLength(55);
    expect(saved.entries.some((entry: {id: string}) => entry.id.startsWith('writing-preview-sample'))).toBe(false);
});


test('an empty saved study view selects the newly added sample', async ({ page }) => {
    await page.addInitScript(() => {
        localStorage.setItem('mori-v2:guest', JSON.stringify({ state: { folders: [], sets: [], entries: [], progress: {}, stars: {} }, pending: false, baseRevision: null }));
        sessionStorage.setItem('mori-view:guest', JSON.stringify({ screen: 'setup', selectedSets: [] }));
    });
    await page.goto('/');
    await expect(page.locator('#study-set')).toHaveValue('writing-preview-sample');
    await page.getByRole('button', { name: 'Writing', exact: true }).click();
    await page.getByRole('button', { name: 'Start writing', exact: true }).click();
    await expect(page.locator('.writing-instructions')).toContainText('0 / 1 strokes');
});

test('recorded audio stays behind reveal, is playable offline and leaves study progress alone', async ({ page, context }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.evaluate(async () => {
        await navigator.serviceWorker.ready;
        if (navigator.serviceWorker.controller) return;
        await new Promise<void>(resolve => navigator.serviceWorker.addEventListener('controllerchange', () => resolve(), { once: true }));
    });
    await page.getByRole('button', { name: 'Study cards', exact: true }).click();
    await page.getByRole('button', { name: 'Start studying', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Listen to 一', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Reveal answer', exact: true }).click();
    const listen = page.getByRole('button', { name: 'Listen to 一', exact: true });
    await expect(listen).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(page.locator('.flashcard-reference a[href="/pronunciation/credits.html"]')).toHaveCount(0);
    await listen.hover();
    await expect(listen).toHaveCSS('background-color', 'rgb(247, 249, 246)');
    await expect(listen).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
    const recording = page.waitForResponse(response => response.url().endsWith('/yi1.mp3') && response.status() < 300);
    await listen.press('Enter');
    await recording;
    await expect(page.getByRole('button', { name: 'Hide answer', exact: true })).toBeVisible();
    await expect(page.locator('.session-header')).toContainText('1 / 20');
    await expect(listen).toHaveAttribute('aria-pressed', 'false');
    await page.getByText('Character details', { exact: true }).click();
    await expect(page.getByRole('link', { name: 'Taiwan Mandarin recordings', exact: true })).toHaveAttribute('href', '/pronunciation/credits.html');
    const readings = page.getByRole('group', { name: 'Character pronunciation' });
    await expect(readings.getByRole('button', { name: 'Listen to 一, yī', exact: true })).toBeVisible();
    await expect(readings.getByRole('button', { name: 'Listen to 一, yì', exact: true })).toHaveCount(0);
    await readings.getByText('Other readings', { exact: true }).click();
    await expect(readings.getByRole('button', { name: 'Listen to 一, yì', exact: true })).toBeVisible();
    await expect(page.getByRole('img', { name: 'Stroke order for 一: 1 of 1 strokes' })).toBeVisible();
    await expect.poll(() => page.evaluate(async () =>
        Boolean(await caches.match('/pronunciation/cns-20250113/yi1.mp3')))).toBe(true);
    await context.setOffline(true);
    const range = await page.evaluate(async () => {
        const response = await fetch('/pronunciation/cns-20250113/yi1.mp3', { headers: { Range: 'bytes=0-31' } });
        return { status: response.status, bytes: (await response.arrayBuffer()).byteLength };
    });
    expect(range).toEqual({ status: 206, bytes: 32 });
    await page.getByRole('button', { name: 'Hide answer', exact: true }).click();
    await expect(listen).toHaveCount(0);
    expect(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('mori-v2:guest')!).state.progress))).toEqual([]);
});

test('word editor uses a local Mandarin voice and cancels speech when the word changes', async ({ page }) => {
    await page.addInitScript(() => {
        const speech = window.speechSynthesis;
        const log: string[] = [];
        Object.assign(window, { pronunciationTestLog: log });
        Object.defineProperty(window, 'SpeechSynthesisUtterance', {
            value: class { constructor(readonly text: string) {} },
        });
        Object.defineProperty(speech, 'getVoices', { value: () => Reflect.get(window, 'testLocalVoicesEnabled') ? [
            { lang: 'zh-CN', localService: true },
            { lang: 'zh-TW', localService: true },
        ] : [] });
        Object.defineProperty(speech, 'speak', { value: (utterance: SpeechSynthesisUtterance) =>
            log.push(`${utterance.lang}:${utterance.text}`) });
        Object.defineProperty(speech, 'cancel', { value: () => log.push('stopped') });
    });
    await page.goto('/');
    await page.locator('.set-open').click();
    await page.getByRole('button', { name: 'Add word', exact: true }).click();
    const word = page.getByLabel('Traditional Chinese', { exact: true });
    await word.fill('銀行');
    await page.getByLabel('Pinyin', { exact: true }).fill('yín háng');
    const listen = page.getByRole('button', { name: 'Listen to 銀行', exact: true });
    await expect(listen).toHaveText('Listen · device voice');
    await listen.click();
    await expect(page.getByText('Install a Mandarin voice on this device to use playback.')).toBeVisible();
    await page.evaluate(() => Reflect.set(window, 'testLocalVoicesEnabled', true));
    await listen.click();
    await expect(listen).toHaveAttribute('aria-pressed', 'true');
    await word.fill('行');
    expect(await page.evaluate(() => Reflect.get(window, 'pronunciationTestLog'))).toEqual(['zh-TW:銀行', 'stopped']);
    await expect(listen).toHaveCount(0);
    await page.getByRole('button', { name: 'Close dialog' }).click();
    await expect(page.locator('.word-row')).toHaveCount(23);
});


test('updates the existing sample once and shows word, sentence and unavailable audio in study', async ({ page }) => {
    const sample = createPreviewSample();
    sample.entries[0].english = 'saved translation';
    await page.addInitScript(({ entries, set, folder }) => {
        if (localStorage.getItem('mori-v2:guest')) return;
        localStorage.setItem('mori-v2:guest', JSON.stringify({
            state: { entries, sets: [set], folders: [folder], progress: {}, stars: {} },
            pending: false,
            baseRevision: null,
        }));
    }, sample);
    await page.goto('/');
    await page.locator('.set-open').click();
    const rows = page.locator('.word-row');
    await expect(rows).toHaveCount(23);
    await expect(rows.nth(0)).toContainText('saved translation');
    await expect(rows.nth(3)).toContainText('銀行');
    await expect(rows.nth(4)).toContainText('我今天想喝珍珠奶茶。');
    await expect(rows.nth(5)).toContainText('龘');
    await page.reload();
    await expect(rows).toHaveCount(23);
    await page.getByRole('button', { name: 'Study set', exact: true }).click();
    await page.getByRole('button', { name: 'Start studying', exact: true }).click();
    const reveal = page.getByRole('button', { name: 'Reveal answer', exact: true });
    for (let step = 0; step < 3; step++) {
        await reveal.click();
        await page.getByRole('button', { name: 'Still learning', exact: true }).click();
    }
    for (const text of ['銀行', '我今天想喝珍珠奶茶。']) {
        await reveal.click();
        await expect(page.getByRole('button', { name: `Listen to ${text}`, exact: true })).toHaveText('Listen · device voice');
        if (text === '我今天想喝珍珠奶茶。') {
            await page.getByText('Character details', { exact: true }).click();
            await page.getByRole('button', { name: 'Explore 喝', exact: true }).click();
            const reference = page.getByRole('article', { name: 'Character reference for 喝' });
            await expect(reference.locator('header')).toContainText('drink');
            await expect(reference.locator('header')).toContainText('hē On this card');
            const readings = reference.getByRole('group', { name: 'Character pronunciation' });
            await expect(readings.getByRole('button', { name: 'Listen to 喝, hē', exact: true })).toBeVisible();
            await expect(readings.getByRole('button')).toHaveCount(1);
            await readings.getByText('Other readings', { exact: true }).click();
            await expect(readings.getByRole('button', { name: 'Listen to 喝, hè', exact: true })).toBeVisible();
            await expect(readings.getByRole('button', { name: 'Listen to 喝, yè', exact: true })).toBeVisible();
        }
        await page.getByRole('button', { name: 'Still learning', exact: true }).click();
    }
    await expect(page.getByText('No audio for this card')).toHaveCount(0);
    await reveal.click();
    await expect(page.getByText('No audio for this card')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Listen to 龘', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Know', exact: true })).toBeEnabled();
});
