/**
 * Reusable CI E2E & Security Verification Suite (Phase 3 & Phase 4)
 * Runs both REST API/Security checks AND headless Playwright browser E2E checks.
 * Usage: `node tests/e2e_security_and_qa.mjs`
 */
import { chromium } from 'playwright';

const API = process.env.API_BASE_URL || 'http://localhost:5000/api/v1';
const WEB = process.env.WEB_BASE_URL || 'http://localhost:5173';

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
}

async function runApiAndSecurityChecks() {
  console.log(`\n[1/2] Running API & Security QA Checks against ${API}...`);

  // 1. Health check
  const health = await fetch(`${API}/health`);
  assert(health.status === 200, `Health check returned ${health.status}`);

  // 2. ReDoS / Malformed regex search protection
  const redosRes = await fetch(`${API}/schemes?search=${encodeURIComponent('((((a+)+)+)+)[')}`);
  assert(redosRes.status === 200, `Regex metacharacter search crashed with ${redosRes.status}`);

  // 3. Unauthorized protected route rejection
  const unauthProfile = await fetch(`${API}/profile`);
  assert(unauthProfile.status === 401, `Unauthenticated /profile returned ${unauthProfile.status}`);

  const unauthAdmin = await fetch(`${API}/admin/audit-logs`);
  assert(unauthAdmin.status === 401, `Unauthenticated /admin/audit-logs returned ${unauthAdmin.status}`);

  // 4. Register, Login, Profile CRUD, Eligibility Evaluation
  const email = `ci_qa_${Date.now()}@example.com`;
  const regRes = await fetch(`${API}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'CI QA Citizen', email, password: 'QaPassword@123' }),
  });
  assert(regRes.status === 201, `Register returned ${regRes.status}`);
  const regJson = await regRes.json();
  const token = regJson.data?.token;
  assert(Boolean(token), 'JWT token missing after registration');

  // 5. Invalid login rejected with 401 (not 500)
  const badLogin = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'WrongPassword!' }),
  });
  assert(badLogin.status === 401, `Invalid login returned ${badLogin.status}`);

  // 6. Citizen cannot access admin endpoints (403)
  const citizenAdmin = await fetch(`${API}/admin/audit-logs`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert(citizenAdmin.status === 403, `Citizen accessing admin returned ${citizenAdmin.status}`);

  // 7. Eligibility evaluation returns structured verdicts
  const evalRes = await fetch(`${API}/eligibility/evaluate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      state: 'Andhra Pradesh',
      isFarmer: true,
      landOwnershipAcres: 2.0,
      isIncomeTaxPayer: false,
      annualIncomeINR: 100000,
    }),
  });
  assert(evalRes.status === 200, `Eligibility evaluate returned ${evalRes.status}`);
  const evalJson = await evalRes.json();
  assert(evalJson.summary?.totalEvaluated > 0, 'No schemes evaluated');

  console.log('✅ All 7 API & Security QA checks passed!');
}

async function runBrowserE2EChecks() {
  console.log(`\n[2/2] Running Headless Playwright Browser E2E Checks against ${WEB}...`);
  const browser = await chromium.launch({ headless: true });

  const consoleErrors = [];
  const pageErrors = [];
  const server500s = [];

  try {
    // --- A. Desktop Viewport (1280x800) ---
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });
    page.on('response', (res) => {
      if (res.status() >= 500) {
        server500s.push(`${res.status()} ${res.url()}`);
      }
    });

    // 1. Landing page renders live MongoDB schemes & has zero horizontal overflow
    await page.goto(`${WEB}/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('text=Central & Andhra Pradesh Scheme Ledger', { timeout: 15000 });
    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    assert(!desktopOverflow, 'Desktop (1280x800) has horizontal overflow on /');

    // 2. Protected routes redirect to /login when unauthenticated
    for (const protectedPath of ['/tracker', '/vault', '/dashboard']) {
      await page.goto(`${WEB}${protectedPath}`, { waitUntil: 'networkidle' });
      assert(page.url().includes('/login'), `Expected ${protectedPath} to redirect to /login, got ${page.url()}`);
    }

    // 3. Full UI Registration flow -> lands on /dashboard
    const uiEmail = `pw_ui_${Date.now()}@example.com`;
    await page.goto(`${WEB}/register`, { waitUntil: 'networkidle' });
    await page.fill('input[placeholder="Kalyan Ram"]', 'Playwright Citizen');
    await page.fill('input[placeholder="kalyan@example.com"]', uiEmail);
    await page.fill('input[placeholder="••••••••"]', 'PwCitizen@123');
    await Promise.all([
      page.waitForURL('**/dashboard', { timeout: 15000 }),
      page.click('button[type="submit"]'),
    ]);
    await page.waitForSelector('text=Welcome back, Playwright Citizen', { timeout: 10000 });

    // 4. Schemes Directory browsing & filtering in DOM
    await page.goto(`${WEB}/schemes`, { waitUntil: 'networkidle' });
    await page.waitForSelector('text=PM Kisan Samman Nidhi', { timeout: 15000 });
    await page.fill('input[placeholder*="Search scheme name"]', 'Annadata');
    await page.waitForSelector('text=Annadata Sukhibhava', { timeout: 10000 });

    // 5. Eligibility Page evaluation in DOM
    await page.goto(`${WEB}/eligibility`, { waitUntil: 'networkidle' });
    await page.waitForSelector('text=Government Scheme Eligibility Verification', { timeout: 10000 });

    // --- B. Mobile Viewport (375x812) ---
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`${WEB}/`, { waitUntil: 'networkidle' });
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    assert(!mobileOverflow, 'Mobile (375x812) has horizontal overflow on /');

    await context.close();

    assert(consoleErrors.length === 0, `Console errors detected: ${consoleErrors.join(' | ')}`);
    assert(pageErrors.length === 0, `Uncaught page errors detected: ${pageErrors.join(' | ')}`);
    assert(server500s.length === 0, `HTTP 5xx responses detected: ${server500s.join(' | ')}`);

    console.log('✅ All Headless Playwright Browser E2E checks passed (Desktop + Mobile, 0 console/page/500 errors)!');
  } finally {
    await browser.close();
  }
}

async function run() {
  await runApiAndSecurityChecks();
  await runBrowserE2EChecks();
}

run().catch((err) => {
  console.error('❌ QA Suite Failed:', err);
  process.exit(1);
});
