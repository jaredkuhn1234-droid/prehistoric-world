export function renderFossil(fossil, example) {
  const image = fossil.querySelector("img");
  image.width = example.width;
  image.height = example.height;
  image.alt = example.title;
  image.src = "assets/" + example.asset;
  image.hidden = false;
  fossil.querySelector("strong").textContent = example.title;
  fossil.querySelector(".fossil-specimen").textContent = example.specimen;
  fossil.querySelector(".fossil-caption").textContent = example.caption;
  fossil.querySelector(".fossil-edit").textContent = example.edit;
  const source = fossil.querySelector(".fossil-source");
  source.textContent = (example.creditLabel || "Photo by ") + example.artist;
  source.href = example.source;
  const license = fossil.querySelector(".fossil-license");
  license.textContent = example.license;
  license.href = example.licenseUrl || ("https://creativecommons.org/licenses/by-sa/" + example.licenseVersion + "/");
}
