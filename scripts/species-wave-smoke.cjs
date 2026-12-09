const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const base = process.env.EXHIBIT_URL || "http://localhost:3000/";
const ignoreHTTPSErrors = process.env.EXHIBIT_IGNORE_HTTPS === "true";
const marine = new URL("mosasaurus.html", base).href;
const land = new URL("#explore-exhibits", base).href;

async function captureWave(page, animationName, file) {
  if (!file || !process.env.EXHIBIT_SCREENSHOTS) return;
  await page.waitForFunction(name => document.documentElement.getAnimations({ subtree: true }).some(
    animation => animation.animationName === name && animation.currentTime >= 230
  ), animationName);
  await page.screenshot({ path: process.env.EXHIBIT_SCREENSHOTS + "/" + file + ".png" });
}

async function followWave(page, link, destination, effect, screenshot) {
  await link.click();
  await page.waitForFunction(effect => {
    const root = document.documentElement;
    return root.dataset.speciesTurn === "cover" &&
      root.dataset.speciesWave === effect &&
      getComputedStyle(root, "::after").animationName === "species-wave-cover";
  }, effect);

  if (effect === "dive") await captureWave(page, "species-wave-cover", screenshot);

  await page.waitForURL(destination);
  await page.waitForFunction(effect => window.waveEvents.some(
    entry => entry.name === "species-wave-" + effect && entry.effect === effect
  ), effect);
  if (effect === "surface") await captureWave(page, "species-wave-surface", screenshot);
  await page.locator("html[data-species-turn]").waitFor({ state: "detached" });
  assert.equal(await page.locator("html").getAttribute("data-species-wave"), null);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
}

async function checkWave(browser, width) {
  const mobile = width <= 760;
  const page = await browser.newPage({
    viewport: { width, height: mobile ? 740 : 900 },
    hasTouch: mobile, ignoreHTTPSErrors,
  });
  try {
    await page.addInitScript(() => {
      window.waveEvents = [];
      document.addEventListener("animationstart", event => {
        if (event.target !== document.documentElement) return;
        window.waveEvents.push({
          name: event.animationName,
          effect: document.documentElement.dataset.speciesWave,
        });
      });
    });
    await page.goto(mobile ? new URL("triceratops.html", base).href : land);
    const entry = mobile
      ? page.getByRole("navigation", { name: "Museum", exact: true }).getByRole("link", { name: "Marine exhibits" })
      : page.getByRole("region", { name: "Explore the exhibits" }).getByRole("link", { name: "Marine exhibits" });
    await followWave(page, entry, marine, "dive", "wave-cover-" + width);

    const museum = page.getByRole("navigation", { name: "Museum", exact: true });
    await followWave(page, museum.getByRole("link", { name: "Land exhibits" }), land, "surface", "wave-surface-" + width);
    await page.goBack();
    await page.waitForURL(marine);
    assert.equal(await page.locator("html").getAttribute("data-species-turn"), null);
    assert.equal(await page.locator("html").getAttribute("data-species-wave"), null);

    if (!mobile) {
      await page.goto(new URL("#collection", base).href);
      await page.getByRole("searchbox", { name: "Search the collection" }).fill("Mosasaurus");
      await followWave(page, page.locator("#results a"), marine, "dive");
    }
    console.log("Wave cover, reveal, land return and history passed at " + width + "px");
  } finally {
    await page.close();
  }
}

async function checkWithoutMotion(browser) {
  for (const setting of ["system preference", "exhibit control"]) {
    const page = await browser.newPage({ ignoreHTTPSErrors, reducedMotion: setting === "system preference" ? "reduce" : "no-preference" });
    try {
      await page.goto(land);
      if (setting === "exhibit control") {
        await page.getByRole("button", { name: "Pause motion" }).click();
      }
      await page.getByRole("navigation", { name: "Museum", exact: true }).getByRole("link", { name: "Marine exhibits" }).click();
      await page.waitForURL(marine);
      assert.equal(await page.locator("html").getAttribute("data-species-arrival"), null);
      assert.equal(await page.locator("html").getAttribute("data-species-wave"), null);
    } finally {
      await page.close();
    }
  }
  console.log("Reduced motion and Pause motion skip the wave");
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ["--no-sandbox"] });
  try {
    for (const width of [1440, 390, 320]) await checkWave(browser, width);
    await checkWithoutMotion(browser);
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
