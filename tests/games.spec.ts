import { expect, test } from '@playwright/test';

test('opens mini-games from mobile navigation and completes a reading round without audio', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('link', { name: 'Games' }).click();
  await page.getByRole('link', { name: /Numbers/ }).click();
  await page.getByRole('radio', { name: 'Read & choose' }).check();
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

test('offers reading after a recording fails and preserves answer formats on exit', async ({ page }) => {
  await page.route('**/games-audio/v1/*.mp3', route => route.abort());
  await page.goto('/games/numbers');
  await page.getByRole('button', { name: 'Start round' }).click();
  await expect(page.getByText('The recording couldn’t play. Tap Listen to try again.')).toBeVisible();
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

test('plays Taiwan recordings for every Easy number, including zero', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.addInitScript(() => {
    Object.defineProperty(window, 'speechSynthesis', { value: undefined });
  });
  await page.goto('/games/numbers');
  await expect(page.getByText('11 questions')).toBeVisible();
  const start = page.getByRole('button', { name: 'Start round' });
  const answers = page.getByRole('group', { name: 'Answers' }).getByRole('button');
  const values = new Set<number>();
  await page.getByRole('checkbox', { name: 'Digits' }).check();
  await page.getByRole('checkbox', { name: 'Characters' }).uncheck();
  await page.getByRole('checkbox', { name: 'Pinyin' }).uncheck();

  for (let question = 1; question <= 11; question++) {
    const request = page.waitForResponse(response => /\/taiwan-\d+\.mp3$/.test(response.url()));
    await (question === 1 ? start : page.getByRole('button', { name: 'Next question' })).click();
    const response = await request;
    expect(response.ok()).toBe(true);
    const value = Number(response.url().match(/taiwan-(\d+)\.mp3$/)?.[1]);
    values.add(value);
    await answers.getByText(String(value), { exact: true }).click();
    await expect(page.getByRole('status')).toContainText('Correct!');
    if (value === 0) await expect(page.getByRole('status')).toContainText('líng');
  }
  expect([...values].sort((left, right) => left - right)).toEqual(Array.from({ length: 11 }, (_, value) => value));
  await page.getByRole('button', { name: 'See score' }).click();
  await expect(page.getByText('11/11')).toBeVisible();
});

test('plays archive recordings at Medium and Hard and can replay them', async ({ page }) => {
  await page.addInitScript(() => {
    const BrowserAudio = window.Audio;
    window.Audio = new Proxy(BrowserAudio, {
      construct(target, args) {
        const audio = Reflect.construct(target, args) as HTMLAudioElement;
        audio.addEventListener('playing', () => document.documentElement.dataset.playing = audio.src);
        audio.addEventListener('pause', () => delete document.documentElement.dataset.playing);
        return audio;
      },
    });
  });
  await page.goto('/games/numbers');
  const root = page.locator('html');
  const listen = page.getByRole('button', { name: 'Listen', exact: true });
  for (const [difficulty, min] of [['Medium', 11], ['Hard', 101]] as const) {
    await page.getByRole('radio', { name: new RegExp(difficulty) }).check();
    const request = page.waitForResponse(response => /\/archive-\d+\.mp3$/.test(response.url()));
    await page.getByRole('button', { name: 'Start round' }).click();
    const response = await request;
    expect(response.ok()).toBe(true);
    const source = response.url();
    expect(Number(source.match(/archive-(\d+)\.mp3$/)?.[1])).toBeGreaterThanOrEqual(min);
    await expect(root).toHaveAttribute('data-playing', source);
    await listen.click();
    await expect(root).toHaveAttribute('data-playing', source);
    await page.getByRole('button', { name: 'End round' }).click();
    await expect(root).not.toHaveAttribute('data-playing');
  }
  expect((await page.goto('/games/numbers/audio'))?.status()).toBe(404);
});
