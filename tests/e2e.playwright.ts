import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const BASE_URL = "http://localhost:3000";
const CHROME_EXE =
  process.env.CHROME_EXE ||
  path.join(
    process.env.LOCALAPPDATA || "",
    "ms-playwright",
    "chromium-1208",
    "chrome-win64",
    "chrome.exe"
  );

const SCREENSHOT_DIR =
  "C:\\Users\\SK\\.gemini\\antigravity\\brain\\92bc8dff-e47d-49f3-b545-7153f07c7274\\scratch\\screenshots";

async function checkNoOverflow(page: import("playwright-core").Page, label: string) {
  const overflow = await page.evaluate(() => {
    return {
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    };
  });
  assert.ok(
    overflow.scrollWidth <= overflow.innerWidth + 1,
    `Horizontal overflow detected on ${label}: scrollWidth=${overflow.scrollWidth} > innerWidth=${overflow.innerWidth}`
  );
}

async function main() {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

  const browser = await chromium.launch({
    executablePath: CHROME_EXE,
    headless: true,
  });

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedRequests: string[] = [];

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      consoleErrors.push(msg.text());
    }
  });
  page.on("pageerror", (err) => {
    pageErrors.push(`${page.url()} -> ${err.message}`);
  });
  page.on("response", (res) => {
    if (res.status() >= 500) {
      failedRequests.push(`${res.status()} ${res.url()}`);
    }
  });

  console.log("1. Testing Landing Page & Viewports (1440, 1024, 768, 375)...");
  await page.goto(BASE_URL, { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: /Discover Them Before Everyone Else/i }).waitFor();
  await checkNoOverflow(page, "Landing 1440px");
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "01-landing-desktop.png"), animations: "disabled" });

  // Test Platform Preview tabs
  await page.getByRole("button", { name: "AI Scoring" }).click();
  await page.getByText(/Transparent 0–100 evaluation/i).waitFor();
  await page.getByRole("button", { name: "Market Gaps" }).click();
  await page.getByText(/separates fact from hypothesis/i).waitFor();
  await page.getByRole("button", { name: "Tracker" }).click();
  await page.getByText("Planning to Apply", { exact: true }).waitFor();

  for (const vp of [
    { width: 1024, height: 768, name: "1024px" },
    { width: 768, height: 1024, name: "768px" },
    { width: 375, height: 812, name: "375px" },
  ]) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await checkNoOverflow(page, `Landing ${vp.name}`);
  }
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "02-landing-mobile.png"), animations: "disabled" });

  // Test mobile menu drawer on 375px
  await page.getByRole("button", { name: "Toggle navigation menu" }).click();
  await page.getByRole("link", { name: "Sign In" }).first().waitFor();
  await page.setViewportSize({ width: 1440, height: 900 });

  console.log("2. Testing Registration & Dashboard Overview...");
  const testEmail = `qa-${Date.now()}@example.com`;
  await page.goto(`${BASE_URL}/register`, { waitUntil: "networkidle" });
  await page.getByLabel("Full name").fill("QA Verification User");
  await page.getByLabel("Email address").fill(testEmail);
  await page.getByLabel("Password").fill("RadarTest123");
  await page.getByRole("button", { name: /Create Account/i }).click();
  await page.waitForURL("**/dashboard**");
  await page.getByRole("heading", { name: "Radar Overview" }).waitFor();
  await checkNoOverflow(page, "Dashboard 1440px");
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "03-dashboard-overview.png"), animations: "disabled" });

  console.log("3. Testing Discover Search, Filtering, and Sorting...");
  await page.goto(`${BASE_URL}/dashboard/discover`, { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Discover Opportunities" }).waitFor();
  await page.getByRole("button", { name: "Scholarships" }).click();
  await page.waitForTimeout(400);
  await page.getByRole("button", { name: "All Categories" }).click();
  await page.waitForTimeout(400);
  await page.getByLabel("Sort opportunities").selectOption("match");
  await page.waitForTimeout(400);
  await page.getByLabel("Search opportunities").fill("Engineer");
  await page.waitForTimeout(500);
  await page.getByLabel("Search opportunities").fill("");
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "04-discover.png"), animations: "disabled" });

  console.log("4. Testing Opportunity Detail, AI Panel, Save, Note, and Tracker...");
  await page.getByRole("link", { name: /Details & AI/i }).first().click();
  await page.waitForURL("**/dashboard/opportunities/**");
  await page.getByText("AI Intelligence Panel").waitFor();
  await page.getByText(/AI Provider API Key Not Configured/i).waitFor();

  // Save opportunity
  await page.getByRole("button", { name: /Save Opportunity/i }).click();
  await page.getByRole("button", { name: /Saved/i }).waitFor();

  // Track application status
  await page.getByLabel("Pipeline status").selectOption("Planning to Apply");
  await page.waitForTimeout(300);

  // Add a private note
  await page.getByPlaceholder(/Add eligibility notes/i).fill("Verify submission checklist.");
  await page.getByRole("button", { name: /Add Note/i }).click();
  await page.getByText("Verify submission checklist.").waitFor();
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "05-opportunity-detail.png"), animations: "disabled" });

  console.log("5. Testing Saved Opportunities & Removal...");
  await page.goto(`${BASE_URL}/dashboard/saved`, { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Saved Opportunities" }).waitFor();
  await page.getByRole("button", { name: "Remove from saved" }).first().click();
  await page.getByText("No saved opportunities yet").waitFor();

  console.log("6. Testing Application Tracking...");
  await page.goto(`${BASE_URL}/dashboard/applications`, { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "My Applications" }).waitFor();
  const statusSelect = page.locator("select").first();
  await statusSelect.selectOption("Applied");
  await page.waitForTimeout(300);

  console.log("7. Testing Market Gaps, Settings Preferences & Notifications...");
  await page.goto(`${BASE_URL}/dashboard/market-gaps`, { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Market Gap Intelligence" }).waitFor();
  await page.getByText("Verified Evidence & Problem Statement").first().waitFor();
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "06-market-gaps.png"), animations: "disabled" });

  await page.goto(`${BASE_URL}/dashboard/settings`, { waitUntil: "networkidle" });
  await page.getByLabel(/Skills/i).fill("TypeScript, Python, React, Machine Learning");
  await page.getByRole("button", { name: /Save Matching Preferences/i }).click();
  await page.getByText(/Matching preferences saved/i).waitFor();

  await page.goto(`${BASE_URL}/dashboard/notifications`, { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: /Notifications & Alerts/i }).waitFor();
  const markAllBtn = page.getByRole("button", { name: /Mark All Read/i });
  if (await markAllBtn.isEnabled()) {
    await markAllBtn.click();
  }

  console.log("8. Testing Responsive Dashboard on Mobile (375px) & Tablet (768px)...");
  for (const vp of [
    { width: 768, height: 1024, name: "768px" },
    { width: 375, height: 812, name: "375px" },
  ]) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: "networkidle" });
    await checkNoOverflow(page, `Dashboard ${vp.name}`);
  }
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "07-dashboard-mobile.png"), animations: "disabled" });
  await page.setViewportSize({ width: 1440, height: 900 });

  console.log("9. Testing Admin Authorization Denial for Regular User...");
  await page.goto(`${BASE_URL}/admin`, { waitUntil: "networkidle" });
  assert.ok(
    page.url().includes("/dashboard"),
    `Expected regular user to be blocked from /admin, got ${page.url()}`
  );
  const apiAdminRes = await page.evaluate(async () => {
    const r = await fetch("/api/admin/overview");
    return r.status;
  });
  assert.equal(apiAdminRes, 403, "Expected /api/admin/overview to return 403 for non-admin user");

  console.log("10. Testing Logout, Forgot/Reset Password, and Admin Login...");
  await page.getByRole("button", { name: /Sign Out/i }).click();
  await page.waitForURL("**/login**");

  // Forgot Password flow (in production mode, token is never leaked in API response)
  await page.goto(`${BASE_URL}/forgot-password`, { waitUntil: "networkidle" });
  await page.getByLabel("Account email").fill(testEmail);
  await page.getByRole("button", { name: /Request Reset Link/i }).click();
  await page
    .getByText(/If an active account matches that email, password reset instructions/i)
    .waitFor();

  // Verify invalid reset token shows clean validation error
  await page.goto(`${BASE_URL}/reset-password?token=invalid-token-1234567890`, {
    waitUntil: "networkidle",
  });
  await page.getByLabel("New password").fill("RadarReset456");
  await page.getByRole("button", { name: /Update Password/i }).click();
  await page.getByText(/Reset token is invalid or has expired/i).waitFor();

  // Login as Admin
  await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
  await page.getByLabel("Email address").fill("admin@opportunityradar.local");
  await page.getByLabel("Password").fill("AdminRadar2026!");
  await page.getByRole("button", { name: /Sign In/i }).click();
  await page.waitForURL("**/dashboard**");

  await page.goto(`${BASE_URL}/admin`, { waitUntil: "networkidle" });
  await page.getByRole("heading", { name: "Platform Administration" }).waitFor();
  await page.getByRole("button", { name: /Data Sources/i }).click();
  await page.getByText("Remotive Remote Jobs API").waitFor();
  await page.getByRole("button", { name: "Jobs & Logs" }).click();
  await page.getByText("Recent Collection Jobs").waitFor();
  await page.getByRole("button", { name: /Users/i }).click();
  await page.getByText(testEmail).waitFor();
  await page.getByRole("button", { name: /System Health & AI/i }).click();
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, "08-admin-console.png"), animations: "disabled" });

  await browser.close();

  const unexpectedConsoleErrors = consoleErrors.filter(
    (msg) => !msg.includes("403 (Forbidden)") && !msg.includes("400 (Bad Request)")
  );

  assert.equal(pageErrors.length, 0, `Uncaught page errors: ${pageErrors.join("; ")}`);
  assert.equal(
    unexpectedConsoleErrors.length,
    0,
    `Unexpected console errors: ${unexpectedConsoleErrors.join("; ")}`
  );
  assert.equal(failedRequests.length, 0, `5xx responses: ${failedRequests.join("; ")}`);

  console.log("ALL PLAYWRIGHT E2E & RESPONSIVE CHECKS PASSED WITH 0 ERRORS!");
}

main().catch((err) => {
  console.error("Playwright QA failed:", err);
  process.exit(1);
});
