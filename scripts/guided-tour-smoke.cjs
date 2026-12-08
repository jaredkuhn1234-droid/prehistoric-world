const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const base = process.env.EXHIBIT_URL || "http://localhost:3000/";
const ignoreHTTPSErrors = process.env.EXHIBIT_IGNORE_HTTPS === "true";
const launchArgs = ["--no-sandbox", "--enable-unsafe-swiftshader", "--use-angle=swiftshader"];

function guidedStop(page, title) {
  return page.locator(".guide-chapters").getByRole("link", { name: title, exact: true });
}

async function expectStop(page, title) {
  await guidedStop(page, title).and(page.locator('[aria-current="location"]')).waitFor();
}

async function expectTarget(page, x, tolerance = .45) {
  await page.waitForFunction(target => {
    const model = document.querySelector(".guide-view model-viewer");
    return model?.loaded && Math.abs(model.getCameraTarget().x - target.x) < target.tolerance;
  }, { x, tolerance });
}

async function snapshot(page, name) {
  if (process.env.EXHIBIT_SCREENSHOTS) {
    await page.screenshot({ path: process.env.EXHIBIT_SCREENSHOTS + "/" + name + ".png" });
  }
}

async function checkDesktop(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, ignoreHTTPSErrors });
  const errors = [];
  let modelRequests = 0;
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => {
    if (request.url().endsWith("/amnh-5027.glb")) modelRequests++;
  });
  try {
    await page.goto(new URL("#skeleton-3d", base).href);
    assert.equal(await page.getByRole("combobox", { name: "Jump to an anatomy stop", includeHidden: true }).isHidden(), true);
    assert.equal(modelRequests, 0);
    const stage = page.locator(".guide-stage");
    const viewer = stage.locator("model-viewer");

    await guidedStop(page, "Skull").click();
    await expectStop(page, "Skull");
    assert.equal(modelRequests, 0);
    const fossil = page.locator("#rex-tour-skull .fossil-photo");
    await fossil.locator("img").evaluate(img => img.decode());
    assert.match(await fossil.textContent(), /SUE’s original fossil skull.*Field Museum/s);

    await page.getByRole("button", { name: "Start guided 3D" }).click();
    await page.getByRole("button", { name: "Rotate freely" }).waitFor();
    assert.equal(modelRequests, 1);
    await expectTarget(page, 19.8196);
    const skullRadius = await viewer.evaluate(model => model.getCameraOrbit().radius);
    await snapshot(page, "guide-skull-desktop");

    const stageBox = await stage.boundingBox();
    const scrollBefore = await page.evaluate(() => scrollY);
    await page.mouse.move(stageBox.x + stageBox.width * .5, stageBox.y + 130);
    await page.mouse.wheel(0, stageBox.height);
    await page.waitForFunction(y => scrollY > y + 280, scrollBefore);
    await expectStop(page, "Arms");
    await expectTarget(page, 13.1460);
    assert.equal(Math.round((await stage.boundingBox()).y), 62);

    await page.getByRole("button", { name: "Rotate freely" }).click();
    assert.equal(await viewer.getAttribute("camera-controls"), "");
    const before = await viewer.evaluate(model => model.getCameraOrbit().theta);
    await page.mouse.move(stageBox.x + stageBox.width * .25, stageBox.y + 180);
    await page.mouse.down();
    await page.mouse.move(stageBox.x + stageBox.width * .50, stageBox.y + 220, { steps: 10 });
    await page.mouse.up();
    await page.waitForFunction(theta => {
      const model = document.querySelector(".guide-view model-viewer");
      return Math.abs(model.getCameraOrbit().theta - theta) > .12;
    }, before);

    const freeTarget = await viewer.evaluate(model => model.getCameraTarget().x);
    await guidedStop(page, "Ribs").click();
    await expectStop(page, "Ribs");
    assert.ok(Math.abs((await viewer.evaluate(model => model.getCameraTarget().x)) - freeTarget) < .25);
    await page.getByRole("button", { name: "Follow scroll" }).click();
    assert.equal(await viewer.getAttribute("camera-controls"), null);
    await expectTarget(page, 5.9294);
    await guidedStop(page, "Tail").click();
    await expectStop(page, "Tail");
    await expectTarget(page, -24.2891);
    await guidedStop(page, "Mount").click();
    await expectStop(page, "Mount");
    await page.waitForFunction(radius => {
      return document.querySelector(".guide-view model-viewer").getCameraOrbit().radius > radius * 1.6;
    }, skullRadius);
    assert.deepEqual(errors, []);
    console.log("Desktop scroll, camera engagement, free rotation, resumed framing and reverse navigation passed");
  } finally {
    await page.close();
  }
}

async function checkMobile(browser, width) {
  const page = await browser.newPage({
    viewport: { width, height: 740 },
    hasTouch: true,
    reducedMotion: "reduce",
    ignoreHTTPSErrors,
  });
  try {
    await page.goto(new URL("#rex-tour-skull", base).href);
    const picker = page.getByRole("combobox", { name: "Jump to an anatomy stop" });
    await picker.waitFor();
    await page.waitForFunction(() => document.querySelector(".guide-stop-picker").value === "#rex-tour-skull");
    const stage = page.locator(".guide-stage");
    const viewer = stage.locator("model-viewer");
    const heading = page.locator("#rex-tour-skull h3");
    const stageBox = await stage.boundingBox();
    const headingGap = (await heading.boundingBox()).y - stageBox.y - stageBox.height;
    assert.ok(headingGap >= -3 && headingGap < 70, "The linked heading should sit just below the pinned stage");
    assert.ok(stageBox.height <= 265, "The model and controls should leave room for reading");
    assert.equal(await stage.locator(".guide-chapters").isHidden(), true);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);

    await page.getByRole("button", { name: "Start guided 3D" }).tap();
    await page.getByRole("button", { name: "Rotate freely" }).waitFor();
    await expectTarget(page, 19.8196);
    await snapshot(page, "guide-skull-" + width);

    const before = await page.evaluate(() => scrollY);
    await page.evaluate(() => {
      document.addEventListener("scrollend", () => { window.guideScrollEnded = true; }, { once: true });
    });
    const session = await page.context().newCDPSession(page);
    const x = Math.round(width * .4);
    const y = Math.round((await viewer.boundingBox()).y + 150);
    await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    for (const distance of [22, 48, 70, 96]) {
      await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y - distance }] });
    }
    await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await session.detach();
    await page.waitForFunction(start => scrollY > start + 30, before);
    await page.waitForFunction(() => window.guideScrollEnded);

    await picker.selectOption("#rex-tour-legs");
    await page.waitForURL("**/#rex-tour-legs");
    await expectTarget(page, -6.8418);
    assert.equal(await picker.inputValue(), "#rex-tour-legs");
    const plate = page.locator("#rex-tour-legs .fossil-photo");
    await plate.locator("img").evaluate(img => img.decode());
    assert.match(await plate.textContent(), /SUE’s hindlimb bones/);
    console.log("Mobile @" + width + "px deep link, touch scrolling, reduced motion, camera and photo passed");
  } finally {
    await page.close();
  }
}

async function checkFallback(browser) {
  const page = await browser.newPage({ reducedMotion: "reduce", ignoreHTTPSErrors });
  try {
    let attempts = 0;
    await page.route(url => url.pathname.endsWith("/amnh-5027.glb"), route => {
      attempts++;
      return attempts === 1 ? route.abort() : route.continue();
    });
    await page.goto(base);
    await page.getByRole("link", { name: "Take the guided tour" }).click();
    await page.getByRole("button", { name: "Retry 3D" }).waitFor();
    await guidedStop(page, "Ribs").click();
    await expectStop(page, "Ribs");
    const poster = page.locator(".guide-poster");
    assert.match(await poster.getAttribute("src"), /rex-guide-ribs.webp$/);
    await poster.evaluate(img => img.decode());
    await page.getByRole("button", { name: "Retry 3D" }).click();
    await page.getByRole("button", { name: "Rotate freely" }).waitFor();
    await expectTarget(page, 5.9294);
    assert.equal(attempts, 2);
    console.log("Hero entry, still-image fallback, and model retry passed");
  } finally {
    await page.close();
  }
}

async function checkHatcher(browser, width) {
  const mobile = width < 760;
  const page = await browser.newPage({
    viewport: { width, height: mobile ? 740 : 900 },
    hasTouch: mobile,
    reducedMotion: "reduce",
    ignoreHTTPSErrors,
  });
  try {
    let modelRequests = 0;
    page.on("request", request => {
      if (request.url().endsWith("/hatcher.glb")) modelRequests++;
    });
    await page.goto(new URL("triceratops.html#hatcher-frill", base).href);
    const frill = page.locator("#hatcher-frill");
    const photo = frill.locator(".guide-evidence img");
    await photo.evaluate(img => img.decode());
    assert.equal(modelRequests, 0);
    assert.match(await photo.getAttribute("alt"), /Big John/);
    const picker = page.getByRole("combobox", { name: "Jump to an anatomy stop" });
    if (mobile) {
      assert.equal(await picker.inputValue(), "#hatcher-frill");
      assert.ok((await page.locator(".guide-stage").boundingBox()).height <= 265);
    } else {
      await expectStop(page, "Frill");
    }
    await page.getByRole("button", { name: "Start guided 3D" }).click();
    await page.getByRole("button", { name: "Rotate freely" }).waitFor();
    await expectTarget(page, 0.2837, .12);
    assert.equal(modelRequests, 1);
    await snapshot(page, "hatcher-guide-" + width);

    await frill.getByRole("link", { name: "Follow the evidence from Big John’s injury" }).click();
    await page.waitForURL("**/triceratops.html#trike-frill-evidence");
    const story = page.locator("#trike-frill-evidence");
    await story.locator("img").evaluate(img => img.decode());
    await snapshot(page, "big-john-story-" + width);
    await story.getByRole("link", { name: "Locate Big John on the map" }).click();
    await page.waitForURL("**/triceratops.html#trike-geography");
    const detail = page.locator("#map-detail");
    assert.match(await detail.textContent(), /South Dakota.*Big John.*Hell Creek Formation/);
    assert.equal(await page.locator("#map-controls").getByRole("button", { name: "Big John" }).getAttribute("aria-pressed"), "true");
    await detail.getByRole("link", { name: "See Big John’s frill fossil" }).click();
    await story.getByRole("link", { name: "Return to the frill in the tour" }).click();
    await page.waitForURL("**/triceratops.html#hatcher-frill");
    await expectTarget(page, 0.2837, .12);

    if (mobile) await picker.selectOption("#hatcher-ribs");
    else await guidedStop(page, "Ribs").click();
    await expectTarget(page, 0.7111, .12);
    const rib = page.locator("#hatcher-ribs .guide-evidence");
    assert.match(await rib.textContent(), /RGM\.1394097/);
    await rib.locator("img").evaluate(img => img.decode());
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    console.log("Hatcher’s guided camera, rib fossil and Big John’s tour-to-map route passed at " + width + "px");
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: launchArgs });
  try {
    await checkDesktop(browser);
    await checkMobile(browser, 390);
    await checkMobile(browser, 320);
    await checkFallback(browser);
    await checkHatcher(browser, 1440);
    await checkHatcher(browser, 390);
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
