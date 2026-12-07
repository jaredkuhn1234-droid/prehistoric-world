const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const base = process.env.EXHIBIT_URL || "http://localhost:3000/";
const url = new URL("#fossil-3d", base).href;
const modelPath = "/assets/models/peter-tibia.glb";

async function checkViewer(browser, width) {
  const mobile = width < 700;
  const page = await browser.newPage({
    viewport: { width, height: 870 },
    hasTouch: mobile,
    ignoreHTTPSErrors: process.env.EXHIBIT_IGNORE_HTTPS === "true",
  });
  try {
    const modelRequests = [];
    page.on("request", request => {
      if (request.url().includes(modelPath)) modelRequests.push(request);
    });
    await page.goto(url);
    const info = page.locator("#fossil-part-info h3");
    const controls = page.locator("#fossil-part-controls");
    await controls.getByRole("button", { name: "Ankle end" }).click();
    assert.equal(await info.textContent(), "Ankle end");
    assert.equal(modelRequests.length, 0);

    await page.getByRole("button", { name: "Load interactive 3D model" }).click();
    const viewer = page.locator("#fossil-viewer-stage model-viewer");
    const reset = page.getByRole("button", { name: "Reset view" });
    await reset.waitFor();
    assert.equal(await viewer.evaluate(element => element.loaded), true);
    assert.equal(modelRequests.length, 1);

    for (const name of ["Knee end", "Shaft", "Ankle end"]) {
      const marker = viewer.getByRole("button", { name });
      await page.waitForFunction(label => {
        const pin = document.querySelector('model-viewer button[aria-label="' + label + '"]');
        return pin?.hasAttribute("data-visible");
      }, name);
      if (mobile) await marker.tap();
      else await marker.click();
      assert.equal(await info.textContent(), name);
      assert.equal(await controls.getByRole("button", { name }).getAttribute("aria-pressed"), "true");
    }

    if (!mobile) {
      await viewer.scrollIntoViewIfNeeded();
      const box = await viewer.boundingBox();
      const original = await viewer.evaluate(element => element.getCameraOrbit().theta);
      await page.mouse.move(box.x + box.width * 0.32, box.y + box.height * 0.45);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.56, box.y + box.height * 0.45, { steps: 12 });
      await page.mouse.up();
      await page.waitForFunction(theta => {
        return Math.abs(document.querySelector("model-viewer").getCameraOrbit().theta - theta) > 0.05;
      }, original);
      const radius = await viewer.evaluate(element => element.getCameraOrbit().radius);
      await page.mouse.wheel(0, -240);
      await page.waitForFunction(initialRadius => {
        return document.querySelector("model-viewer").getCameraOrbit().radius < initialRadius - 0.05;
      }, radius);
      await reset.click();
      await page.waitForFunction(theta => {
        return Math.abs(document.querySelector("model-viewer").getCameraOrbit().theta - theta) < 0.01;
      }, original);
    }

    if (process.env.EXHIBIT_SCREENSHOTS) {
      await page.locator("#fossil-3d").screenshot({ path: process.env.EXHIBIT_SCREENSHOTS + "/fossil-" + width + ".png" });
    }
    console.log("3D fossil viewer passed at " + width + "px");
  } finally {
    await page.close();
  }
}

async function checkFallback(browser) {
  const page = await browser.newPage({ ignoreHTTPSErrors: process.env.EXHIBIT_IGNORE_HTTPS === "true" });
  try {
    await page.route("**/peter-tibia.glb", route => route.abort());
    await page.goto(url);
    await page.getByRole("button", { name: "Load interactive 3D model" }).click();
    await page.getByRole("button", { name: "Retry 3D model" }).waitFor();
    assert.equal(await page.locator(".fossil-viewer-poster img").isVisible(), true);
    await page.locator("#fossil-part-controls").getByRole("button", { name: "Shaft" }).click();
    assert.equal(await page.locator("#fossil-part-info h3").textContent(), "Shaft");
    console.log("3D fossil fallback passed");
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
    await checkViewer(browser, 1440);
    await checkViewer(browser, 390);
    await checkFallback(browser);
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
