const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const base = process.env.EXHIBIT_URL || "http://localhost:3000/";
const canonical = "https://jaredkuhn1234-droid.github.io/prehistoric-world/";
const routes = ["", "triceratops.html", "mosasaurus.html", "land-and-sea.html", "credits.html"];

async function checkDiscovery(page) {
  const sitemap = await page.request.get(new URL("sitemap.xml", base).href);
  assert.ok(sitemap.ok());
  const entries = Array.from((await sitemap.text()).matchAll(/<loc>(.*?)<\/loc>/g), entry => entry[1]);
  assert.deepEqual(entries, routes.map(route => canonical + route));

  const titles = new Set();
  const exhibitImages = new Set();
  for (const route of routes) {
    const response = await page.goto(new URL(route, base).href);
    assert.ok(response.ok(), route);
    const title = await page.title();
    const describe = name => page.locator(`meta[name="${name}"]`).getAttribute("content");
    const openGraph = property => page.locator(`meta[property="og:${property}"]`).getAttribute("content");
    const description = await describe("description");
    assert.ok(description.length > 60, route);
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"), canonical + route);
    assert.equal(await openGraph("url"), canonical + route);
    assert.equal(await openGraph("title"), title);
    assert.equal(await openGraph("description"), description);
    assert.equal(await describe("twitter:card"), "summary_large_image");
    assert.equal(await describe("twitter:title"), title);
    assert.equal(await describe("twitter:description"), description);
    assert.equal(await describe("twitter:image:alt"), await openGraph("image:alt"));
    assert.ok(await openGraph("image:alt"));

    const imageURL = await openGraph("image");
    assert.equal(await describe("twitter:image"), imageURL);
    assert.ok(imageURL.startsWith(canonical + "assets/share/"), imageURL);
    const image = await page.evaluate(async url => {
      const response = await fetch(url);
      const bitmap = await createImageBitmap(await response.blob());
      return [response.status, response.headers.get("content-type"), bitmap.width, bitmap.height];
    }, new URL(imageURL.slice(canonical.length), base).href);
    assert.deepEqual(image, [200, "image/jpeg", 1200, 630]);
    titles.add(title);
    if (route !== "credits.html") exhibitImages.add(imageURL);
  }
  assert.equal(titles.size, routes.length);
  assert.equal(exhibitImages.size, routes.length - 1);
  console.log("Static sitemap, canonical tags and social preview images passed");
}

async function checkAtlas(browser, width) {
  const page = await browser.newPage({
    viewport: { width, height: width > 760 ? 900 : 844 },
    hasTouch: width <= 760,
    reducedMotion: "reduce",
  });
  try {
    await page.goto(new URL("mosasaurus.html#marine-map", base).href);
    const atlas = page.locator("#marine-map");
    const controls = atlas.getByRole("group", { name: "Mosasaurus fossil discovery regions" });
    const detail = atlas.locator("#map-detail");
    assert.equal(await detail.getAttribute("aria-live"), "polite");
    assert.equal(await controls.getByRole("button").count(), 4);
    const locations = [
      ["Maastricht", "MNHN AC 9648"],
      ["Ciply", "Ciply Phosphatic Chalk"],
      ["South Dakota", "TLAM NH.HR.2009.032.0001"],
      ["Penza", "CCMGE 10/2469"],
    ];
    for (const [name, fossil] of locations) {
      const button = controls.getByRole("button", { name });
      assert.ok((await button.boundingBox()).height >= 44, name);
      if (width <= 760) await button.tap();
      else await button.press("Enter");
      assert.equal(await button.getAttribute("aria-pressed"), "true");
      assert.ok((await detail.innerText()).includes(fossil));
      assert.match(await detail.getByRole("link").first().getAttribute("href"), /^https:/);
    }

    const marker = atlas.locator(".exhibit-marker").nth(2);
    if (width <= 760) await marker.tap();
    else await marker.click();
    assert.equal(await controls.getByRole("button", { name: "South Dakota" }).getAttribute("aria-pressed"), "true");
    assert.equal(await page.evaluate(() => document.activeElement.textContent), "3 · South Dakota");

    const scale = page.locator("#marine-scale .marine-scale-figure");
    const silhouettes = scale.locator("image");
    assert.equal(await silhouettes.count(), 2);
    assert.equal(await silhouettes.first().getAttribute("width"), await silhouettes.last().getAttribute("width"));
    assert.match(await scale.locator("figcaption").innerText(), /1\.75 m/);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

    if (process.env.EXHIBIT_SCREENSHOTS) {
      for (const [name, section] of [["atlas", atlas], ["scale", page.locator("#marine-scale")]]) {
        await section.screenshot({ path: process.env.EXHIBIT_SCREENSHOTS + `/marine-${name}-${width}.png` });
      }
    }
    console.log(`Atlas markers, evidence and shared scale passed at ${width}px`);
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage({ javaScriptEnabled: false });
    await checkDiscovery(page);
    await page.goto(new URL("mosasaurus.html#marine-map", base).href);
    assert.equal(await page.locator("#marine-map noscript a").count(), 3);
    await page.close();
    for (const width of [1440, 390, 320]) await checkAtlas(browser, width);
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
