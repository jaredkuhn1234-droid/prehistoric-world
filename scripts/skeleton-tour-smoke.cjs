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
  await page.locator(".skeleton-tour-stage").screenshot({ path: process.env.EXHIBIT_SCREENSHOTS + "/" + name + ".png" });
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
    await page.getByRole("link", { name: "Explore the skeleton" }).click();
    const stage = page.locator(".skeleton-tour-stage");
    const viewer = stage.locator("model-viewer");
    const pause = stage.getByRole("button", { name: "Pause orbit" });
    await pause.waitFor();
    assert.equal(requests, 1);
    const original = await modelOrbit(viewer);
    await page.waitForFunction(theta => {
      return Math.abs(document.querySelector(".skeleton-tour-stage model-viewer").getCameraOrbit().theta - theta) > 0.06;
    }, original.theta);

    await pause.click();
    assert.equal(await stage.getByRole("button", { name: "Resume orbit" }).getAttribute("aria-pressed"), "false");
    await stage.getByRole("button", { name: "Whole skeleton" }).click();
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
    await stage.getByRole("button", { name: "Whole skeleton" }).click();
    assert.equal(await page.locator("#skeleton-tour-detail h3").textContent(), "AMNH 5027");
    console.log("Desktop orbit, focus and reset passed");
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
    const stage = page.locator(".skeleton-tour-stage");
    const viewer = stage.locator("model-viewer");
    const whole = stage.getByRole("button", { name: "Whole skeleton" });
    await whole.waitFor();
    assert.equal(await stage.locator("#toggle-skeleton-orbit").isHidden(), true);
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

    // Start with the note extending under the bottom edge to exercise the scroll.
    await stage.evaluate(element => {
      scrollBy({ top: element.getBoundingClientRect().bottom - innerHeight + 30, behavior: "instant" });
    });
    for (const name of ["Skull", "Forelimbs", "Tail"]) {
      await viewer.getByRole("button", { name, exact: true }).tap();
      assert.equal(await note.locator("h3").textContent(), name);
      assert.ok((await modelOrbit(viewer)).radius < original.radius * 0.8);
      await page.waitForFunction(() => {
        const note = document.querySelector("#skeleton-tour-detail").getBoundingClientRect();
        const stage = document.querySelector(".skeleton-tour-stage").getBoundingClientRect();
        const regions = document.querySelector("#skeleton-tour-regions").getBoundingClientRect();
        const bar = document.querySelector(".chapter-nav").getBoundingClientRect();
        return Math.abs(note.top - stage.bottom) < 2 &&
          note.top >= bar.bottom && note.bottom < innerHeight &&
          regions.top >= note.bottom;
      }, {}, { timeout: 5000 });
      if (name === "Skull" && process.env.EXHIBIT_SCREENSHOTS) {
        await page.screenshot({ path: process.env.EXHIBIT_SCREENSHOTS + "/skeleton-note-" + width + ".png" });
      }
      if (name !== "Tail") await whole.tap();
    }
    await regions.getByRole("button", { name: "Hindlimbs" }).tap();
    assert.equal(await note.locator("h3").textContent(), "Hindlimbs");
    console.log("Mobile touch targets, note visibility and reduced motion passed at " + width + "px");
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
    await page.getByRole("button", { name: "Retry 3D tour" }).waitFor();
    await page.locator("#skeleton-tour-regions").getByRole("button", { name: "Forelimbs" }).click();
    assert.equal(await page.locator("#skeleton-tour-detail h3").textContent(), "Forelimbs");
    await page.locator(".skeleton-tour-poster img").evaluate(img => img.decode());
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
