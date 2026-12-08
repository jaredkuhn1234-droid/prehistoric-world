import { anatomy, localities, research } from "./data/trex-exhibit.js?v=0.10.0";
import { fossilExamples, skullDetails } from "./data/trex-fossils.js?v=0.10.0";
import { renderFossil } from "./fossil-evidence.js";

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

const compactAnatomy = matchMedia("(max-width: 700px)");
const skeleton = document.querySelector(".skeleton-top");
const comparison = document.querySelector("#anatomy-comparison");
const plate = comparison.querySelector(".skull-detail");
const fossil = comparison.querySelector(".fossil-photo");

function showAnatomyPlate(entry) {
  skeleton.hidden = entry.title !== "Skeleton";
  const closeUp = skullDetails[entry.title];
  comparison.hidden = false;
  plate.hidden = !closeUp;
  comparison.classList.toggle("has-close-up", Boolean(closeUp));
  renderFossil(fossil, fossilExamples[entry.title]);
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
    marker.title = entry.title;
    if (!isAnatomy && entry.anchor) {
      const leader = document.createElementNS("http://www.w3.org/2000/svg", "line");
      leader.setAttribute("x1", entry.anchor[0]);
      leader.setAttribute("y1", entry.anchor[1]);
      leader.setAttribute("x2", entry.x);
      leader.setAttribute("y2", entry.y);
      document.querySelector("#map-leaders").append(leader);
    }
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

mountExhibit("map", localities.map(site => {
  const anchor = [(site.point[0] + 130) * 100 / 45, (59 - site.point[1]) * 100 / 30];
  const [dx, dy] = site.offset || [0, 0];
  return {
    title: site.specimen,
    control: site.short,
    label: site.place,
    formation: site.formation,
    detail: site.detail,
    source: site.source,
    x: anchor[0] + dx,
    y: anchor[1] + dy,
    anchor: site.offset ? anchor : null,
  };
}));

const atlasButtons = Array.from(document.querySelectorAll("[data-map-view]"));
const ageButtons = Array.from(document.querySelectorAll("[data-ancient-age]"));
const ancientMap = document.querySelector("#ancient-map");
const ages = {
  80: {
    title: "A continent divided",
    text: "The Western Interior Seaway had flooded much of the continent’s interior during the Late Cretaceous. This earlier snapshot shows its imprint before the time of the T. rex fossils mapped here.",
  },
  70: {
    title: "The seaway retreats",
    text: "By this later snapshot much of the interior was exposed again as the seaway receded. T. rex and Triceratops lived later in the Maastrichtian, when rivers crossed the western lowlands.",
  },
};

function selectAncientAge(age) {
  ancientMap.src = "assets/paleocoast-" + age + ".webp";
  ancientMap.alt = "Reconstructed coastline near North America " + age + " million years ago";
  document.querySelector("#ancient-title").textContent = ages[age].title;
  document.querySelector("#ancient-description").textContent = ages[age].text;
  ageButtons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.ancientAge === age)));
}

atlasButtons.forEach(button => button.addEventListener("click", () => {
  const active = button.dataset.mapView;
  atlasButtons.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
  document.querySelector("#atlas-present").hidden = active === "ancient";
  document.querySelector("#atlas-ancient").hidden = active !== "ancient";
  document.querySelector("#map-outcrops").hidden = active !== "formations";
  document.querySelector("#map-outcrop-legend").hidden = active !== "formations";
  if (active === "ancient" && !ancientMap.hasAttribute("src")) selectAncientAge("70");
}));
ageButtons.forEach(button => button.addEventListener("click", () => selectAncientAge(button.dataset.ancientAge)));

const researchNotes = document.getElementById("research-notes");
for (const [title, detail, source] of research) {
  const article = add(researchNotes, "article");
  add(article, "h3", title);
  add(article, "p", detail);
  sourceLink(article, source);
}
