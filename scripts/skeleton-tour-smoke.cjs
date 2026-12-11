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
      if (request.url().endsWith("/trex-replica.glb")) requests++;
    });
    await page.goto(base);
    await page.locator(".book-intro").waitFor({ state: "hidden" });
    assert.equal(requests, 0);
    const entrance = page.getByRole("link", { name: "Rotate the skeleton yourself" });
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
      return Math.abs(Math.atan2(Math.sin(theta - 1.75 * Math.PI), Math.cos(theta - 1.75 * Math.PI))) < 0.03;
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
      return Math.abs(target.x + 3.5396) < 0.25;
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
    await page.getByRole("button", { name: "Open interactive 3D viewer" }).tap();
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
    await page.route("**/trex-replica.glb", route => route.abort());
    await page.goto(url);
    await page.getByRole("button", { name: "Open interactive 3D viewer" }).click();
    await page.getByRole("button", { name: "Retry 3D scan" }).waitFor();
    await page.locator("#skeleton-tour-regions").getByRole("button", { name: "Forelimbs" }).click();
    assert.equal(await page.locator("#skeleton-tour-detail h3").textContent(), "Forelimbs");
    await page.locator(".skeleton-tour-poster").evaluate(img => img.decode());
    console.log("Static fallback passed");
  } finally {
    await page.close();
  }
}

async function checkHatcher(browser, width) {
  const mobile = width < 700;
  const page = await browser.newPage({
    viewport: { width, height: mobile ? 740 : 900 },
    hasTouch: mobile,
    reducedMotion: mobile ? "reduce" : "no-preference",
    ignoreHTTPSErrors,
  });
  try {
    const errors = [];
    let requests = 0;
    page.on("pageerror", error => errors.push(error.message));
    page.on("request", request => {
      if (request.url().endsWith("/hatcher.glb")) requests++;
    });
    await page.goto(new URL("triceratops.html", base).href);
    const atlas = page.locator("#trike-geography");
    const mapDetail = atlas.locator("#map-detail");
    const sites = atlas.locator("#map-controls");
    await atlas.locator("#map-markers .exhibit-marker").nth(1).click();
    assert.equal(await sites.getByRole("button", { name: "Horridus" }).getAttribute("aria-pressed"), "true");
    assert.match(await mapDetail.textContent(), /Montana, USA.*Melbourne Museum/);
    await sites.getByRole("button", { name: "Paris skull" }).click();
    assert.match(await mapDetail.textContent(), /MNHN 1912.20/);
    await sites.getByRole("button", { name: "Big John" }).click();
    assert.match(await mapDetail.textContent(), /South Dakota.*Hell Creek Formation/s);
    await sites.getByRole("button", { name: "Hatcher" }).click();
    assert.match(await mapDetail.textContent(), /Niobrara County/);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.equal(requests, 0);
    if (process.env.EXHIBIT_SCREENSHOTS) {
      await atlas.locator("h2").evaluate(heading => heading.scrollIntoView({ block: "center" }));
      await page.screenshot({ path: process.env.EXHIBIT_SCREENSHOTS + "/hatcher-map-" + width + ".png" });
    }

    const open = page.getByRole("button", { name: "Open interactive 3D viewer" });
    const chapters = page.getByRole("navigation", { name: "Triceratops chapters" });
    if (mobile) await chapters.getByRole("button", { name: /^Chapters/ }).tap();
    await chapters.getByRole("link", { name: "Guided tour", exact: true }).click();
    await page.waitForURL("**/triceratops.html#trike-tour");
    await open.click();
    const inspector = page.getByRole("dialog");
    const viewer = inspector.locator("model-viewer");
    const whole = inspector.getByRole("button", { name: "Whole mount" });
    const heading = inspector.locator("#skeleton-tour-detail h3");
    const regions = inspector.getByRole("group", { name: "Skeleton regions" });
    await whole.waitFor();
    assert.equal(requests, 1);
    assert.match(await inspector.getByRole("heading", { level: 2 }).textContent(), /USNM PAL500000/);
    if (mobile) {
      assert.equal(await inspector.locator("#toggle-skeleton-orbit").isHidden(), true);
    } else {
      const original = await modelOrbit(viewer);
      await page.waitForFunction(theta => {
        return Math.abs(document.querySelector(".skeleton-tour-stage model-viewer").getCameraOrbit().theta - theta) > 0.06;
      }, original.theta);
      await inspector.getByRole("button", { name: "Pause orbit" }).click();
      await whole.click();
      await page.waitForFunction(() => {
        const theta = document.querySelector(".skeleton-tour-stage model-viewer").getCameraOrbit().theta;
        return Math.cos(theta - 1.5 * Math.PI) > 0.9999;
      });
    }
    await snapshot(page, "hatcher-whole-" + width);

    const skull = viewer.getByRole("button", { name: "Horns" });
    if (mobile) await skull.tap();
    else await skull.click();
    assert.equal(await heading.textContent(), "Horns");
    await page.waitForFunction(() => {
      const target = document.querySelector(".skeleton-tour-stage model-viewer").getCameraTarget();
      return Math.abs(target.z - 2.4819) < 0.15;
    });
    await whole.click();
    for (const name of ["Horns", "Beak", "Rib cage", "Forelimbs", "Hindlimbs", "Tail", "Frill"]) {
      await regions.getByRole("button", { name, exact: true }).click();
      assert.equal(await heading.textContent(), name);
    }
    const evidence = inspector.locator(".skeleton-tour-fossils");
    const evidenceSummary = evidence.locator("summary");
    assert.equal(await evidenceSummary.textContent(), "See fossil photograph");
    await evidenceSummary.click();
    const photo = evidence.locator("img");
    await photo.waitFor();
    assert.equal(await photo.getAttribute("src"), "assets/fossils/triceratops-frill.webp");
    await photo.evaluate(img => img.decode());
    assert.match(await evidence.textContent(), /Big John.*CC BY-SA 4.0/s);
    await snapshot(page, "hatcher-frill-" + width);
    for (const [region, bone, accession] of [
      ["Rib cage", "rib", "RGM.1394097"],
      ["Forelimbs", "humerus", "RGM.1394102"],
      ["Hindlimbs", "femur", "RGM.1394110"],
    ]) {
      await regions.getByRole("button", { name: region, exact: true }).click();
      const imagePath = "assets/fossils/triceratops-" + bone + ".webp";
      assert.equal(await photo.getAttribute("src"), imagePath);
      await photo.evaluate(img => img.decode());
      assert.ok((await evidence.locator(".fossil-specimen").textContent()).includes(accession));
      assert.equal(await evidence.locator(".fossil-license").textContent(), "CC BY 4.0");
      assert.equal(await evidence.getByRole("link", { name: "Open larger image" }).getAttribute("href"), imagePath);
    }
    await snapshot(page, "hatcher-femur-" + width);
    await regions.getByRole("button", { name: "Tail", exact: true }).click();
    assert.equal(await evidenceSummary.textContent(), "See 3D mount image");
    assert.equal(await photo.getAttribute("src"), "assets/fossils/hatcher-tail.webp");
    await photo.evaluate(img => img.decode());
    assert.match(await evidence.textContent(), /Rendered from the composite mount/);
    await page.keyboard.press("Escape");
    await inspector.waitFor({ state: "hidden" });
    assert.equal(await open.evaluate(element => document.activeElement === element), true);
    assert.deepEqual(errors, []);
    console.log("Hatcher orbit, regions, evidence and fossil sites passed at " + width + "px");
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
    await checkHatcher(browser, 320);
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
