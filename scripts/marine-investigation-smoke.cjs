const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const base = process.env.EXHIBIT_URL || "http://localhost:3000/";
const marine = new URL("mosasaurus.html", base).href;
const ignoreHTTPSErrors = process.env.EXHIBIT_IGNORE_HTTPS === "true";

async function capture(page, name) {
  if (process.env.EXHIBIT_SCREENSHOTS) {
    await page.screenshot({ path: process.env.EXHIBIT_SCREENSHOTS + "/hunt-" + name + ".png" });
  }
}

async function checkInvestigation(browser, width) {
  const phone = width <= 760;
  const page = await browser.newPage({
    viewport: { width, height: phone ? 740 : 900 },
    hasTouch: phone, reducedMotion: "reduce", ignoreHTTPSErrors,
  });
  const failures = [];
  const modelRequests = [];
  page.on("pageerror", error => failures.push(error.message));
  page.on("request", request => {
    if (new URL(request.url()).pathname.endsWith("mosasaurus-crown-reconstruction.glb")) modelRequests.push(request.url());
  });

  try {
    await page.goto(marine);
    await page.getByRole("link", { name: "Investigate the bite" }).click();
    await page.waitForURL(marine + "#marine-fossil");
    const exhibit = page.getByRole("region", { name: "What bit this sea urchin?" });
    const tabs = exhibit.getByRole("tablist", { name: "Feeding evidence" });
    const tooth = tabs.getByRole("tab", { name: "Tooth" });
    const jaw = tabs.getByRole("tab", { name: "Jaw" });
    const bite = tabs.getByRole("tab", { name: "Bite marks" });
    for (const tab of [tooth, jaw, bite]) assert.ok((await tab.boundingBox()).height >= 44);

    const toothPanel = exhibit.getByRole("tabpanel", { name: "Tooth" });
    const edge = toothPanel.getByRole("button", { name: "Cutting edge", exact: true });
    const figure = toothPanel.locator(".fossil-viewer-poster");
    await edge.click();
    assert.equal(await edge.getAttribute("aria-pressed"), "true");
    assert.equal(await figure.locator(".hunt-tooth-pointer").getAttribute("data-point"), "edge");
    assert.deepEqual(modelRequests, [], "The tooth can be inspected without loading 3D");

    if (phone) await jaw.tap();
    else await tooth.press("ArrowRight");
    assert.equal(await jaw.getAttribute("aria-selected"), "true");
    const jawPanel = exhibit.getByRole("tabpanel", { name: "Jaw" });
    await jawPanel.getByRole("heading", { name: "How the teeth fit together" }).waitFor();
    assert.match(await jawPanel.innerText(), /premaxilla/);
    const picture = jawPanel.getByRole("link", { name: /Enlarge jaw photo/ });
    await picture.click();
    const jawDialog = page.getByRole("dialog", { name: "Mosasaurus jaw" });
    await jawDialog.waitFor();
    await jawDialog.getByRole("button", { name: "Close" }).click();
    assert.equal(await picture.evaluate(link => link === document.activeElement), true);

    const diagram = jawPanel.getByRole("img", { name: /Front of the upper jaw/ });
    await diagram.evaluate(image => image.decode());
    assert.ok((await diagram.boundingBox()).width >= 240);
    await diagram.scrollIntoViewIfNeeded();
    await capture(page, "jaw-" + width);
    const compare = jawPanel.getByRole("link", { name: "Compare with the bite marks" });
    assert.ok((await compare.boundingBox()).height >= 44);
    if (phone) await compare.tap();
    else await compare.press("Enter");
    await page.waitForURL(marine + "#marine-bite-marks");
    const bitePanel = exhibit.getByRole("tabpanel", { name: "Bite marks" });
    assert.equal(await bite.getAttribute("aria-selected"), "true");
    assert.equal(await bitePanel.evaluate(panel => panel === document.activeElement), true);
    await bitePanel.getByRole("heading", { name: "Two punctures and a survivor" }).waitFor();
    const rings = bitePanel.locator(".hunt-bite-ring");
    assert.equal(await rings.count(), 2);
    for (const ring of await rings.all()) {
      const bounds = await ring.boundingBox();
      const chapterBar = await page.getByRole("navigation", { name: "Marine chapters" }).boundingBox();
      assert.ok(bounds.y >= chapterBar.y + chapterBar.height && bounds.y + bounds.height <= (phone ? 740 : 900),
        "The comparison reveals both highlighted punctures on screen");
    }
    if (phone) {
      const scan = await bitePanel.getByRole("img").boundingBox();
      const takeaway = await bitePanel.locator(".hunt-takeaway").boundingBox();
      const details = await bitePanel.locator(".hunt-reading").boundingBox();
      const credit = await bitePanel.locator(".hunt-credit").boundingBox();
      assert.ok(takeaway.y - (scan.y + scan.height) < 24, "Put the takeaway just beneath the image");
      assert.ok(credit.y > details.y, "Show the evidence before the credit on phones");
    }
    assert.match(await bitePanel.innerText(), /begin healing/);
    assert.match(await bitePanel.innerText(), /interpretation/);
    assert.equal(await bitePanel.getByRole("link", { name: "Read the sea urchin bite study" }).getAttribute("href"), "https://doi.org/10.20341/gb.2025.011");
    await bitePanel.getByRole("img").evaluate(image => image.decode());
    await tabs.scrollIntoViewIfNeeded();
    await capture(page, "bite-" + width);
    await bitePanel.getByRole("link", { name: /Enlarge the puncture diagram/ }).click();
    const biteDialog = page.getByRole("dialog", { name: "Bite marks on a fossil sea urchin" });
    await biteDialog.waitFor();
    await page.keyboard.press("Escape");
    await biteDialog.waitFor({ state: "hidden" });

    const verdictLink = bitePanel.getByRole("link", { name: "Make your call" });
    if (phone) await verdictLink.tap();
    else await verdictLink.press("Enter");
    await page.waitForURL(marine + "#marine-verdict");
    const verdict = page.getByRole("region", { name: "Make your call" });
    assert.equal(await verdict.evaluate(section => document.activeElement === section), true);
    const check = verdict.getByRole("button", { name: "Check my answer" });
    const choices = verdict.getByRole("radio");
    const summary = verdict.locator("summary");
    await choices.first().check();
    await check.press("Enter");
    assert.match(await verdict.getByRole("status").innerText(), /identity as an inference/);
    assert.equal(await verdict.locator("details").getAttribute("open"), null);
    await choices.first().press("ArrowDown");
    assert.equal(await choices.nth(1).isChecked(), true);
    if (phone) await check.tap();
    else await check.press("Enter");
    assert.match(await verdict.getByRole("status").innerText(), /best match/);
    assert.equal(await verdict.locator("details").getAttribute("open"), "");
    await summary.scrollIntoViewIfNeeded();
    await capture(page, "conclusion-" + width);

    await page.goBack();
    await bitePanel.waitFor();
    await page.goBack();
    await jawPanel.waitFor();
    await tooth.click();
    assert.equal(await edge.getAttribute("aria-pressed"), "true");
    const startModel = toothPanel.getByRole("button", { name: "Rotate the tooth in 3D" });
    if (phone) await startModel.tap();
    else await startModel.press("Enter");
    await page.waitForFunction(() => document.querySelector("#marine-tooth-stage model-viewer")?.loaded);
    const reset = toothPanel.getByRole("button", { name: "Reset view" });
    await reset.waitFor();
    const model = toothPanel.locator("model-viewer");
    const tipPin = model.getByRole("button", { name: "Inspect the pointed tip" });
    const edgePin = model.getByRole("button", { name: "Inspect the cutting edge" });
    await tipPin.waitFor();
    await edgePin.waitFor();
    assert.equal(await edgePin.getAttribute("aria-pressed"), "true");
    if (phone) await tipPin.tap();
    else await tipPin.click();
    assert.equal(await toothPanel.getByRole("button", { name: "Pointed tip", exact: true }).getAttribute("aria-pressed"), "true");
    await edgePin.click();
    assert.equal(await edge.getAttribute("aria-pressed"), "true");
    assert.equal(await toothPanel.locator("#hunt-edge-note").isVisible(), true);
    const control = await tipPin.boundingBox();
    const stage = await model.boundingBox();
    assert.ok(control.y >= stage.y && control.y + control.height < stage.y + stage.height, "Tip remains tappable inside the viewer");
    await tabs.scrollIntoViewIfNeeded();
    await capture(page, "tooth-" + width);

    await bite.click();
    await tooth.click();
    assert.equal(await model.evaluate(viewer => viewer.loaded), true);
    assert.equal(modelRequests.length, 1);
    assert.deepEqual(failures, []);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    console.log("Jaw comparison, fossil images, 3D hotspots, and history passed at " + width + "px");
  } finally {
    await page.close();
  }
}

async function checkFallback(browser) {
  const direct = await browser.newPage({ ignoreHTTPSErrors, reducedMotion: "reduce" });
  try {
    await direct.goto(marine + "#marine-bite-marks");
    await direct.getByRole("tabpanel", { name: "Bite marks" }).waitFor();
    assert.equal(await direct.getByRole("tab", { name: "Bite marks" }).getAttribute("aria-selected"), "true");
    await direct.getByRole("tab", { name: "Tooth" }).click();
    await direct.route("**/assets/models/mosasaurus-crown-reconstruction.glb*", route => route.abort());
    await direct.getByRole("button", { name: "Rotate the tooth in 3D" }).click();
    await direct.getByRole("button", { name: "Retry 3D model" }).waitFor();
    await direct.getByRole("button", { name: "Cutting edge", exact: true }).click();
    assert.equal(await direct.locator("#hunt-edge-note").isVisible(), true);
  } finally {
    await direct.close();
  }

  const staticPage = await browser.newPage({ javaScriptEnabled: false, ignoreHTTPSErrors });
  try {
    await staticPage.goto(marine + "#marine-fossil");
    for (const heading of ["A tooth built to grip", "How the teeth fit together", "Two punctures and a survivor"]) {
      assert.equal(await staticPage.getByRole("heading", { name: heading, exact: true }).isVisible(), true);
    }
    assert.equal(await staticPage.getByRole("tablist").count(), 0);
    await staticPage.getByRole("link", { name: "Compare with the bite marks" }).press("Enter");
    await staticPage.waitForURL(marine + "#marine-bite-marks");
    await staticPage.getByRole("link", { name: "Make your call" }).press("Enter");
    await staticPage.waitForURL(marine + "#marine-verdict");
    const verdict = staticPage.getByRole("region", { name: "Make your call" });
    await verdict.locator("summary").press("Enter");
    assert.equal(await verdict.locator("details").getAttribute("open"), "");
    assert.match(await verdict.innerText(), /exact attacker.*uncertain/);
    console.log("Direct bite link, blocked 3D model, and no-JavaScript evidence and conclusion passed");
  } finally {
    await staticPage.close();
  }
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
  });
  try {
    for (const width of [1440, 390, 320]) await checkInvestigation(browser, width);
    await checkFallback(browser);
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
