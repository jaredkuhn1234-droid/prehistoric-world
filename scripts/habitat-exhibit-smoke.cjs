const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const base = process.env.EXHIBIT_URL || "http://localhost:3000/";
const habitat = new URL("land-and-sea.html", base).href;
const ignoreHTTPSErrors = process.env.EXHIBIT_IGNORE_HTTPS === "true";

async function soundIs(page, scene) {
  await page.waitForFunction(scene => {
    const player = document.querySelector("#exhibit-ambience");
    return player?.currentSrc.endsWith("/" + scene + ".mp3") && !player.paused && player.currentTime > .05;
  }, scene);
  await page.waitForFunction(() => Array.from(document.querySelectorAll("audio")).every(
    player => player.id === "exhibit-ambience" || player.paused
  ));
}

async function checkHabitat(browser, width) {
  const mobile = width <= 760;
  const height = width === 320 ? 568 : mobile ? 740 : 900;
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: mobile,
    ignoreHTTPSErrors,
  });
  const errors = [];
  const audioRequests = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => {
    if (request.url().includes("/assets/ambience/")) audioRequests.push(request.url());
  });
  await page.addInitScript(() => {
    window.habitatAnimations = [];
    document.addEventListener("animationstart", event => {
      if (event.target.classList?.contains("habitat-wave")) {
        window.habitatAnimations.push({ name: event.animationName, position: getComputedStyle(event.target, "::after").position });
      }
    });
  });

  try {
    await page.goto(base);
    await page.locator(".book-intro").waitFor({ state: "hidden" });
    const explore = page.getByRole("link", { name: "Explore all exhibits", exact: true });
    const tour = page.getByRole("link", { name: "Start the narrated tour", exact: true });
    const actions = await Promise.all([tour.boundingBox(), explore.boundingBox()]);
    for (const box of actions) {
      assert.ok(box?.y >= 0 && box.y + box.height <= height, "Both homepage choices fit on the first screen");
      assert.ok(box.height >= 44, "Give each homepage choice a generous touch target");
    }
    assert.ok(Math.abs(actions[0].y - actions[1].y) < 2, "Show the two choices side by side");
    if (process.env.EXHIBIT_SCREENSHOTS) {
      await page.screenshot({ path: process.env.EXHIBIT_SCREENSHOTS + "/homepage-exhibits-" + width + ".png" });
    }
    if (mobile) await explore.tap();
    else await explore.press("Enter");
    await page.waitForURL(new URL("#explore-exhibits", base).href);
    const entrance = page.getByRole("region", { name: "Explore the exhibits" });
    assert.equal(await entrance.evaluate(section => section === document.activeElement), true);
    await entrance.getByRole("link", { name: /Land & Sea/ }).click();
    await page.waitForURL(habitat);
    const land = page.getByRole("article", { name: "Hell Creek floodplain" });
    const sea = page.getByRole("article", { name: "Maastricht sea" });
    const picker = page.getByRole("navigation", { name: "Switch habitat" });
    await land.waitFor();
    await sea.waitFor({ state: "hidden" });
    assert.equal(await picker.getByRole("link", { name: "Land" }).getAttribute("aria-current"), "location");
    assert.deepEqual(audioRequests, [], "Sound is opt-in");
    if (process.env.EXHIBIT_SCREENSHOTS) {
      await page.locator("html[data-species-turn]").waitFor({ state: "detached" });
      await page.screenshot({ path: process.env.EXHIBIT_SCREENSHOTS + "/habitat-land-" + width + ".png" });
    }

    const switchToSea = picker.getByRole("link", { name: "Sea" });
    const switchToLand = picker.getByRole("link", { name: "Land" });
    const jungleSound = page.getByRole("button", { name: "Jungle sound" });
    const oceanSound = page.getByRole("button", { name: "Ocean sound" });
    if (mobile) {
      await jungleSound.tap();
      await soundIs(page, "jungle");
      await switchToSea.tap();
    } else {
      await jungleSound.press("Enter");
      await soundIs(page, "jungle");
      await switchToSea.press("Enter");
    }
    await page.waitForURL(habitat + "#sea");
    await sea.waitFor();
    await land.waitFor({ state: "hidden" });
    await soundIs(page, "ocean");
    assert.equal(await oceanSound.getAttribute("aria-pressed"), "true");
    assert.equal(await switchToSea.getAttribute("aria-current"), "location");
    const bounding = await oceanSound.boundingBox();
    assert.ok(bounding.height >= 44 && bounding.x >= 0 && bounding.x + bounding.width <= width);

    await page.waitForFunction(() => window.habitatAnimations.some(entry => entry.name === "species-wave-dive"));
    assert.ok(await page.evaluate(() => window.habitatAnimations.every(entry => entry.position === "absolute")), "Keep the wave inside the habitat scene");
    await page.locator(".habitat-wave[data-species-turn]").waitFor({ state: "detached" });
    if (process.env.EXHIBIT_SCREENSHOTS) {
      await page.screenshot({ path: process.env.EXHIBIT_SCREENSHOTS + "/habitat-sea-" + width + ".png" });
    }

    await sea.getByRole("link", { name: "Inspect a fossil sea urchin" }).click();
    await page.waitForURL(habitat + "#sea-fossil");
    const evidence = page.getByRole("region", { name: "What bit this sea urchin?" });
    const scan = evidence.getByRole("img", { name: /Schematic view/ });
    await scan.waitFor();
    await page.waitForFunction(() => document.querySelector("#sea-fossil img").naturalWidth > 0);
    assert.equal(await evidence.getByRole("link", { name: /Goolaerts/ }).getAttribute("href"), "https://doi.org/10.20341/gb.2025.011");
    assert.match(await evidence.innerText(), /new skeletal material formed/);
    assert.match(await evidence.innerText(), /what might have bitten it/);
    const enlarge = evidence.getByRole("link", { name: /Enlarge diagram/ });
    await enlarge.click();
    const viewer = page.getByRole("dialog", { name: "What bit this sea urchin?" });
    await viewer.waitFor();
    await viewer.getByRole("img", { name: /Schematic view/ }).waitFor();
    if (process.env.EXHIBIT_SCREENSHOTS) {
      await page.screenshot({ path: process.env.EXHIBIT_SCREENSHOTS + "/habitat-fossil-" + width + ".png" });
    }
    await page.keyboard.press("Escape");
    await viewer.waitFor({ state: "hidden" });
    assert.equal(await enlarge.evaluate(link => link === document.activeElement), true);
    assert.equal(await sea.getByRole("link", { name: "Work through the Mosasaurus case" }).getAttribute("href"), "mosasaurus.html#marine-fossil");

    await switchToLand.click();
    await land.waitFor();
    await soundIs(page, "jungle");
    await page.waitForFunction(() => window.habitatAnimations.some(entry => entry.name === "species-wave-surface"));
    await page.goBack();
    await sea.waitFor();
    await soundIs(page, "ocean");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.deepEqual(errors, []);
    console.log("Homepage discovery, habitat switch, fossil evidence, history and sound passed at " + width + "px");
  } finally {
    await page.close();
  }
}

async function checkFallbacks(browser) {
  const reduced = await browser.newPage({ reducedMotion: "reduce", ignoreHTTPSErrors });
  try {
    await reduced.goto(habitat + "#sea");
    await reduced.getByRole("article", { name: "Maastricht sea" }).waitFor();
    const sound = reduced.getByRole("button", { name: "Ocean sound" });
    await sound.waitFor();
    assert.equal(await sound.getAttribute("aria-pressed"), "false");
    await reduced.getByRole("link", { name: "Land", exact: true }).click();
    await reduced.getByRole("article", { name: "Hell Creek floodplain" }).waitFor();
    assert.equal(await reduced.locator(".habitat-wave").getAttribute("data-species-turn"), null);
    assert.equal(await reduced.locator("#exhibit-ambience").count(), 0);
  } finally {
    await reduced.close();
  }

  const noScripts = await browser.newPage({ javaScriptEnabled: false, ignoreHTTPSErrors });
  try {
    await noScripts.goto(habitat);
    await noScripts.getByRole("link", { name: "Sea", exact: true }).click();
    await noScripts.waitForURL(habitat + "#sea");
    assert.equal(await noScripts.getByRole("article", { name: "Maastricht sea" }).isVisible(), true);
    assert.equal(await noScripts.getByRole("article", { name: "Hell Creek floodplain" }).isVisible(), true);
    assert.equal(await noScripts.getByRole("heading", { name: "What bit this sea urchin?" }).isVisible(), true);
    console.log("Direct sea link, reduced motion and no-JavaScript evidence passed");
  } finally {
    await noScripts.close();
  }
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"],
  });
  try {
    for (const width of [1440, 390, 320]) await checkHabitat(browser, width);
    await checkFallbacks(browser);
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
