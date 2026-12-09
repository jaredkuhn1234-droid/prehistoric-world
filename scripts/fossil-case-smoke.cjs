const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const base = process.env.EXHIBIT_URL || "http://localhost:3000/";
const caseHash = "#bite-that-healed";
const caseURL = new URL(caseHash, base).href;
const ignoreHTTPSErrors = process.env.EXHIBIT_IGNORE_HTTPS === "true";

async function inspectCase(browser, width) {
  const mobile = width < 760;
  const page = await browser.newPage({
    viewport: { width, height: mobile ? 740 : 900 },
    hasTouch: mobile, reducedMotion: "reduce", ignoreHTTPSErrors,
  });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));

  try {
    await page.goto(caseURL);
    const exhibit = page.locator(caseHash);
    const plate = exhibit.locator(".case-image img");
    const reticle = exhibit.locator(".case-reticle");
    const observation = exhibit.locator("#bite-observation").getByRole("heading");
    const controls = exhibit.getByRole("group", { name: "Inspect the fossil evidence" });
    await controls.waitFor();
    await plate.evaluate(image => image.decode());
    assert.equal(await observation.textContent(), "A tooth stuck in the tail");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);

    for (const [label, part, heading] of [
      ["Tail bones", "vertebrae", "Two vertebrae fused together"],
      ["Tooth", "tooth", "A tooth stuck in the tail"],
      ["Healed bone", "healing", "Bone grew around the tooth"],
    ]) {
      const button = controls.getByRole("button", { name: label, exact: true });
      assert.ok((await button.boundingBox()).height >= 44);
      if (mobile) await button.tap();
      else {
        await button.focus();
        await page.keyboard.press("Enter");
      }
      assert.equal(await controls.locator('[aria-pressed="true"]').count(), 1);
      assert.equal(await button.getAttribute("aria-pressed"), "true");
      assert.equal(await reticle.getAttribute("data-part"), part);
      assert.equal(await observation.textContent(), heading);
    }
    assert.match(await exhibit.getByRole("link", { name: "See the fossil photo" }).getAttribute("href"), /PMC3732924\/#fig01$/);
    assert.match(await exhibit.getByRole("link", { name: "View the CT scans" }).getAttribute("href"), /PMC3732924\/#fig02$/);
    if (process.env.EXHIBIT_SCREENSHOTS) {
      await exhibit.screenshot({ path: process.env.EXHIBIT_SCREENSHOTS + "/healed-bite-" + width + ".png" });
    }

    await page.getByRole("button", { name: "Late Cretaceous", exact: true }).click();
    await page.locator("#atlas-ancient").waitFor();
    await exhibit.getByRole("link", { name: "Locate the discovery" }).click();
    await page.waitForURL(new URL("#geography", base).href);
    assert.equal(await page.locator("#atlas-ancient").isHidden(), true);
    assert.equal(await page.getByRole("button", { name: "Fossil sites", exact: true }).getAttribute("aria-pressed"), "true");
    assert.equal(await page.locator("#map-controls").getByRole("button", { name: "Healed bite" }).getAttribute("aria-pressed"), "true");
    const mapDetail = page.locator("#map-detail");
    assert.match(await mapDetail.innerText(), /Harding County, South Dakota/i);
    await mapDetail.getByRole("link", { name: "Investigate the healed bite" }).click();
    await page.waitForURL(caseURL);

    const field = page.locator("#hell-creek");
    await field.getByRole("button", { name: "Bite trace" }).click();
    assert.equal(await field.getByRole("link", { name: "Investigate the healed bite" }).evaluate(link => link.href), caseURL);
    await field.getByRole("link", { name: "Investigate the healed bite" }).click();
    await page.waitForURL(caseURL);

    assert.deepEqual(errors, []);
    console.log("Healed bite cutaway, sources and atlas links passed at " + width + "px");
  } finally {
    await page.close();
  }
}

async function checkTourLink(browser) {
  const page = await browser.newPage({ reducedMotion: "reduce", ignoreHTTPSErrors });
  try {
    await page.goto(new URL("#rex-tour-skull", base).href);
    await page.locator("#rex-tour-skull").getByRole("link", { name: "Investigate the healed bite" }).click();
    await page.waitForURL(caseURL);
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ["--no-sandbox"] });
  try {
    await inspectCase(browser, 1440);
    await inspectCase(browser, 390);
    await inspectCase(browser, 320);
    await checkTourLink(browser);
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
