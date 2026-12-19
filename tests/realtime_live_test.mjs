/**
 * Real-Time Interactive Headed Browser E2E & Telemetry Verification
 * Usage: `node tests/realtime_live_test.mjs`
 */
import { chromium } from 'playwright';

const WEB = process.env.WEB_BASE_URL || 'http://localhost:5173';
const API_PREFIX = '/api/v1';

// Minimal valid 1x1 transparent PNG for real OCR + AES-256-GCM vault upload test
const SAMPLE_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
}

async function run() {
  const browser = await chromium.launch({
    headless: false,
    slowMo: 250,
  });

  const context = await browser.newContext({
    viewport: { width: 1366, height: 860 },
    acceptDownloads: true,
  });
  const page = await context.newPage();

  const consoleErrors = [];
  const pageErrors = [];
  const server500s = [];
  const requestStartMap = new Map();
  const apiTimings = [];
  const stepTimings = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });
  page.on('request', (req) => {
    if (req.url().includes(API_PREFIX)) {
      requestStartMap.set(req, Date.now());
    }
  });
  page.on('response', (res) => {
    if (res.status() >= 500) {
      server500s.push(`${res.status()} ${res.url()}`);
    }
    if (res.url().includes(API_PREFIX)) {
      const start = requestStartMap.get(res.request());
      const durationMs = start ? Date.now() - start : 0;
      const urlObj = new URL(res.url());
      apiTimings.push({
        method: res.request().method(),
        path: urlObj.pathname.replace('/api/v1', ''),
        status: res.status(),
        durationMs,
      });
    }
  });

  // Accept browser confirm() dialogs (used by delete buttons in Tracker & Vault)
  page.on('dialog', async (dialog) => {
    await dialog.accept();
  });

  try {
    // 1. Live User Registration & Session Persistence
    let t0 = Date.now();
    const email = `live_qa_${Date.now()}@example.com`;
    await page.goto(`${WEB}/register`, { waitUntil: 'networkidle' });
    await page.fill('input[placeholder="Kalyan Ram"]', 'Live QA Citizen');
    await page.fill('input[placeholder="kalyan@example.com"]', email);
    await page.fill('input[placeholder="••••••••"]', 'LiveQa@12345');
    await Promise.all([
      page.waitForURL('**/dashboard', { timeout: 15000 }),
      page.click('button[type="submit"]'),
    ]);
    await page.waitForSelector('text=Welcome back, Live QA Citizen', { timeout: 10000 });
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('text=Welcome back, Live QA Citizen', { timeout: 10000 });
    stepTimings.push({ step: '1. Registration & Session Persistence', durationMs: Date.now() - t0, status: 'PASS' });

    // 2. Real-Time Scheme Search, Detail View & Eligibility Flow
    t0 = Date.now();
    await page.goto(`${WEB}/schemes`, { waitUntil: 'networkidle' });
    await page.waitForSelector('text=PM Kisan Samman Nidhi', { timeout: 15000 });
    await page.fill('input[placeholder*="Search scheme name"]', 'Annadata');
    await page.waitForSelector('text=Annadata Sukhibhava', { timeout: 10000 });
    await page.click('a[href="/schemes/annadata-sukhibhava"]:has-text("Details & Rules")');
    await page.waitForURL('**/schemes/annadata-sukhibhava', { timeout: 10000 });
    await page.waitForSelector('text=Approved Deterministic Rules', { timeout: 10000 });

    await page.goto(`${WEB}/eligibility`, { waitUntil: 'networkidle' });
    await page.waitForSelector('text=Government Scheme Eligibility Verification', { timeout: 10000 });
    await page.click('button:has-text("Ad-Hoc Evaluation")');
    const [evalResponse] = await Promise.all([
      page.waitForResponse((r) => r.url().includes('/eligibility/evaluate') && r.status() === 200),
      page.click('button:has-text("Re-Evaluate Rules")'),
    ]);
    const evalJson = await evalResponse.json();
    assert(evalJson.summary?.totalEvaluated > 0, 'Eligibility API returned 0 evaluated schemes');
    await page.waitForSelector('text=Total Inspected', { timeout: 10000 });
    stepTimings.push({ step: '2. Scheme Search, Detail & Eligibility', durationMs: Date.now() - t0, status: 'PASS' });

    // 3. Real-Time Application Tracker CRUD + Reload Persistence
    t0 = Date.now();
    await page.goto(`${WEB}/tracker`, { waitUntil: 'networkidle' });
    await page.click('button:has-text("Track")');
    await page.waitForSelector('text=Select Welfare Scheme', { timeout: 10000 });
    await page.locator('form select').first().selectOption({ index: 1 });
    const refNo = `AP-LIVE-${Date.now()}`;
    await page.fill('input[placeholder*="AP-YSRRB"]', refNo);
    await Promise.all([
      page.waitForResponse((r) => r.url().includes('/applications') && r.request().method() === 'POST' && r.status() === 201),
      page.click('button[type="submit"]'),
    ]);
    await page.waitForSelector(`text=${refNo}`, { timeout: 10000 });
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector(`text=${refNo}`, { timeout: 10000 });
    // Advance stage
    const advanceBtn = page.locator('button:has-text("Advance")').first();
    if (await advanceBtn.count()) {
      await Promise.all([
        page.waitForResponse((r) => r.url().includes('/status') && r.status() === 200),
        advanceBtn.click(),
      ]);
    }
    stepTimings.push({ step: '3. Application Tracker CRUD & Persistence', durationMs: Date.now() - t0, status: 'PASS' });

    // 4. Real-Time Document Vault Upload, Verification Gate, AES-256-GCM Download & Delete
    t0 = Date.now();
    await page.goto(`${WEB}/vault`, { waitUntil: 'networkidle' });
    await page.setInputFiles('#docFile', {
      name: 'sample_patta.png',
      mimeType: 'image/png',
      buffer: Buffer.from(SAMPLE_PNG_BASE64, 'base64'),
    });
    await Promise.all([
      page.waitForResponse((r) => r.url().includes('/vault/upload') && r.status() === 201),
      page.click('button:has-text("Upload & Encrypt")'),
    ]);
    await page.waitForSelector('button:has-text("Confirm & Sync to My Profile")', { timeout: 15000 });
    await Promise.all([
      page.waitForResponse((r) => r.url().includes('/confirm') && r.status() === 200),
      page.click('button:has-text("Confirm & Sync to My Profile")'),
    ]);
    await page.waitForSelector('text=sample_patta.png', { timeout: 10000 });
    // Download decrypted file
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.click('button[title="Download Decrypted File"]'),
    ]);
    assert(download.suggestedFilename().includes('sample_patta.png'), 'Unexpected decrypted download filename');
    // Delete cleanly
    await Promise.all([
      page.waitForResponse((r) => r.url().includes('/vault/') && r.request().method() === 'DELETE' && r.status() === 200),
      page.click('button[title="Delete from Vault"]'),
    ]);
    stepTimings.push({ step: '4. Document Vault Upload, Decrypt & Delete', durationMs: Date.now() - t0, status: 'PASS' });

    // 5. Real-Time AI Chat Assistant (/assistant)
    t0 = Date.now();
    await page.goto(`${WEB}/assistant`, { waitUntil: 'networkidle' });
    const chatInput = page.locator('form input[type="text"]');
    await chatInput.fill('I am a farmer in Andhra Pradesh with 2 acres of land and annual income 100000');
    const [chatRes] = await Promise.all([
      page.waitForResponse((r) => r.url().includes('/chat/message') && r.status() === 200),
      page.click('form button[type="submit"]'),
    ]);
    const chatJson = await chatRes.json();
    assert(Boolean(chatJson.data?.reply), 'Chat assistant returned empty reply');
    await page.waitForSelector('text=Annadata Sukhibhava', { timeout: 10000 });
    stepTimings.push({ step: '5. AI Chat Assistant Grounded Reply', durationMs: Date.now() - t0, status: 'PASS' });

    // Assert zero errors
    assert(consoleErrors.length === 0, `Console errors: ${consoleErrors.join(' | ')}`);
    assert(pageErrors.length === 0, `Page errors: ${pageErrors.join(' | ')}`);
    assert(server500s.length === 0, `HTTP 5xx responses: ${server500s.join(' | ')}`);

    console.log('\n=== REAL-TIME STEP TELEMETRY ===');
    console.table(stepTimings);
    console.log('\n=== API ENDPOINT LATENCIES (ms) ===');
    console.table(apiTimings);
    console.log('\n✅ ALL REAL-TIME HEADED LIVE BROWSER TESTS PASSED (0 console/page/500 errors)!');
  } catch (err) {
    console.error('\n--- FAILURE DIAGNOSTICS ---');
    console.error('Current URL:', page.url());
    console.error('Console Errors:', consoleErrors);
    console.error('Page Errors:', pageErrors);
    console.error('HTTP 5xx:', server500s);
    console.table(apiTimings);
    throw err;
  } finally {
    await context.close();
    await browser.close();
  }
}

run().catch((err) => {
  console.error('❌ Real-Time Live Test Failed:', err);
  process.exit(1);
});
