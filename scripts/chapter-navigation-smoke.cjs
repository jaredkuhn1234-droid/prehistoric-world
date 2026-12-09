const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const base = process.env.EXHIBIT_URL || "http://localhost:3000/";
const ignoreHTTPSErrors = process.env.EXHIBIT_IGNORE_HTTPS === "true";

async function snapshot(page, file) {
  if (process.env.EXHIBIT_SCREENSHOTS) {
    await page.screenshot({ path: process.env.EXHIBIT_SCREENSHOTS + "/" + file + ".png" });
  }
}

async function checkRoute(page, label, expectedCount) {
  const nav = page.getByRole("navigation", { name: label, exact: true });
  const links = nav.locator(".chapter-links a");
  await page.locator(".chapter-next").nth(expectedCount - 1).waitFor({ state: "attached" });
  assert.equal(await links.count(), expectedCount);
  const paths = await links.evaluateAll(items => items.map(item => item.hash));
  const next = await page.locator("main > section[id] > .chapter-next").evaluateAll(items =>
    items.map(item => ({ section: "#" + item.parentElement.id, href: item.getAttribute("href") }))
  );
  assert.deepEqual(next.slice(0, -1), paths.slice(1).map((href, index) => ({ section: paths[index], href })));
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  return nav;
}

async function checkMobile(browser, width) {
  const page = await browser.newPage({
    viewport: { width, height: 844 }, hasTouch: true, isMobile: true,
    reducedMotion: "reduce", ignoreHTTPSErrors,
  });

  try {
    await page.goto(base);
    await page.getByRole("link", { name: "Start the narrated tour", exact: true }).waitFor();
    assert.equal(await page.getByRole("link", { name: "Rotate the skeleton yourself", exact: true }).getAttribute("aria-haspopup"), "dialog");
    await snapshot(page, "visitor-arrival-" + width);

    await page.goto(new URL("#exhibit", base).href);
    const nav = await checkRoute(page, "Exhibit chapters", 11);
    const toggle = nav.getByRole("button", { name: /^Chapters/ });
    await page.waitForFunction(() => document.querySelector(".chapter-current").textContent === "Size & overview");
    assert.equal(await toggle.getAttribute("aria-expanded"), "false");
    const list = nav.locator("#chapter-links");
    assert.equal(await list.isHidden(), true);

    await toggle.tap();
    assert.equal(await toggle.getAttribute("aria-expanded"), "true");
    assert.equal(await nav.getByRole("link", { name: "Size & overview" }).getAttribute("aria-current"), "location");
    const link = nav.getByRole("link", { name: "Healed bite", exact: true });
    assert.ok((await link.boundingBox()).height >= 44);
    await snapshot(page, "visitor-chapters-" + width);

    await link.focus();
    await page.keyboard.press("Escape");
    assert.equal(await list.isHidden(), true);
    assert.equal(await toggle.evaluate(element => document.activeElement === element), true);

    await toggle.tap();
    await link.tap();
    await page.waitForURL(new URL("#bite-that-healed", base).href);
    assert.equal(await list.isHidden(), true);
    const heading = page.getByRole("heading", { name: "The Bite That Healed", exact: true });
    await page.waitForFunction(() => document.activeElement.id === "healed-bite-title");
    const { y } = await heading.boundingBox();
    assert.ok(y >= 48 && y < 240, "The destination heading should be visible below the chapter menu");
    await page.waitForFunction(() => document.querySelector(".chapter-current").textContent === "Healed bite");
    await snapshot(page, "visitor-discovery-" + width);

    await page.getByRole("link", { name: "Next chapter See what we know about its life" }).tap();
    await page.waitForURL(new URL("#biology", base).href);
    await page.waitForFunction(() => document.activeElement.textContent === "Understanding the animal");
    await page.goBack();
    await page.waitForURL(new URL("#bite-that-healed", base).href);
    await page.waitForFunction(() => document.querySelector(".chapter-current").textContent === "Healed bite");

    await page.goto(new URL("triceratops.html#hell-creek", base).href);
    const trikeNav = await checkRoute(page, "Triceratops chapters", 8);
    await trikeNav.getByRole("button", { name: /^Chapters/ }).tap();
    await trikeNav.getByRole("link", { name: "Frill injury" }).tap();
    await page.waitForURL(new URL("triceratops.html#trike-frill-evidence", base).href);
    await page.getByRole("link", { name: "Next chapter Explore the Hell Creek floodplain" }).tap();
    await page.waitForURL(new URL("triceratops.html#hell-creek", base).href);
    assert.equal(await page.locator("#hell-creek > :last-child").getAttribute("class"), "chapter-next");
    console.log("Chapter menu, touch sizes, focus, history and both exhibit routes passed at " + width + "px");
  } finally {
    await page.close();
  }
}

async function checkDesktop(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce", ignoreHTTPSErrors });
  try {
    await page.goto(new URL("#hell-creek", base).href);
    const nav = await checkRoute(page, "Exhibit chapters", 11);
    assert.equal(await nav.locator(".chapter-toggle").isHidden(), true);
    assert.equal(await nav.getByRole("link", { name: "Healed bite" }).isVisible(), true);
    assert.equal(await page.locator("#exhibit > :last-child").getAttribute("class"), "chapter-next");
    const next = page.locator("#hell-creek > .chapter-next");
    await next.scrollIntoViewIfNeeded();
    await snapshot(page, "visitor-next-desktop");
    await next.press("Enter");
    await page.waitForURL(new URL("#bite-that-healed", base).href);
    await page.waitForFunction(() => document.querySelector(".chapter-links [aria-current]").hash === "#bite-that-healed");

    await page.getByRole("link", { name: "Next exhibit Meet Triceratops" }).press("Enter");
    await page.waitForURL(new URL("triceratops.html", base).href);
    const trikeNav = await checkRoute(page, "Triceratops chapters", 8);
    assert.equal(await trikeNav.getByRole("link", { name: "Frill injury" }).isVisible(), true);
    assert.equal(await page.getByRole("link", { name: "Next exhibit Meet T. rex" }).getAttribute("href"), "./");
    console.log("Desktop chapters, keyboard navigation and species handoff passed");
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--use-angle=swiftshader"] });
  try {
    await checkDesktop(browser);
    await checkMobile(browser, 390);
    await checkMobile(browser, 320);
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
