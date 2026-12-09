const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const base = process.env.EXHIBIT_URL || "http://localhost:3000/";
const exhibitURL = new URL("#trex-growth", base).href;
const ignoreHTTPSErrors = process.env.EXHIBIT_IGNORE_HTTPS === "true";

async function checkGrowth(browser, width) {
  const mobile = width <= 760;
  const page = await browser.newPage({
    viewport: { width, height: mobile ? 740 : 900 },
    hasTouch: mobile, reducedMotion: "reduce", ignoreHTTPSErrors,
  });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));

  try {
    await page.goto(exhibitURL);
    const exhibit = page.getByRole("region", { name: "Growing Up T. rex" });
    const specimens = exhibit.getByRole("group", { name: "Compare specimens" });
    const younger = specimens.getByRole("button", { name: "Younger T. rex 53.5 cm" });
    const sue = specimens.getByRole("button", { name: "SUE ≈57.4 cm" });
    const age = exhibit.locator("#growth-age");
    const microscope = exhibit.getByRole("group", { name: "Microscope magnification" });
    await microscope.waitFor();
    if (mobile) {
      const layout = await exhibit.evaluate(section => {
        const bounds = selector => section.querySelector(selector).getBoundingClientRect().toJSON();
        return {
          controls: bounds(".growth-zoom"),
          image: bounds('[data-growth-panel="slice"] .growth-plate'),
          note: bounds("#growth-observation"),
          comparison: bounds(".growth-comparison"),
          viewport: innerHeight,
        };
      });
      assert.ok(layout.controls.top >= 0 && layout.controls.bottom <= layout.image.top);
      assert.ok(layout.image.bottom <= layout.note.top && layout.note.bottom <= layout.viewport,
        "The first microscope image and its explanation should fit on screen without scrolling");
      assert.ok(layout.note.bottom <= layout.comparison.top);
      if (process.env.EXHIBIT_SCREENSHOTS) {
        await page.screenshot({ path: process.env.EXHIBIT_SCREENSHOTS + "/growth-entry-" + width + ".png" });
      }
    }
    assert.equal(await younger.getAttribute("aria-pressed"), "true");
    await age.getByRole("heading", { name: "At least 12 growth cycles" }).waitFor();

    const proportions = await specimens.locator(".growth-ruler span").evaluateAll(bars =>
      bars.map(bar => bar.getBoundingClientRect().width / bar.parentElement.clientWidth)
    );
    assert.ok(Math.abs(proportions[0] - 53.5 / 60) < .01, "Younger femur should use the 60 cm scale");
    assert.ok(Math.abs(proportions[1] - 57.4 / 60) < .01, "SUE should use that same scale");

    const choose = button => mobile ? button.tap() : button.press("Enter");
    await choose(sue);
    assert.equal(await sue.getAttribute("aria-pressed"), "true");
    assert.equal(await younger.getAttribute("aria-pressed"), "false");
    await age.getByRole("heading", { name: "About 28 years at death" }).waitFor();
    assert.equal(await age.getByRole("heading").count(), 1);
    if (process.env.EXHIBIT_SCREENSHOTS) {
      await exhibit.locator(".growth-comparison").screenshot({ path: process.env.EXHIBIT_SCREENSHOTS + "/growth-scale-" + width + ".png" });
    }

    for (const [label, panel, note] of [
      ["Slice", "slice", "pale blue area"],
      ["Growth marks", "marks", "Purple arrows"],
      ["Split line", "split", "Three become two"],
    ]) {
      const button = microscope.getByRole("button", { name: label, exact: true });
      assert.ok((await button.boundingBox()).height >= 44);
      await choose(button);
      assert.equal(await microscope.locator('[aria-pressed="true"]').count(), 1);
      assert.equal(await button.getAttribute("aria-pressed"), "true");
      const image = exhibit.locator("figure:visible img");
      assert.equal(await image.count(), 1);
      assert.equal(await image.evaluate(async img => { await img.decode(); return img.naturalWidth; }), 694);
      assert.equal(await image.locator("xpath=ancestor::figure").getAttribute("data-growth-panel"), panel);
      assert.ok((await exhibit.locator("#growth-observation").innerText()).includes(note));
      if (process.env.EXHIBIT_SCREENSHOTS) {
        await exhibit.locator(".growth-microscope").screenshot({ path: process.env.EXHIBIT_SCREENSHOTS + "/growth-" + panel + "-" + width + ".png" });
      }
    }
    assert.match(await exhibit.getByRole("link", { name: "Woodward and colleagues · Figure 3" }).getAttribute("href"), /PMC12811967\/#fig-3$/);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);

    await page.goto(new URL("#fossil-3d", base).href);
    await page.locator("#fossil-3d").getByRole("link", { name: "See growth marks inside a fossil shinbone" }).click();
    await page.waitForURL(exhibitURL);
    if (mobile) {
      await page.goto(new URL("#biology", base).href);
      const { y, height } = await exhibit.locator("figure:visible .growth-plate").boundingBox();
      assert.ok(y >= 0 && y + height <= 740, "The first image should also fit when entering from Life history");
    }
    assert.deepEqual(errors, []);
    console.log("Growth specimen evidence, calibrated comparison and microscope passed at " + width + "px");
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ["--no-sandbox"] });
  try {
    for (const width of [1440, 390, 320]) await checkGrowth(browser, width);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
