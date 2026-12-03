import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import worker from '../../.wrangler/telemetry-test/index.js';

const require = createRequire(import.meta.url);
const { chromium, devices } = require(process.env.PLAYWRIGHT_PACKAGE || 'playwright');
const origin = process.env.TELEMETRY_TEST_ORIGIN || 'http://127.0.0.1:4173';
const telegramCalls = [];
const env = {
  TELEMETRY_ORIGIN: origin,
  TELEGRAM_BOT_TOKEN: '0000000:test',
  TELEGRAM_CHAT_ID: '-1234',
};
globalThis.fetch = async (url, options) => {
  telegramCalls.push({ method: url.split('/').at(-1), ...JSON.parse(options.body) });
  return Response.json({ ok: true, result: { message_id: 42 } });
};

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE });
async function openPage(options = {}, privateVisit = false) {
  const context = await browser.newContext({ reducedMotion: 'reduce', ...options });
  await context.route('**/*', (route) => {
    const { origin: target } = new URL(route.request().url());
    return target === origin ? route.fallback() : route.abort();
  });
  const snapshots = [];
  await context.route('**/api/telemetria', async (route) => {
    const request = route.request();
    snapshots.push(request.postDataJSON());
    const response = await worker.fetch(new Request(request.url(), {
      method: request.method(),
      headers: await request.allHeaders(),
      body: request.postData(),
    }), env);
    await route.fulfill({ status: response.status, body: await response.text() });
  });

  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  if (privateVisit) {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'globalPrivacyControl', { value: true });
    });
  }
  await page.clock.install();
  await page.goto(origin + '/#portfolio');
  return { page, snapshots };
}

function checkSend(page, trigger) {
  return Promise.all([
    page.waitForResponse((response) => new URL(response.url()).pathname === '/api/telemetria' &&
      response.status() === 200),
    trigger(),
  ]);
}

function setHidden(page, hidden) {
  return page.evaluate((value) => {
    Object.defineProperty(document, 'hidden', { configurable: true, value });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
}

try {
  const desktop = await openPage();
  const highlights = desktop.page.getByRole('region', { name: 'Projetos em destaque' });
  assert.deepEqual(await highlights.getByRole('button').evaluateAll((buttons) =>
    buttons.map((button) => button.getAttribute('aria-label'))), [
    'Ver detalhes de N1 GuidePro',
    'Ver detalhes de CVCerto',
    'Ver detalhes de Livro de Receitas 3.0',
  ]);
  const card = highlights.getByRole('button', { name: 'Ver detalhes de N1 GuidePro' });
  await card.focus();
  await card.press('Enter');
  const closeModal = desktop.page.getByRole('button', { name: 'Fechar modal' });
  await closeModal.waitFor();
  await checkSend(desktop.page, () => desktop.page.clock.fastForward(1100));
  assert.deepEqual(desktop.snapshots.at(-1).interactions, ['details:0']);
  assert.equal(telegramCalls.at(-1).method, 'sendMessage');

  const repo = desktop.page.getByRole('link', { name: /Repositório/ });
  const site = desktop.page.getByRole('link', { name: /Visitar/ });
  assert.equal(await repo.getAttribute('href'), 'https://github.com/SirReinato/n1_guide_pro');
  assert.equal(await site.getAttribute('href'), 'https://n1-guide-pro.vercel.app/');
  await repo.click();
  await site.click();
  await checkSend(desktop.page, () => desktop.page.clock.fastForward(1100));
  assert.deepEqual(desktop.snapshots.at(-1).interactions, ['details:0', 'repo:0', 'site:0']);
  assert.equal(telegramCalls.at(-1).method, 'editMessageText');
  assert.equal(telegramCalls.at(-1).message_id, 42);
  await desktop.page.keyboard.press('Escape');
  await closeModal.waitFor({ state: 'hidden' });

  await desktop.page.clock.fastForward(9000);
  await checkSend(desktop.page, () => setHidden(desktop.page, true));
  const beforeHidden = desktop.snapshots.at(-1).visibleSeconds;
  const beforeHiddenCount = desktop.snapshots.length;
  await desktop.page.clock.fastForward(60_000);
  assert.equal(desktop.snapshots.length, beforeHiddenCount);
  await setHidden(desktop.page, false);
  await checkSend(desktop.page, () => desktop.page.clock.fastForward(30_000));
  assert.ok(desktop.snapshots.at(-1).visibleSeconds - beforeHidden < 40);
  assert.ok(desktop.snapshots.at(-1).visibleSeconds - beforeHidden >= 28);

  await highlights.getByRole('button', { name: 'Ver detalhes de CVCerto' }).click();
  await desktop.page.getByRole('heading', { name: 'CVCerto' }).last().waitFor();
  assert.equal(await repo.getAttribute('href'), 'https://github.com/SirReinato/CVCerto');
  assert.equal(await site.count(), 0);
  await desktop.page.keyboard.press('Escape');
  await closeModal.waitFor({ state: 'hidden' });

  const mobile = await openPage(devices['Pixel 7']);
  const cases = desktop.page.getByRole('region', { name: 'Estudos de caso' });
  await cases.getByRole('button', { name: 'Ver detalhes de Peças Mozi' }).click();
  await closeModal.waitFor();
  assert.equal(await desktop.page.locator('a[data-telemetry="repo:2"], a[data-telemetry="site:2"]').count(), 0);
  await desktop.page.keyboard.press('Escape');
  await closeModal.waitFor({ state: 'hidden' });
  await mobile.page.getByRole('button', { name: 'Ver detalhes de N1 GuidePro' }).tap();
  await checkSend(mobile.page, () => mobile.page.clock.fastForward(1100));
  await mobile.page.getByRole('button', { name: 'Fechar modal' }).tap();
  await mobile.page.getByRole('button', { name: 'Fechar modal' }).waitFor({ state: 'hidden' });
  await mobile.page.getByRole('button', { name: 'Abrir menu' }).tap();
  const resume = mobile.page.getByRole('navigation').getByRole('link', { name: 'Download CV' });
  const downloadEvent = mobile.page.waitForEvent('download');
  await checkSend(mobile.page, async () => {
    await resume.tap();
    await mobile.page.clock.fastForward(1500);
  });
  const download = await downloadEvent;
  assert.equal(download.suggestedFilename(), 'curriculo-renato-franca.pdf');
  assert.deepEqual(mobile.snapshots.at(-1).interactions, ['details:0', 'resume']);
  const contact = mobile.page.locator('a[data-telemetry="contact"]');
  await contact.evaluate((element) => {
    element.addEventListener('click', (event) => event.preventDefault(), { once: true });
  });
  await checkSend(mobile.page, async () => {
    await contact.tap();
    await mobile.page.clock.fastForward(1500);
  });
  assert.deepEqual(mobile.snapshots.at(-1).interactions, ['details:0', 'resume', 'contact']);
  await mobile.page.getByRole('region', { name: 'Estudos de caso' })
    .getByRole('button', { name: 'Ver detalhes de Guia Econômico' }).tap();
  await mobile.page.getByRole('button', { name: 'Fechar modal' }).waitFor();
  assert.equal(await mobile.page.locator('a[data-telemetry="repo:1"], a[data-telemetry="site:1"]').count(), 0);

  const privateVisit = await openPage({}, true);
  await privateVisit.page.getByRole('button', { name: 'Ver detalhes de Peças Mozi' }).click();
  await privateVisit.page.clock.fastForward(31_000);
  assert.equal(privateVisit.snapshots.length, 0);
  console.log('Playwright: desktop, toque e download mobile, tempo visível, edição da mensagem e GPC verificados.');
} finally {
  await browser.close();
}
