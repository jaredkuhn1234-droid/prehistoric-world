import { anatomy, localities, research } from "./data/trex-exhibit.js?v=0.7.3";
import { fossilExamples } from "./data/trex-fossils.js";

function add(parent, tag, content, className) {
  const element = document.createElement(tag);
  if (content) element.textContent = content;
  if (className) element.className = className;
  parent.append(element);
  return element;
}

function sourceLink(parent, [label, url]) {
  add(add(parent, "p"), "a", label).href = url;
}

const skullDetails = {
  Skull: { file: "skull", width: 377, height: 263, x: 55, y: 22, structure: "Eye socket (orbit)" },
  Jaws: { file: "jaw", width: 338, height: 128, x: 38, y: 76, structure: "Lower jaw (mandible)" },
  Teeth: { file: "teeth", width: 155, height: 95, x: 40, y: 78, structure: "Exposed tooth crown" },
};

const compactAnatomy = matchMedia("(max-width: 700px)");
const skeleton = document.querySelector(".skeleton-top");
const comparison = document.querySelector("#anatomy-comparison");
const plate = comparison.querySelector(".skull-detail");
const fossil = comparison.querySelector(".fossil-photo");

function showFossil(example) {
  const image = fossil.querySelector("img");
  image.width = example.width;
  image.height = example.height;
  image.alt = example.title;
  image.src = "assets/" + example.asset;
  fossil.querySelector("strong").textContent = example.title;
  fossil.querySelector(".fossil-specimen").textContent = example.specimen;
  fossil.querySelector(".fossil-caption").textContent = example.caption;
  fossil.querySelector(".fossil-edit").textContent = example.edit;
  const source = fossil.querySelector(".fossil-source");
  source.textContent = "Photo by " + example.artist;
  source.href = example.source;
  const license = fossil.querySelector(".fossil-license");
  license.textContent = example.license;
  license.href = "https://creativecommons.org/licenses/by-sa/" + example.licenseVersion + "/";
}

function showAnatomyPlate(entry) {
  skeleton.hidden = entry.title !== "Skeleton";
  const closeUp = skullDetails[entry.title];
  comparison.hidden = false;
  plate.hidden = !closeUp;
  comparison.classList.toggle("has-close-up", Boolean(closeUp));
  showFossil(fossilExamples[entry.title]);
  if (!closeUp) return;

  const image = comparison.querySelector(".skull-detail img");
  image.width = closeUp.width;
  image.height = closeUp.height;
  image.alt = "Side-view reconstruction highlighting SUE’s " + closeUp.structure.toLowerCase();
  image.src = "assets/sue-" + closeUp.file + "-detail.webp";
  const pin = comparison.querySelector(".exhibit-marker");
  pin.style.left = closeUp.x + "%";
  pin.style.top = closeUp.y + "%";
  comparison.querySelector("figcaption").textContent = closeUp.structure;
}

function bringIntoView(element) {
  element.focus({ preventScroll: true });
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const motionPaused = document.documentElement.classList.contains("motion-paused");
  element.scrollIntoView({ block: "start", behavior: reduceMotion || motionPaused ? "instant" : "smooth" });
}

function mountExhibit(prefix, entries) {
  const controls = document.getElementById(prefix + "-controls");
  const markers = document.getElementById(prefix + "-markers");
  const detail = document.getElementById(prefix + "-detail");
  const isAnatomy = prefix === "anatomy";
  const buttons = [];
  const dots = [];

  function select(index, userInitiated = false) {
    const entry = entries[index];
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
    dots.forEach((marker, i) => marker.classList.toggle("selected", i === index));
    if (isAnatomy) showAnatomyPlate(entry);
    detail.replaceChildren();
    add(detail, "span", entry.label, "eyebrow");
    const heading = add(detail, "h3", entry.title);
    if (entry.formation) add(detail, "p", entry.formation, "formation");
    add(detail, "p", entry.detail);
    sourceLink(detail, entry.source);
    if (isAnatomy && entry.title === "Hindlimbs") {
      add(add(detail, "p"), "a", "Explore Peter’s tibia in 3D").href = "#fossil-3d";
    }
    if (isAnatomy && userInitiated && compactAnatomy.matches) {
      heading.tabIndex = -1;
      bringIntoView(heading);
    }
  }

  entries.forEach((entry, index) => {
    const button = add(controls, "button", entry.control || entry.title);
    button.type = "button";
    button.setAttribute("aria-controls", detail.id);
    button.addEventListener("click", () => select(index, true));
    buttons.push(button);

    const marker = add(markers, "span", prefix === "map" ? String(index + 1) : "", "exhibit-marker");
    marker.style.left = entry.x + "%";
    marker.style.top = entry.y + "%";
    marker.title = entry.control || entry.title;
    marker.addEventListener("click", () => {
      select(index, true);
      if (!isAnatomy || !compactAnatomy.matches) button.focus({ preventScroll: true });
    });
    dots.push(marker);
  });
  if (isAnatomy) {
    document.querySelector(".anatomy-back").addEventListener("click", () => {
      bringIntoView(controls.querySelector('[aria-pressed="true"]'));
    });
  }
  select(0);
}

mountExhibit("anatomy", anatomy.map(([title, x, y, label, detail, source]) => (
  { title, x, y, label, detail, source }
)));

mountExhibit("map", localities.map(({ place, specimen, formation, point, detail, source }, index) => ({
  title: specimen,
  control: (index + 1) + " · " + place.split(",")[0],
  label: place,
  formation,
  x: (point[0] + 130) * 100 / 45,
  y: (59 - point[1]) * 100 / 30,
  detail,
  source,
})));

const researchNotes = document.getElementById("research-notes");
for (const [title, detail, source] of research) {
  const article = add(researchNotes, "article");
  add(article, "h3", title);
  add(article, "p", detail);
  sourceLink(article, source);
}
