const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const base = process.env.EXHIBIT_URL || "http://localhost:3000/";
const ignoreHTTPSErrors = process.env.EXHIBIT_IGNORE_HTTPS === "true";
const launchArgs = ["--no-sandbox", "--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--mute-audio"];

async function expectClip(page, id) {
  await page.waitForFunction(stop => {
    const audio = document.querySelector(".guide-stage audio");
    return audio.currentSrc.endsWith("/" + stop + ".mp3") && !audio.paused && audio.currentTime > .1;
  }, id);
}

async function finishClip(page) {
  await page.locator(".guide-stage audio").evaluate(audio => {
    // Advance quickly without requiring byte-range support from the dev server.
    audio.playbackRate = 8;
  });
}

async function expectCamera(page, x, tolerance) {
  await page.waitForFunction(({ target, tolerance }) => {
    const model = document.querySelector(".guide-view model-viewer");
    return model?.loaded && Math.abs(model.getCameraTarget().x - target) < tolerance;
  }, { target: x, tolerance });
}

async function checkNarration(browser, width) {
  const mobile = width < 760;
  const page = await browser.newPage({
    viewport: { width, height: mobile ? 740 : 900 },
    hasTouch: mobile, reducedMotion: mobile ? "reduce" : "no-preference", ignoreHTTPSErrors,
  });
  let audioRequests = 0;
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => {
    if (request.url().includes("/assets/narration/")) audioRequests++;
  });

  try {
    const pageName = mobile ? "triceratops.html#trike-tour" : "#skeleton-3d";
    const mount = mobile ? "hatcher-mount" : "rex-tour-mount";
    const next = mobile ? "hatcher-horns" : "rex-tour-skull";
    await page.goto(new URL(pageName, base).href);
    const audio = page.locator(".guide-stage audio");
    assert.equal(audioRequests, 0);
    assert.equal(await audio.evaluate(element => element.paused), true);

    await page.getByRole("button", { name: "Play tour", exact: true }).click();
    await expectClip(page, mount);
    assert.equal(audioRequests, 1);
    await page.getByRole("button", { name: "Pause tour", exact: true }).click();
    assert.equal(await audio.evaluate(element => element.paused), true);
    const pausedAt = await audio.evaluate(element => element.currentTime);
    assert.ok(pausedAt > 0);
    await page.getByRole("button", { name: "Resume tour", exact: true }).click();
    await page.waitForFunction(time => document.querySelector(".guide-stage audio").currentTime > time + .12, pausedAt);

    await finishClip(page);
    await expectClip(page, next);
    await audio.evaluate(element => { element.playbackRate = 1; });
    await expectCamera(page, mobile ? -.1234 : 19.8196, mobile ? .11 : .45);
    assert.equal(await page.locator('.guide-chapters [aria-current="location"]').getAttribute("href"), "#" + next);
    const note = page.locator("#" + next + " h3");
    assert.ok((await note.boundingBox()).y < (mobile ? 740 : 900));

    if (mobile) {
      const controls = page.locator(".guide-controls");
      const boxes = await controls.locator("button:visible, select:visible").evaluateAll(elements =>
        elements.map(el => el.getBoundingClientRect().toJSON()));
      assert.equal(boxes.length, 3);
      assert.ok(boxes.every(box => box.height >= 44 && box.right <= width && Math.abs(box.y - boxes[0].y) < 3));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    if (process.env.EXHIBIT_SCREENSHOTS) {
      await page.screenshot({ path: process.env.EXHIBIT_SCREENSHOTS + "/narration-" + width + ".png" });
    }
    await page.getByRole("button", { name: "Rotate freely" }).click();
    assert.equal(await audio.evaluate(element => element.paused), true);
    await page.getByRole("button", { name: "Follow scroll" }).waitFor();

    if (mobile) {
      const picker = page.getByRole("combobox", { name: "Jump to an anatomy stop" });
      await picker.selectOption("#hatcher-frill");
      await page.waitForFunction(() => document.querySelector('.guide-chapters [aria-current="location"]').hash === "#hatcher-frill");
      await expectCamera(page, -.1234, .11);
      await page.getByRole("button", { name: "Play tour", exact: true }).click();
      await expectClip(page, "hatcher-frill");
      await expectCamera(page, .2837, .12);
      await page.keyboard.press("PageDown");
      assert.equal(await audio.evaluate(element => element.paused), true);
    } else {
      await page.getByRole("button", { name: "Follow scroll" }).click();
      await page.locator(".guide-chapters").getByRole("link", { name: "Tail", exact: true }).click();
      await expectCamera(page, -24.2891, .45);
      await page.getByRole("button", { name: "Play tour", exact: true }).click();
      await expectClip(page, "rex-tour-tail");
      await finishClip(page);
      await page.getByRole("button", { name: "Replay tour", exact: true }).click();
      await expectClip(page, mount);
    }
    assert.deepEqual(errors, []);
    console.log("Opt-in narration, pause, resume, and auto camera at " + width + "px passed");
  } finally {
    await page.close();
  }
}

async function checkAudioError(browser) {
  const page = await browser.newPage({ reducedMotion: "reduce", ignoreHTTPSErrors });
  try {
    await page.route("**/assets/narration/*.mp3", route => route.abort());
    await page.goto(new URL("#skeleton-3d", base).href);
    await page.getByRole("button", { name: "Play tour", exact: true }).click();
    await page.getByText("Narration couldn’t play. The tour text is available below.").waitFor();
    await page.locator(".guide-chapters").getByRole("link", { name: "Skull", exact: true }).click();
    await page.locator("#rex-tour-skull .fossil-photo img").evaluate(img => img.decode());
    console.log("The guide and fossil evidence remained usable after an audio load failure");
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: launchArgs });
  try {
    await checkNarration(browser, 1440);
    await checkNarration(browser, 320);
    await checkAudioError(browser);
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
