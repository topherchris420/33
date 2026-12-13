// Serve the repository root, then run node tests/lab_browser/evidence-summary.mjs [base-url].
// Set CHROMIUM_EXECUTABLE to use a local binary instead of Playwright's bundled one.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";

const { chromium } = createRequire(import.meta.url)("playwright");
const url = (process.argv[2] || "http://localhost:8102") + "/lab/observatory.html";
const record = JSON.parse(readFileSync(new URL("../../lab/data/evidence.json", import.meta.url)));
const c = record.counts;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE });
test.after(() => browser.close());

async function open(t, { setup, hash = "", ...options } = {}) {
  const page = await browser.newPage(options);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  await setup?.(page);
  await page.goto(url + hash);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

test("the text key, dial and measurement totals match the published counts", async t => {
  const page = await open(t);
  await page.waitForSelector('body[data-ready="true"]');
  const values = await page.locator("#hero-stats .stat").evaluateAll(items =>
    Object.fromEntries(items.map(el => [el.querySelector("span").textContent, el.querySelector("b").textContent])));
  assert.equal(values.claims, String(c.claims));
  assert.equal(values["accepted physical measurements"], String(c.accepted_physical_measurements));
  assert.equal(values["predictions not measured"], `${c.predictions_not_measured}/${c.predictions_total}`);
  assert.equal(values["discrepancies open"], `${c.discrepancies_open}/${c.discrepancies_total}`);
  assert.equal(values["files with recorded checksums"], String(c.artifacts));
  for (const [key, count] of Object.entries(c.claim_status)) {
    assert.equal(await page.locator(`[data-status="${key}"] .dial-sector`).count(), count);
    if (count) assert.equal(values[record.vocabulary.claim_statuses[key][0].toLowerCase()], String(count));
  }
});

test("the summary reflows across phone, tablet and desktop widths", async t => {
  const page = await open(t, { reducedMotion: "reduce" });
  await page.waitForSelector('body[data-ready="true"]');
  for (const width of [320, 360, 390, 640, 641, 820, 880, 881, 1024, 1241, 1440, 1541, 1800]) {
    await page.setViewportSize({ width, height: 844 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    for (const button of await page.locator(".summary-actions button").all()) {
      assert.ok((await button.boundingBox()).height >= 44);
    }
  }
});

test("the reading guide works from the keyboard with scripts disabled", async t => {
  const page = await open(t, { javaScriptEnabled: false });
  await page.locator(".obs-guide summary").press("Enter");
  assert.ok(await page.getByText(/weather forecast/).isVisible());
  assert.ok(await page.getByText(/Read the labels on GitHub/).isVisible());
  assert.ok(await page.locator(".obs-actions").isHidden());
  assert.ok(await page.locator("#constellation").isHidden());
});

test("the copied text keeps its limits and can also be selected manually", async t => {
  const page = await open(t, { setup: p => p.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText(text) {
        if (window.copied) throw new Error("Access denied");
        window.copied = text;
      } },
    });
  }) });
  const copy = page.getByRole("button", { name: "Copy summary" });
  await copy.press("Enter");
  const text = await page.evaluate(() => window.copied);
  assert.ok(text.includes(await page.locator("#overview-verdict").textContent()));
  assert.ok(text.includes(`${c.accepted_physical_measurements} accepted physical measurements`));
  assert.ok(text.endsWith(url));
  await copy.click();
  const field = page.locator("#manual-copy");
  assert.equal(await field.inputValue(), text);
  assert.ok(await field.evaluate(el => document.activeElement === el && el.selectionEnd - el.selectionStart === el.value.length));
});

test("summary printing is scoped to the button and restores ordinary printing", async t => {
  const page = await open(t, { setup: p => p.addInitScript(() => { window.print = () => {}; }) });
  await page.waitForSelector('body[data-ready="true"]');
  await page.getByRole("button", { name: "Print summary" }).click();
  await page.emulateMedia({ media: "print" });
  assert.ok(await page.locator("#record-facts").isVisible());
  assert.ok(await page.locator(".summary-source").isVisible());
  assert.ok(await page.locator("#constellation").isHidden());
  await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
  assert.ok(await page.locator("#constellation").isVisible());
});

test("network failure shows no invented zeros and the retry fetches fresh data", async t => {
  const page = await open(t, { setup: p => p.route("**/data/evidence.json",
    route => route.fulfill({ status: 503, body: "" }), { times: 1 }) });
  await page.getByText("Try again").waitFor();
  assert.equal(await page.locator("#hero-stats .stat").count(), 0);
  await page.getByText("Try again").click();
  await page.waitForSelector('body[data-ready="true"]');
  assert.equal(await page.locator(".dial-sector").count(), c.claims);
});

test("a record missing its measurement count cannot be copied or printed as zero", async t => {
  const incomplete = structuredClone(record);
  delete incomplete.counts.accepted_physical_measurements;
  const page = await open(t, { setup: p => p.route("**/data/evidence.json",
    route => route.fulfill({ json: incomplete })) });
  await page.getByText("Try again").waitFor();
  assert.ok(await page.locator(".obs-actions").isHidden());
  assert.equal(await page.locator("#hero-stats .stat").count(), 0);
  assert.doesNotMatch(await page.locator("#overview-verdict").textContent(), /no accepted/);
});

test("a link to the principles still lands on that section after the summary loads", async t => {
  const page = await open(t, { hash: "#principles", viewport: { width: 390, height: 844 } });
  await page.waitForSelector('body[data-ready="true"]');
  const box = await page.locator("#principles").boundingBox();
  assert.ok(box.y >= 0 && box.y < 844);
});
