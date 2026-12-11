const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const base = process.env.EXHIBIT_URL || "http://localhost:3000/";
const browserPath = process.env.CHROMIUM_PATH;
const ignoreHTTPSErrors = process.env.EXHIBIT_IGNORE_HTTPS === "true";

async function check(browser, name, viewport, reducedMotion) {
  const page = await browser.newPage({ viewport, reducedMotion, ignoreHTTPSErrors, hasTouch: viewport.width <= 700 });
  const failures = [];
  page.on("pageerror", error => failures.push(error.message));
  page.on("response", response => {
    if (response.url().startsWith(base) && response.status() >= 400) {
      failures.push(response.status() + " " + response.url());
    }
  });
  await page.goto(base);
  await page.locator("#anatomy-controls button").last().waitFor();
  await page.locator(".book-intro").waitFor({ state: "hidden" });
  assert.equal(await page.locator(".hero-scene img").evaluate(img => img.complete && img.naturalWidth > 0), true);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  if (process.env.EXHIBIT_SCREENSHOTS) {
    await page.screenshot({ path: process.env.EXHIBIT_SCREENSHOTS + "/" + name + "-entrance.png", animations: "disabled" });
  }

  const motion = page.locator(".motion-toggle");
  if (reducedMotion === "reduce") {
    assert.equal(await motion.isHidden(), true);
  } else {
    await motion.click();
    assert.equal(await motion.getAttribute("aria-pressed"), "true");
    await motion.click();
  }

  const plate = page.locator(".anatomy-visual img");
  await plate.scrollIntoViewIfNeeded();
  await plate.evaluate(img => img.decode());
  assert.ok(await plate.evaluate(img => img.naturalWidth > 0));
  const regions = page.locator("#anatomy-controls button");
  assert.equal(await regions.count(), 10);
  const fossilFiles = [
    "fossils/skull.webp", "sue-skull-fossil.webp", "fossils/tooth.webp", "fossils/skull.webp",
    "fossils/neck.webp", "fossils/forelimbs.webp", "fossils/hindlimbs.webp",
    "fossils/torso.webp", "fossils/tail.webp", "fossils/skeleton.webp",
  ];
  const fossilPhoto = page.locator("#anatomy .fossil-photo img");
  for (const [index, region] of (await regions.all()).entries()) {
    await region.focus();
    await page.keyboard.press("Enter");
    assert.equal(await region.getAttribute("aria-pressed"), "true");
    assert.equal(await page.locator("#anatomy-detail h3").textContent(), await region.textContent());
    assert.equal(await fossilPhoto.getAttribute("src"), "assets/" + fossilFiles[index]);
    assert.match(await page.locator("#anatomy .fossil-source").getAttribute("href"), /^https:\/\/commons\.wikimedia\.org/);
    assert.match(await page.locator("#anatomy .fossil-license").textContent(), /CC BY-SA/);
    await fossilPhoto.scrollIntoViewIfNeeded();
    await fossilPhoto.evaluate(img => img.decode());
  }
  assert.equal(await page.locator(".skeleton-top").isVisible(), true);
  await page.locator(".skeleton-top img").scrollIntoViewIfNeeded();
  await page.locator(".skeleton-top img").evaluate(img => img.decode());
  await page.locator("#anatomy-markers .exhibit-marker").first().click();
  assert.equal(await page.locator("#anatomy-detail h3").textContent(), "Skull");

  assert.equal(await page.locator(".skeleton-top").isHidden(), true);
  for (const [region, structure, image] of [
    ["Skull", "Eye socket (orbit)", "skull"], ["Jaws", "Lower jaw (mandible)", "jaw"], ["Teeth", "Exposed tooth crown", "teeth"],
  ]) {
    await page.locator("#anatomy-controls").getByRole("button", { name: region, exact: true }).click();
    assert.equal(await page.locator(".skull-detail figcaption").textContent(), structure);
    const closeUp = page.locator(".skull-detail img");
    assert.equal(await closeUp.getAttribute("src"), "assets/sue-" + image + "-detail.webp");
    await closeUp.evaluate(img => img.decode());
  }
  if (viewport.width <= 700) {
    await page.locator("#anatomy-controls").getByRole("button", { name: "Teeth", exact: true }).tap();
    assert.equal(await page.locator("#anatomy-detail h3").evaluate(heading => {
      const chapterBar = document.querySelector(".chapter-nav").getBoundingClientRect();
      const box = heading.getBoundingClientRect();
      return document.activeElement === heading && box.top >= chapterBar.bottom && box.bottom < innerHeight;
    }), true);
    await page.locator(".anatomy-back").click();
    assert.equal(await page.evaluate(() => document.activeElement.textContent), "Teeth");
    assert.equal(await fossilPhoto.isVisible(), true);
  } else {
    const plateBounds = await page.locator(".skull-detail").boundingBox();
    const photoBounds = await page.locator("#anatomy .fossil-photo").boundingBox();
    assert.ok(photoBounds.x >= plateBounds.x + plateBounds.width);
    assert.ok(Math.abs(photoBounds.y - plateBounds.y) < 2);
  }
  await page.locator("#anatomy .fossil-photo img").scrollIntoViewIfNeeded();
  await page.locator("#anatomy .fossil-photo img").evaluate(img => img.decode());

  const sites = page.locator("#map-controls button");
  assert.equal(await sites.count(), 6);
  for (const site of await sites.all()) {
    await site.click();
    assert.equal(await site.getAttribute("aria-pressed"), "true");
  }
  assert.match(await page.locator("#map-detail").textContent(), /Healed hadrosaur tail.*Hell Creek Formation/s);
  await page.locator("#map-controls").getByRole("button", { name: "Scotty", exact: true }).click();
  assert.match(await page.locator("#map-detail").textContent(), /Scotty.*Frenchman Formation/s);
  await page.locator("#map-controls").getByRole("button", { name: "AMNH 5027", exact: true }).click();
  assert.match(await page.locator("#map-detail").textContent(), /New York.*replica.*Knuthenborg Safaripark/s);
  await page.locator("#map-markers .exhibit-marker").nth(1).click();
  assert.match(await page.locator("#map-detail").textContent(), /SUE.*Hell Creek Formation/s);

  await page.getByRole("button", { name: "Rock formations", exact: true }).click();
  assert.equal(await page.locator("#map-outcrops").isVisible(), true);
  await page.locator("#map-outcrops").evaluate(img => img.decode());
  await page.locator("[data-map-view=ancient]").click();
  assert.equal(await page.locator("#map-markers").isHidden(), true);
  assert.match(await page.locator("#ancient-map").getAttribute("src"), /70/);
  await page.getByRole("button", { name: "80 million years ago" }).click();
  await page.locator("#ancient-map").evaluate(img => img.decode());
  assert.match(await page.locator("#ancient-title").textContent(), /divided/);
  if (process.env.EXHIBIT_SCREENSHOTS) {
    await page.locator("#geography").screenshot({ path: process.env.EXHIBIT_SCREENSHOTS + "/" + name + "-ancient.png" });
  }
  await page.getByRole("button", { name: "Fossil sites", exact: true }).click();
  assert.match(await page.locator("#map-detail").textContent(), /SUE/);

  const silhouette = page.locator('.scale-board image');
  assert.equal(await silhouette.getAttribute("href"), "assets/trex-sue-scale.svg");
  const animalBounds = await silhouette.evaluate(image => {
    const { x, y, width, height } = image.getBBox();
    return { x, width, baseline: y + height };
  });
  assert.equal(animalBounds.x, 35);
  assert.equal(animalBounds.width, 12 * 50);
  assert.ok(Math.abs(animalBounds.baseline - 245) < 0.01);
  await page.locator("#units").click();
  assert.match(await page.locator(".scale-board").textContent(), /39\.4 ft/);
  assert.equal(await page.locator("#hip-height").textContent(), "≈13 ft");
  assert.equal(await page.locator("#units").evaluate(button => button === document.activeElement), true);
  await page.locator("#units").click();
  assert.match(await page.locator(".scale-board").textContent(), /1\.75 m/);
  await page.locator("#compare-species").click();
  assert.equal(await page.locator("#compare-species").getAttribute("aria-pressed"), "true");
  const trikeScale = page.locator('image[href="assets/triceratops-scale.svg"]');
  assert.equal(await trikeScale.getAttribute("width"), "400");
  await page.locator("#units").click();
  assert.match(await page.locator(".scale-board").textContent(), /Triceratops · 26\.2 ft/);
  await page.locator("[data-period=triassic]").click();
  assert.match(await page.locator("#period-detail").textContent(), /earliest dinosaurs/);
  await page.locator("[data-period=jurassic]").click();
  assert.match(await page.locator("#period-detail").textContent(), /201–143/);
  await page.locator("[data-period=cretaceous]").click();
  assert.match(await page.locator("#period-detail").textContent(), /143–66/);
  await page.locator("#search").fill("tyrannosaurus");
  assert.equal(await page.locator("#results a").count(), 1);
  await page.locator("#search").fill("herbivore");
  assert.equal(await page.locator("#results a").count(), 1);
  assert.equal(await page.locator("#results a").getAttribute("href"), "triceratops.html");
  await page.locator("#search").fill("impossible search");
  assert.equal(await page.locator("#results a").count(), 0);

  if (process.env.EXHIBIT_SCREENSHOTS) {
    for (const section of ["anatomy", "geography"]) {
      await page.locator("#" + section).screenshot({
        path: process.env.EXHIBIT_SCREENSHOTS + "/" + name + "-" + section + ".png",
        animations: "disabled",
      });
    }
  }
  await page.locator("#search").fill("Triceratops");
  await page.locator("#results a").click();
  await page.waitForURL("**/triceratops.html");
  await page.locator("html[data-species-turn]").waitFor({ state: "detached" });
  assert.match(await page.locator("h1").textContent(), /Triceratops/);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.locator(".triceratops-hero img").evaluate(img => img.decode());
  if (process.env.EXHIBIT_SCREENSHOTS) {
    await page.screenshot({ path: process.env.EXHIBIT_SCREENSHOTS + "/" + name + "-triceratops.png", animations: "disabled" });
  }
  await page.getByRole("link", { name: "Compare the silhouettes" }).click();
  assert.equal(await page.locator("#compare-species").getAttribute("aria-pressed"), "true");
  assert.deepEqual(failures, []);
  console.log(name + " passed");
  await page.close();
}

async function checkBook(browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, ignoreHTTPSErrors });
  await page.goto(base, { waitUntil: "domcontentloaded" });
  const intro = page.locator(".book-intro");
  await intro.waitFor({ state: "visible" });
  if (process.env.EXHIBIT_SCREENSHOTS) {
    await page.screenshot({ path: process.env.EXHIBIT_SCREENSHOTS + "/mobile-book-cover.png" });
  }
  await page.locator(".book-skip").focus();
  await page.keyboard.press("Enter");
  await intro.waitFor({ state: "hidden" });
  assert.equal(await page.locator(".hero .cta").evaluate(link => link === document.activeElement), true);
  await page.reload({ waitUntil: "domcontentloaded" });
  assert.equal(await intro.isHidden(), true);
  await page.close();

  const deepLink = await browser.newPage({ ignoreHTTPSErrors });
  await deepLink.goto(new URL("#anatomy", base).href, { waitUntil: "domcontentloaded" });
  assert.equal(await deepLink.locator(".book-intro").isHidden(), true);
  await deepLink.close();
  console.log("book skip, focus, repeat visits and deep links passed");
}

async function checkSpeciesNavigation(browser) {
  const triceratops = new URL("triceratops.html", base).href;
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, ignoreHTTPSErrors });
  await page.addInitScript(() => {
    window.speciesAnimations = [];
    document.addEventListener("animationstart", event => {
      if (event.animationName === "species-turn-reveal") {
        window.speciesAnimations.push(document.documentElement.dataset.speciesDirection);
      }
    });
  });
  await page.goto(triceratops);
  assert.equal(await page.locator("html").getAttribute("data-species-arrival"), null);
  await page.getByRole("link", { name: "T. rex exhibit", exact: true }).click();
  await page.waitForURL(base);
  await page.locator("html[data-species-turn]").waitFor({ state: "detached" });
  assert.deepEqual(await page.evaluate(() => window.speciesAnimations), ["backward"]);
  assert.equal(await page.locator(".book-intro").isHidden(), true);

  await page.getByRole("link", { name: "Triceratops", exact: true }).click();
  await page.waitForURL(triceratops);
  await page.locator("html[data-species-turn]").waitFor({ state: "detached" });
  assert.deepEqual(await page.evaluate(() => window.speciesAnimations), ["forward"]);
  await page.goBack();
  await page.waitForURL(base);
  assert.equal(await page.locator("html").getAttribute("data-species-turn"), null);
  await page.close();

  const reduced = await browser.newPage({ reducedMotion: "reduce", ignoreHTTPSErrors });
  await reduced.goto(triceratops);
  await reduced.getByRole("link", { name: "T. rex exhibit", exact: true }).click();
  await reduced.waitForURL(base);
  assert.equal(await reduced.locator("html").getAttribute("data-species-turn"), null);
  assert.equal(await reduced.locator("html").getAttribute("data-species-arrival"), null);
  await reduced.close();
  console.log("species page turn in both directions, history, and reduced motion passed");
}

(async () => {
  const browser = await chromium.launch({ executablePath: browserPath, args: ["--no-sandbox"] });
  try {
    await checkBook(browser);
    await checkSpeciesNavigation(browser);
    await check(browser, "desktop", { width: 1440, height: 900 }, "no-preference");
    await check(browser, "mobile", { width: 390, height: 844 }, "reduce");
    await check(browser, "compact-mobile", { width: 320, height: 700 }, "reduce");
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
