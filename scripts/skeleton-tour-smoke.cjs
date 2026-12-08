const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const base = process.env.EXHIBIT_URL || "http://localhost:3000/";
const url = new URL("#skeleton-3d", base).href;
const launchArgs = ["--no-sandbox", "--enable-unsafe-swiftshader", "--use-angle=swiftshader"];
const ignoreHTTPSErrors = process.env.EXHIBIT_IGNORE_HTTPS === "true";

function modelOrbit(viewer) {
  return viewer.evaluate(element => {
    const { theta, radius } = element.getCameraOrbit();
    return { theta, radius };
  });
}

async function snapshot(page, name) {
  if (!process.env.EXHIBIT_SCREENSHOTS) return;
  await page.locator("#skeleton-inspector").screenshot({ path: process.env.EXHIBIT_SCREENSHOTS + "/" + name + ".png" });
}

async function checkDesktop(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, ignoreHTTPSErrors });
  try {
    let requests = 0;
    page.on("request", request => {
      if (request.url().endsWith("/amnh-5027.glb")) requests++;
    });
    await page.goto(base);
    await page.locator(".book-intro").waitFor({ state: "hidden" });
    assert.equal(requests, 0);
    const entrance = page.getByRole("link", { name: "Explore the skeleton" });
    await entrance.click();
    const inspector = page.getByRole("dialog");
    const stage = inspector.locator(".skeleton-tour-stage");
    const viewer = stage.locator("model-viewer");
    const pause = inspector.getByRole("button", { name: "Pause orbit" });
    await pause.waitFor();
    assert.equal(requests, 1);
    const bounds = await inspector.boundingBox();
    assert.deepEqual(bounds, { x: 0, y: 0, width: 1440, height: 900 });
    const original = await modelOrbit(viewer);
    await page.waitForFunction(theta => {
      return Math.abs(document.querySelector(".skeleton-tour-stage model-viewer").getCameraOrbit().theta - theta) > 0.06;
    }, original.theta);

    await pause.click();
    assert.equal(await inspector.getByRole("button", { name: "Resume orbit" }).getAttribute("aria-pressed"), "false");
    await inspector.getByRole("button", { name: "Whole skeleton" }).click();
    await page.waitForFunction(() => {
      const theta = document.querySelector(".skeleton-tour-stage model-viewer").getCameraOrbit().theta;
      return Math.abs(Math.atan2(Math.sin(theta - Math.PI), Math.cos(theta - Math.PI))) < 0.03;
    });
    await snapshot(page, "skeleton-desktop");
    const whole = await modelOrbit(viewer);
    await viewer.getByRole("button", { name: "Skull", exact: true }).click();
    assert.equal(await page.locator("#skeleton-tour-detail h3").textContent(), "Skull");
    await page.waitForFunction(radius => {
      return document.querySelector(".skeleton-tour-stage model-viewer").getCameraOrbit().radius < radius * 0.62;
    }, whole.radius);
    await page.waitForFunction(() => {
      const target = document.querySelector(".skeleton-tour-stage model-viewer").getCameraTarget();
      return Math.abs(target.x - 19.8196) < 0.4;
    });
    await snapshot(page, "skeleton-skull");
    await inspector.locator(".skeleton-tour-fossils summary").click();
    for (const [region, photo] of [
      ["Jaws", "sue-skull-fossil.webp"],
      ["Teeth", "fossils/tooth.webp"],
      ["Eye socket", "fossils/skull.webp"],
    ]) {
      await inspector.locator("#tour-fossil-options").getByRole("button", { name: region, exact: true }).click();
      const image = inspector.locator(".fossil-photo img");
      assert.equal(await image.getAttribute("src"), "assets/" + photo);
      await image.evaluate(img => img.decode());
      assert.equal(await inspector.locator("#skeleton-tour-detail h3").textContent(), "Skull");
    }
    await snapshot(page, "skeleton-evidence");
    await inspector.locator(".skeleton-tour-fossils summary").click();
    await inspector.getByRole("button", { name: "Whole skeleton" }).click();
    assert.equal(await page.locator("#skeleton-tour-detail h3").textContent(), "Whole skeleton");

    const stageBox = await stage.boundingBox();
    const beforeDrag = await modelOrbit(viewer);
    await page.mouse.move(stageBox.x + stageBox.width * 0.25, stageBox.y + stageBox.height * 0.27);
    await page.mouse.down();
    await page.mouse.move(stageBox.x + stageBox.width * 0.52, stageBox.y + stageBox.height * 0.31, { steps: 12 });
    await page.mouse.up();
    await page.waitForFunction(theta => {
      return Math.abs(document.querySelector(".skeleton-tour-stage model-viewer").getCameraOrbit().theta - theta) > 0.12;
    }, beforeDrag.theta);

    await page.keyboard.press("Escape");
    await inspector.waitFor({ state: "hidden" });
    assert.equal(await entrance.evaluate(element => document.activeElement === element), true);
    await entrance.click();
    await inspector.getByRole("button", { name: "Whole skeleton" }).waitFor();
    assert.equal(requests, 1);
    await inspector.getByRole("button", { name: "Close exhibit" }).click();
    await inspector.waitFor({ state: "hidden" });
    console.log("Desktop immersive view, orbit, drag, close-up, exit and reopen passed");
  } finally {
    await page.close();
  }
}

async function checkMobile(browser, width) {
  const page = await browser.newPage({
    viewport: { width, height: 700 },
    hasTouch: true,
    reducedMotion: "reduce",
    ignoreHTTPSErrors,
  });
  try {
    await page.goto(url);
    await page.getByRole("button", { name: "Start 3D tour" }).tap();
    const inspector = page.getByRole("dialog");
    const stage = inspector.locator(".skeleton-tour-stage");
    const viewer = stage.locator("model-viewer");
    const whole = inspector.getByRole("button", { name: "Whole skeleton" });
    await whole.waitFor();
    assert.equal(await inspector.locator("#toggle-skeleton-orbit").isHidden(), true);
    const original = await modelOrbit(viewer);
    const note = page.locator("#skeleton-tour-detail");
    const regions = page.locator("#skeleton-tour-regions");
    const names = ["Skull", "Forelimbs", "Rib cage", "Hindlimbs", "Tail"];
    const boxes = await Promise.all(names.map(name => viewer.getByRole("button", { name, exact: true }).boundingBox()));
    const canvas = await viewer.boundingBox();
    for (const box of boxes) {
      assert.ok(Math.round(box.width) >= 44 && Math.round(box.height) >= 44);
      assert.ok(box.x >= canvas.x && box.x + box.width <= canvas.x + canvas.width);
    }
    for (const [a, b] of [[0, 1], [1, 2]]) {
      const first = boxes[a];
      const next = boxes[b];
      assert.ok(first.y + first.height <= next.y || next.y + next.height <= first.y);
    }
    await snapshot(page, "skeleton-mobile-" + width);

    const initialScroll = await page.evaluate(() => scrollY);
    for (const name of ["Skull", "Forelimbs", "Tail"]) {
      await viewer.getByRole("button", { name, exact: true }).tap();
      assert.equal(await note.locator("h3").textContent(), name);
      assert.ok((await modelOrbit(viewer)).radius < original.radius * 0.8);
      await page.waitForFunction(() => {
        const note = document.querySelector(".skeleton-tour-dock").getBoundingClientRect();
        const stage = document.querySelector(".skeleton-tour-stage").getBoundingClientRect();
        const regions = document.querySelector("#skeleton-tour-regions").getBoundingClientRect();
        return Math.abs(note.top - stage.bottom) < 2 &&
          note.bottom < innerHeight && regions.top >= note.bottom;
      }, {}, { timeout: 5000 });
      assert.equal(await page.evaluate(() => scrollY), initialScroll);
      if (name === "Skull") {
        const evidence = inspector.locator(".skeleton-tour-fossils");
        await evidence.locator("summary").tap();
        await evidence.getByRole("button", { name: "Teeth", exact: true }).tap();
        assert.equal(await evidence.locator(".fossil-photo img").getAttribute("src"), "assets/fossils/tooth.webp");
        if (process.env.EXHIBIT_SCREENSHOTS) await snapshot(page, "skeleton-evidence-" + width);
        await evidence.locator("summary").tap();
      }
      if (name === "Skull" && process.env.EXHIBIT_SCREENSHOTS) {
        await page.screenshot({ path: process.env.EXHIBIT_SCREENSHOTS + "/skeleton-note-" + width + ".png" });
      }
      if (name !== "Tail") await whole.tap();
    }
    await regions.getByRole("button", { name: "Hindlimbs" }).tap();
    assert.equal(await note.locator("h3").textContent(), "Hindlimbs");
    await whole.tap();
    const session = await page.context().newCDPSession(page);
    const beforeSwipe = await modelOrbit(viewer);
    const swipeY = Math.round(canvas.y + canvas.height * 0.16);
    const swipeX = Math.round(canvas.x + canvas.width * 0.28);
    await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: swipeX, y: swipeY }] });
    for (const offset of [18, 36, 54, 72]) {
      await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: swipeX + offset, y: swipeY }] });
    }
    await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await page.waitForFunction(theta => {
      return Math.abs(document.querySelector(".skeleton-tour-stage model-viewer").getCameraOrbit().theta - theta) > 0.08;
    }, beforeSwipe.theta);
    await session.detach();
    assert.equal(await page.evaluate(() => scrollY), initialScroll);
    console.log("Mobile orbit swipe, touch targets, note visibility and reduced motion passed at " + width + "px");
  } finally {
    await page.close();
  }
}

async function checkFallback(browser) {
  const page = await browser.newPage({ ignoreHTTPSErrors });
  try {
    await page.route("**/amnh-5027.glb", route => route.abort());
    await page.goto(url);
    await page.getByRole("button", { name: "Start 3D tour" }).click();
    await page.getByRole("button", { name: "Retry 3D scan" }).waitFor();
    await page.locator("#skeleton-tour-regions").getByRole("button", { name: "Forelimbs" }).click();
    assert.equal(await page.locator("#skeleton-tour-detail h3").textContent(), "Forelimbs");
    await page.locator(".skeleton-tour-poster").evaluate(img => img.decode());
    console.log("Static fallback passed");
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
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
