const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const base = process.env.EXHIBIT_URL || "http://localhost:3000/";
const ignoreHTTPSErrors = process.env.EXHIBIT_IGNORE_HTTPS === "true";

async function checkExhibit(browser, pageName, width) {
  const mobile = width < 760;
  const page = await browser.newPage({
    viewport: { width, height: mobile ? 740 : 900 },
    hasTouch: mobile, reducedMotion: mobile ? "reduce" : "no-preference",
    ignoreHTTPSErrors,
  });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  try {
    await page.goto(new URL(pageName + "#hell-creek", base).href);
    const exhibit = page.locator("#hell-creek");
    const buttons = exhibit.getByRole("group", { name: "Hell Creek landmarks" }).getByRole("button");
    const scene = exhibit.locator(".field-scene");
    await scene.evaluate(img => img.decode());
    assert.equal(await buttons.count(), 4);
    const selected = exhibit.locator('button[aria-pressed="true"]');
    assert.equal(await selected.textContent(), pageName ? "Woodland" : "River");
    const { stage, hitAreas } = await exhibit.locator(".field-window").evaluate(frame => ({
      stage: frame.getBoundingClientRect().toJSON(),
      hitAreas: Array.from(frame.querySelectorAll("button"), button => button.getBoundingClientRect().toJSON()),
    }));
    for (const box of hitAreas) {
      assert.ok(box.height >= 44 && box.width >= 44);
      assert.ok(box.x >= stage.x && box.x + box.width <= stage.x + stage.width);
      assert.ok(box.y >= stage.y && box.y + box.height <= stage.y + stage.height);
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

    const note = exhibit.locator("#field-reading");
    for (const [label, heading, photoFile] of [
      ["Woodland", "A forest recorded in leaves", "hell-creek-leaf.webp"],
      ["River", "What the river left behind", "hell-creek-turtle.webp"],
      ["Dinosaur fossils", "Dinosaurs in the same formation", "skull.webp"],
      ["Bite trace", "A tooth that stayed behind", "tooth.webp"],
    ]) {
      const button = exhibit.getByRole("button", { name: label, exact: true });
      if (mobile) {
        await button.tap();
      } else {
        await button.focus();
        await button.press("Enter");
      }
      assert.equal(await selected.count(), 1);
      assert.equal(await button.getAttribute("aria-pressed"), "true");
      assert.equal(await note.locator("h3").textContent(), heading);
      const image = note.locator(".field-fossil img");
      assert.ok((await image.getAttribute("src")).endsWith("/" + photoFile));
      await image.evaluate(img => img.decode());
      assert.match(await note.locator(".field-research a").getAttribute("href"), /^https:\/\/doi.org\//);
      if (label === "Dinosaur fossils") {
        assert.match(await note.getByRole("link", { name: "Explore Triceratops anatomy" }).getAttribute("href"), /triceratops.html#trike-tour/);
      }
      if (label === "Bite trace") {
        const link = note.getByRole("link", { name: "Investigate the healed bite" });
        assert.equal(await link.getAttribute("href"), "./#bite-that-healed");
      }
      if (label === "River" && process.env.EXHIBIT_SCREENSHOTS) {
        await exhibit.evaluate(e => e.scrollIntoView({ block: "start", behavior: "instant" }));
        await page.screenshot({ path: process.env.EXHIBIT_SCREENSHOTS + "/field-" + (pageName ? "trike-" : "rex-") + width + ".png" });
      }
    }
    const details = page.locator(".life-research");
    assert.equal(await details.getAttribute("open"), null);
    await details.locator("summary").click();
    assert.notEqual(await details.getAttribute("open"), null);
    await details.getByRole("heading", { name: pageName ? "Evolution in the rock record" : "Evolutionary history" }).waitFor();
    assert.deepEqual(errors, []);
    console.log((pageName || "T. rex") + " field landmarks, image credits and research notes passed at " + width + "px");
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ["--no-sandbox"] });
  try {
    await checkExhibit(browser, "", 1440);
    await checkExhibit(browser, "triceratops.html", 390);
    await checkExhibit(browser, "", 320);
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
