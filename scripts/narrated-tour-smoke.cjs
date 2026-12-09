const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const base = process.env.EXHIBIT_URL || "http://localhost:3000/";
const ignoreHTTPSErrors = process.env.EXHIBIT_IGNORE_HTTPS === "true";
const launchArgs = ["--no-sandbox", "--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--mute-audio"];

async function expectStop(page, id) {
  await page.waitForFunction(hash =>
    document.querySelector(".guide-chapters [aria-current]").hash === hash, "#" + id);
}

async function expectCamera(page, x, tolerance = .45) {
  await page.waitForFunction(({ target, tolerance }) => {
    const model = document.querySelector(".guide-view model-viewer");
    return model?.loaded && Math.abs(model.getCameraTarget().x - target) < tolerance;
  }, { target: x, tolerance });
}

async function snapshot(page, width) {
  if (process.env.EXHIBIT_SCREENSHOTS) {
    await page.screenshot({ path: process.env.EXHIBIT_SCREENSHOTS + "/autoplay-" + width + ".png" });
  }
}

async function checkDesktop(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, ignoreHTTPSErrors });
  const files = new Set();
  const errors = [];
  page.on("request", request => {
    if (request.url().includes("/assets/narration/")) files.add(new URL(request.url()).pathname);
  });
  page.on("pageerror", error => errors.push(error.message));

  try {
    await page.addInitScript(() => {
      const scrollToNote = Element.prototype.scrollIntoView;
      Element.prototype.scrollIntoView = function (options) {
        if (this.id !== "rex-tour-mount") return scrollToNote.call(this, options);
        // Let a scroll update arrive while the guided section is still below the fold.
        window.dispatchEvent(new Event("scroll"));
        setTimeout(() => scrollToNote.call(this, options), 300);
      };
    });
    await page.goto(base);
    const audio = page.locator(".guide-stage audio");
    assert.equal(files.size, 0);
    await page.getByRole("link", { name: "Start the narrated tour" }).click();
    await page.waitForFunction(() => {
      const audio = document.querySelector(".guide-stage audio");
      return audio.currentTime > .1 && !audio.paused && !audio.muted;
    });
    assert.equal(files.size, 1);
    assert.match([...files][0], /rex-tour\.mp3$/);
    await expectStop(page, "rex-tour-mount");

    await page.getByRole("button", { name: "Mute", exact: true }).click();
    assert.equal(await audio.evaluate(element => element.muted && !element.paused), true);
    await audio.evaluate(element => { element.playbackRate = 8; });
    await expectStop(page, "rex-tour-skull");
    await audio.evaluate(element => { element.playbackRate = 1; });
    await expectCamera(page, 19.8196);
    await page.getByRole("button", { name: "Unmute", exact: true }).click();
    assert.equal(await audio.evaluate(element => !element.muted && !element.paused), true);
    await snapshot(page, 1440);

    await page.locator(".guide-chapters").getByRole("link", { name: "Tail", exact: true }).click();
    await expectStop(page, "rex-tour-tail");
    await expectCamera(page, -24.2891);
    await page.waitForFunction(() => {
      const audio = document.querySelector(".guide-stage audio");
      return !audio.paused && !audio.muted && audio.currentTime >= 85 && audio.currentTime < 90;
    });
    assert.equal(files.size, 1);
    await page.getByRole("button", { name: "Stop tour", exact: true }).click();
    assert.equal(await audio.evaluate(element => element.paused), true);
    await page.getByRole("button", { name: "Play tour", exact: true }).waitFor();
    assert.deepEqual(errors, []);
    console.log("Desktop automatic movement, continuous audio, mute, stop and chapter seeking passed");
  } finally {
    await page.close();
  }
}

async function checkMobile(browser) {
  const page = await browser.newPage({
    viewport: { width: 320, height: 740 }, hasTouch: true, reducedMotion: "reduce", ignoreHTTPSErrors,
  });
  try {
    await page.addInitScript(() => {
      const play = HTMLMediaElement.prototype.play;
      let firstAttempt = true;
      HTMLMediaElement.prototype.play = function () {
        if (firstAttempt) {
          firstAttempt = false;
          return Promise.reject(new DOMException("Audible playback requires a gesture", "NotAllowedError"));
        }
        return play.call(this);
      };
    });
    await page.goto(new URL("triceratops.html#trike-tour", base).href);
    await page.getByRole("button", { name: "Stop tour", exact: true }).waitFor();
    const unmute = page.getByRole("button", { name: "Unmute", exact: true });
    await unmute.waitFor();
    await expectStop(page, "hatcher-mount");
    const audio = page.locator(".guide-stage audio");
    assert.equal(await audio.evaluate(element => element.paused), true);
    await expectStop(page, "hatcher-horns");
    await expectCamera(page, -.1234, .11);

    const toolbar = page.locator(".guide-controls");
    const boxes = await toolbar.locator("button:visible, select:visible").evaluateAll(elements =>
      elements.map(el => el.getBoundingClientRect().toJSON()));
    assert.equal(boxes.length, 4);
    assert.ok(boxes.every(box => box.height >= 44 && box.right <= 320 && Math.abs(box.y - boxes[0].y) < 3));
    assert.ok(await toolbar.getByRole("combobox").evaluate(select => select.clientWidth >= 80));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await snapshot(page, 320);

    await unmute.tap();
    await page.waitForFunction(() => {
      const audio = document.querySelector(".guide-stage audio");
      return audio.currentSrc.endsWith("/hatcher-tour.mp3") && !audio.paused && !audio.muted && audio.currentTime >= 12.8;
    });
    await expectStop(page, "hatcher-horns");
    await page.getByRole("button", { name: "Rotate freely" }).tap();
    assert.equal(await audio.evaluate(element => element.paused), true);
    await page.getByRole("button", { name: "Follow scroll" }).waitFor();
    console.log("Phone automatic silent fallback, Unmute, compact controls and manual takeover passed");
  } finally {
    await page.close();
  }
}

async function checkAudioError(browser) {
  const page = await browser.newPage({ reducedMotion: "reduce", ignoreHTTPSErrors });
  try {
    await page.route("**/assets/narration/*.mp3", route => route.abort());
    await page.goto(base);
    await page.getByRole("link", { name: "Start the narrated tour" }).click();
    await page.getByText("Audio is unavailable. The tour is continuing silently.").waitFor();
    await page.getByRole("button", { name: "Stop tour", exact: true }).waitFor();
    await page.locator(".guide-chapters").getByRole("link", { name: "Skull", exact: true }).click();
    await expectStop(page, "rex-tour-skull");
    await page.locator("#rex-tour-skull .fossil-photo img").evaluate(img => img.decode());
    await page.getByRole("button", { name: "Stop tour", exact: true }).click();
    await page.getByText("Audio is unavailable. The tour is continuing silently.").waitFor({ state: "hidden" });
    console.log("The silent tour and fossil evidence work after an audio failure. Stopping clears the notice.");
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: launchArgs });
  try {
    await checkDesktop(browser);
    await checkMobile(browser);
    await checkAudioError(browser);
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
