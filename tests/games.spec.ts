import { expect, test } from '@playwright/test';

test('opens mini-games from mobile navigation and completes a reading round without audio', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.addInitScript(() => {
    Object.defineProperty(window.speechSynthesis, 'getVoices', { value: () => [] });
  });
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('link', { name: 'Games' }).click();
  await page.getByRole('link', { name: /Numbers/ }).click();
  await expect(page.getByRole('radio', { name: 'Listen & choose' })).toBeDisabled();
  await expect(page.getByRole('radio', { name: 'Read & choose' })).toBeChecked();
  await page.getByRole('radio', { name: 'Pinyin' }).check();
  await page.getByRole('radio', { name: /Hard/ }).check();
  await page.getByRole('button', { name: 'Start round' }).click();
  const answers = page.getByRole('group', { name: 'Answers' }).getByRole('button');
  for (let question = 1; question <= 10; question++) {
    await expect(page.getByText(`Question ${question} of 10`)).toBeVisible();
    await expect(answers).toHaveCount(4);
    for (const answer of await answers.all()) expect(Number((await answer.innerText()).replaceAll(',', ''))).toBeGreaterThan(100);
    await expect(page.getByRole('heading', { name: 'Which number is this?' })).toBeFocused();
    await answers.first().click();
    await expect(page.getByRole('status')).toContainText(/Correct!|The correct answer/);
    await page.getByRole('button', { name: question === 10 ? 'See score' : 'Next question' }).click();
  }
  await expect(page.getByRole('heading', { name: 'Round complete' })).toBeFocused();
  await expect(page.getByText(/\/10/)).toBeVisible();
  await page.getByRole('button', { name: 'Round options' }).click();
  await expect(page.getByRole('radio', { name: /Hard/ })).toBeChecked();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('uses a Taiwan voice, replays, and offers reading if playback fails', async ({ page }) => {
  await page.addInitScript(() => {
    class TestUtterance {
      lang = '';
      onerror?: () => void;
      constructor(readonly text: string) {}
    }
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: TestUtterance });
    const speech = window.speechSynthesis;
    Object.defineProperty(speech, 'getVoices', { value: () => [{ lang: 'zh-TW', localService: true }] });
    Object.defineProperty(speech, 'speak', { value: (utterance: TestUtterance) => {
      const root = document.documentElement;
      root.dataset.spoken = utterance.text;
      root.dataset.voice = utterance.lang;
      root.dataset.plays = String(Number(root.dataset.plays || 0) + 1);
      if (root.dataset.plays === '3') utterance.onerror?.();
    } });
  });
  await page.goto('/games/numbers');
  await expect(page.getByRole('radio', { name: 'Listen & choose' })).toBeChecked();
  await page.getByRole('button', { name: 'Start round' }).click();
  const root = page.locator('html');
  await expect(root).toHaveAttribute('data-voice', 'zh-TW');
  await expect(root).toHaveAttribute('data-plays', '1');
  const spoken = await root.getAttribute('data-spoken');
  await page.getByRole('button', { name: 'Listen', exact: true }).click();
  await expect(root).toHaveAttribute('data-plays', '2');
  await expect(root).toHaveAttribute('data-spoken', spoken!);
  await page.getByRole('group', { name: 'Answers' }).getByRole('button', { name: new RegExp(spoken!) }).click();
  await expect(page.getByRole('status')).toContainText('Correct!');
  await page.getByRole('button', { name: 'Next question' }).click();
  await expect(page.getByText('The device voice couldn’t play this number.')).toBeVisible();
  await page.getByRole('button', { name: 'Start a reading round' }).click();
  await expect(page.getByRole('heading', { name: 'Which number is this?' })).toBeVisible();

  await expect(page.getByRole('link', { name: 'Mini-games' })).toHaveCount(0);
  await page.getByRole('button', { name: 'End round' }).click();
  await expect(page).toHaveURL(/\/games\/numbers$/);
  await expect(page.getByRole('button', { name: 'Start round' })).toBeFocused();
  await page.getByRole('radio', { name: 'Listen & choose' }).check();
  const characters = page.getByRole('checkbox', { name: 'Characters' });
  const pinyin = page.getByRole('checkbox', { name: 'Pinyin' });
  const digits = page.getByRole('checkbox', { name: 'Digits' });
  await digits.check();
  await characters.uncheck();
  await pinyin.uncheck();
  await expect(digits).toBeChecked();
  await expect(digits).toBeDisabled();
  await page.getByRole('button', { name: 'Start round' }).click();
  const answers = page.getByRole('group', { name: 'Answers' }).getByRole('button');
  await expect(answers).toHaveText(Array.from({ length: 4 }, () => /^\d+$/));
  await page.getByRole('button', { name: 'End round' }).click();
  await expect(digits).toBeChecked();
  await expect(characters).not.toBeChecked();
  await pinyin.check();
  await page.getByRole('button', { name: 'Start round' }).click();
  await expect(answers.first()).toHaveText(/^\d+[a-zāáǎàēéěèīíǐìōóǒòūúǔù ]+$/i);
  await expect(answers.first().locator('[lang="zh-Hant-TW"]')).toHaveCount(0);
  await page.getByRole('button', { name: 'End round' }).click();
  await page.getByRole('link', { name: 'Mini-games' }).click();
  await expect(page).toHaveURL(/\/games$/);
});

test('compares static number audio without an installed voice', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.addInitScript(() => {
    Object.defineProperty(window.speechSynthesis, 'getVoices', { value: () => [] });
  });
  const files: string[] = [];
  page.on('request', request => {
    const pathname = new URL(request.url()).pathname;
    if (pathname.startsWith('/games-audio/')) files.push(pathname);
  });
  await page.goto('/games/numbers');
  await page.getByRole('link', { name: 'Compare audio samples' }).click();
  await expect(page.getByRole('heading', { name: 'Compare number audio' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Device voice for 6,505', exact: true })).toBeDisabled();
  expect(files).toEqual([]);

  const sources = [
    ['Taiwan recording for 4', 'taiwan-4'],
    ['Pre-generated voice for 14', 'synthetic-14'],
    ['Archive recording for 11,111', 'archive-11111'],
  ];
  for (const [label, clip] of sources) {
    const response = page.waitForResponse(response => response.url().endsWith(`/${clip}.mp3`));
    await page.getByRole('button', { name: label, exact: true }).click();
    expect((await response).ok()).toBe(true);
    await expect(page.locator('audio')).toHaveJSProperty('error', null);
  }
  await expect(page.locator('audio')).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole('link', { name: 'Numbers', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Start round' })).toBeVisible();
});
