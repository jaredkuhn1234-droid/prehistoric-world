const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const base = process.env.EXHIBIT_URL || "http://localhost:3000/";
const ignoreHTTPSErrors = process.env.EXHIBIT_IGNORE_HTTPS === "true";

async function snapshot(page, file) {
  if (process.env.EXHIBIT_SCREENSHOTS) {
    await page.screenshot({ path: process.env.EXHIBIT_SCREENSHOTS + "/" + file + ".png" });
  }
}

async function checkRoute(browser, width) {
  const mobile = width <= 760;
  const page = await browser.newPage({
    viewport: { width, height: mobile ? 740 : 900 }, hasTouch: mobile,
    ignoreHTTPSErrors, reducedMotion: "reduce",
  });
  const errors = [];
  const modelRequests = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => {
    if (new URL(request.url()).pathname.endsWith("/mosasaurus-crown-reconstruction.glb")) modelRequests.push(request.url());
  });

  try {
    await page.goto(base);
    const museum = page.getByRole("navigation", { name: "Museum", exact: true });
    await museum.getByRole("link", { name: "Exhibits", exact: true }).click();
    await page.waitForURL(new URL("#explore-exhibits", base).href);
    const entrance = page.getByRole("region", { name: "Explore the exhibits" });
    assert.equal(await entrance.getByRole("link", { name: /Tyrannosaurus rex/ }).getAttribute("href"), "#skeleton-3d");
    assert.equal(await entrance.getByRole("link", { name: /Triceratops horridus/ }).getAttribute("href"), "triceratops.html");
    await entrance.getByRole("heading").scrollIntoViewIfNeeded();
    await snapshot(page, "land-entrance-" + width);
    await entrance.getByRole("link", { name: "Compare T. rex and Triceratops sizes" }).click();
    await page.waitForURL(new URL("?compare=triceratops#exhibit", base).href);
    const compare = page.getByRole("button", { name: "Compare with Triceratops" });
    await compare.waitFor();
    assert.equal(await compare.getAttribute("aria-pressed"), "true");

    await museum.getByRole("link", { name: "Marine exhibits" }).click();
    await page.waitForURL(new URL("mosasaurus.html", base).href);
    await page.getByRole("heading", { name: "Mosasaurus", exact: true }).waitFor();
    const hero = page.locator(".marine-hero img");
    await hero.evaluate(image => image.decode());
    assert.equal((await hero.evaluate(image => image.currentSrc)).includes("-mobile.webp"), mobile);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await snapshot(page, "marine-entrance-" + width);
    assert.deepEqual(modelRequests, [], "The marine model should load only after a visitor requests it");

    await page.getByRole("link", { name: "Investigate how it hunted" }).click();
    const stage = page.locator("#marine-tooth-stage");
    const open = stage.getByRole("button", { name: "Rotate the tooth in 3D" });
    if (mobile) await open.tap();
    else await open.press("Enter");
    await page.waitForFunction(() => document.querySelector("#marine-tooth-stage model-viewer")?.loaded);
    const viewer = stage.locator("model-viewer");
    assert.notEqual(await viewer.getAttribute("camera-controls"), null);
    const reset = stage.getByRole("button", { name: "Reset view" });
    await reset.waitFor();
    assert.equal(modelRequests.length, 1);
    if (!mobile) {
      await viewer.scrollIntoViewIfNeeded();
      const bound = await viewer.boundingBox();
      const initial = await viewer.evaluate(model => model.getCameraOrbit().theta);
      await page.mouse.move(bound.x + bound.width * .32, bound.y + bound.height * .45);
      await page.mouse.down();
      await page.mouse.move(bound.x + bound.width * .56, bound.y + bound.height * .45, { steps: 12 });
      await page.mouse.up();
      await page.waitForFunction(angle => {
        return Math.abs(document.querySelector("#marine-tooth-stage model-viewer").getCameraOrbit().theta - angle) > .1;
      }, initial);
      await reset.click();
      await page.waitForFunction(angle => {
        return Math.abs(document.querySelector("#marine-tooth-stage model-viewer").getCameraOrbit().theta - angle) < .02;
      }, initial);
    }
    await snapshot(page, "marine-tooth-" + width);

    await museum.getByRole("link", { name: "Land exhibits" }).click();
    await page.waitForURL(new URL("#explore-exhibits", base).href);
    const search = page.getByRole("searchbox", { name: "Search the collection" });
    await search.fill("aquatic");
    assert.equal(await page.locator("#results a").getAttribute("href"), "mosasaurus.html");
    await entrance.getByRole("link", { name: /Triceratops horridus/ }).click();
    await page.waitForURL(new URL("triceratops.html", base).href);
    assert.equal(await museum.getByRole("link", { name: "Marine exhibits" }).getAttribute("href"), "mosasaurus.html");

    await page.goto(new URL("triceratops.html#trike-frill-evidence", base).href);
    const caseStudy = page.locator("#trike-frill-evidence");
    const choices = caseStudy.getByRole("group", { name: "Inspect Big John’s frill evidence" });
    await choices.waitFor();
    for (const [label, key, title] of [
      ["Opening", "opening", "An opening through the bone"],
      ["Healing bone", "healing", "New bone along the wound"],
      ["Intact frill", "intact", "The frill without a matching opening"],
    ]) {
      const button = choices.getByRole("button", { name: label, exact: true });
      assert.ok((await button.boundingBox()).height >= 44);
      if (mobile) await button.tap();
      else await button.press("Enter");
      assert.equal(await button.getAttribute("aria-pressed"), "true");
      assert.equal(await caseStudy.locator("[data-evidence-view]:visible").count(), 1);
      const card = caseStudy.locator('[data-evidence-view="' + key + '"]');
      await card.getByRole("heading", { name: title, exact: true }).waitFor();
      await card.locator("img").evaluate(img => img.decode());
      await snapshot(page, "big-john-" + key + "-" + width);
    }

    await caseStudy.getByRole("link", { name: "Locate Big John on the map" }).click();
    await page.waitForURL(new URL("triceratops.html#trike-geography", base).href);
    assert.equal(await page.getByRole("button", { name: "Big John", exact: true }).getAttribute("aria-pressed"), "true");
    await page.getByRole("link", { name: "See Big John’s frill fossil" }).click();
    await page.waitForURL(new URL("triceratops.html#trike-frill-evidence", base).href);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.deepEqual(errors, []);
    console.log("Land and marine switching, shared scale, tooth model and frill evidence passed at " + width + "px");
  } finally {
    await page.close();
  }
}

async function checkModelFallback(browser) {
  const page = await browser.newPage({ ignoreHTTPSErrors, reducedMotion: "reduce" });
  try {
    await page.route("**/assets/models/mosasaurus-crown-reconstruction.glb*", route => route.abort(), { times: 1 });
    await page.goto(new URL("mosasaurus.html#marine-fossil", base).href);
    await page.getByRole("button", { name: "Rotate the tooth in 3D" }).click();
    const retry = page.getByRole("button", { name: "Retry 3D model" });
    await retry.waitFor();
    assert.equal(await page.locator("#marine-tooth-stage img").isVisible(), true);
    await retry.click();
    await page.waitForFunction(() => document.querySelector("#marine-tooth-stage model-viewer")?.loaded);
    await page.getByRole("button", { name: "Reset view" }).waitFor();
    console.log("Marine model fallback and retry passed");
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
  });
  try {
    for (const width of [1440, 390, 320]) await checkRoute(browser, width);
    await checkModelFallback(browser);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
