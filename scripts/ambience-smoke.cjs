const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const base = process.env.EXHIBIT_URL || "http://localhost:3000/";
const ignoreHTTPSErrors = process.env.EXHIBIT_IGNORE_HTTPS === "true";
const marine = new URL("mosasaurus.html", base).href;
const triceratops = new URL("triceratops.html", base).href;

async function waitForSound(page, scene) {
  await page.waitForFunction(scene => {
    const audio = document.querySelector("#exhibit-ambience");
    return audio?.currentSrc.endsWith("/" + scene + ".mp3") && audio.loop && !audio.paused && audio.currentTime > .08;
  }, scene);
  const buttons = page.locator(".ambience-toggle");
  await page.waitForFunction(() => Array.from(document.querySelectorAll(".ambience-toggle")).every(
    button => button.getAttribute("aria-pressed") === "true"
  ));
  assert.equal(await buttons.count(), 2);
}

async function checkAmbience(browser, width) {
  const mobile = width <= 760;
  const page = await browser.newPage({
    viewport: { width, height: mobile ? 740 : 900 }, hasTouch: mobile,
    reducedMotion: "reduce", ignoreHTTPSErrors,
  });
  const requested = [];
  page.on("request", request => {
    if (request.url().includes("/assets/ambience/")) requested.push(request.url());
  });

  await page.addInitScript(() => {
    const createGain = AudioContext.prototype.createGain;
    AudioContext.prototype.createGain = function () {
      const gain = createGain.call(this);
      window.ambienceGain = gain.gain;
      return gain;
    };
  });

  try {
    await page.goto(base);
    const hero = page.locator(".hero");
    const switchOn = hero.getByRole("button", { name: "Jungle sound" });
    await switchOn.waitFor();
    assert.equal(await switchOn.getAttribute("aria-pressed"), "false");
    assert.deepEqual(requested, [], "Do not load an ambience file before opt-in");
    if (mobile) {
      const { y, height } = await switchOn.boundingBox();
      assert.ok(y >= 0 && y + height <= 740, "Keep the sound switch in the first mobile view");
    }
    if (process.env.EXHIBIT_SCREENSHOTS) {
      await page.screenshot({ path: process.env.EXHIBIT_SCREENSHOTS + "/ambience-hero-" + width + ".png" });
    }
    if (mobile) await switchOn.tap();
    else await switchOn.press("Enter");
    await waitForSound(page, "jungle");
    await page.waitForFunction(() => window.ambienceGain?.value > .28);

    if (!mobile) {
      await page.getByRole("link", { name: "Start the narrated tour" }).click();
      await page.waitForFunction(() => {
        const audio = document.querySelector(".guide-stage audio");
        return audio && !audio.paused && !audio.muted && audio.currentTime > .1;
      });
      await page.waitForFunction(() => window.ambienceGain?.value < .04);
      assert.equal(await page.locator("#exhibit-ambience").evaluate(player => player.paused), false);
      await page.getByRole("button", { name: "Stop tour", exact: true }).click();
      await page.waitForFunction(() => window.ambienceGain?.value > .28);
    }

    const museum = page.getByRole("navigation", { name: "Museum", exact: true });
    await museum.getByRole("link", { name: "Marine exhibits", exact: true }).click();
    await page.waitForURL(marine);
    await waitForSound(page, "ocean");
    const navSound = page.getByRole("navigation", { name: "Marine chapters" }).getByRole("button", { name: "Ocean sound" });
    assert.ok((await navSound.boundingBox()).height >= 44);
    if (process.env.EXHIBIT_SCREENSHOTS) {
      await page.getByRole("link", { name: "Investigate how it hunted" }).click();
      await page.screenshot({ path: process.env.EXHIBIT_SCREENSHOTS + "/ambience-chapters-" + width + ".png" });
    }
    await navSound.click();
    await page.waitForFunction(() => document.querySelector("#exhibit-ambience")?.paused);
    await page.waitForFunction(() => window.ambienceGain?.value < .04);
    assert.equal(await hero.getByRole("button", { name: "Ocean sound" }).getAttribute("aria-pressed"), "false");

    const previousRequestCount = requested.length;
    await museum.getByRole("link", { name: "Triceratops", exact: true }).click();
    await page.waitForURL(triceratops);
    await hero.getByRole("button", { name: "Jungle sound" }).waitFor();
    assert.equal(requested.length, previousRequestCount, "The off preference carries across pages");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    console.log("Opt-in, exhibit-specific recordings, navigation and off preference passed at " + width + "px");
  } finally {
    await page.close();
  }
}

async function checkBlockedResume(browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 740 }, hasTouch: true, ignoreHTTPSErrors });
  try {
    await page.addInitScript(() => {
      sessionStorage.setItem("pw-exhibit-ambience", "on");
      const play = HTMLMediaElement.prototype.play;
      let blocked = false;
      HTMLMediaElement.prototype.play = function () {
        if (this.id === "exhibit-ambience" && !blocked) {
          blocked = true;
          return Promise.reject(new DOMException("Gesture required", "NotAllowedError"));
        }
        return play.call(this);
      };
    });
    await page.goto(marine);
    const button = page.locator(".hero").getByRole("button", { name: "Ocean sound" });
    await button.getByText("resume").waitFor();
    assert.equal(await button.getAttribute("aria-pressed"), "false");
    await button.tap();
    await waitForSound(page, "ocean");
    console.log("Blocked autoplay shows a resumable sound control");
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--autoplay-policy=no-user-gesture-required"],
  });
  try {
    for (const width of [1440, 390, 320]) await checkAmbience(browser, width);
    await checkBlockedResume(browser);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
