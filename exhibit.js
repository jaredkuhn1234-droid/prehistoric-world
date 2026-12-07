import { anatomy, localities, research } from "./data/trex-exhibit.js?v=0.7.3";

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
  Skull: { x: 55, y: 22, structure: "Eye socket (orbit)" },
  Jaws: { x: 38, y: 88, structure: "Lower jaw (mandible)" },
  Teeth: { x: 26, y: 86, structure: "Exposed tooth crown" },
};

function renderSkullDetail(parent, { x, y, structure }) {
  const figure = add(parent, "figure", "", "skull-detail");
  const plate = add(figure, "div", "", "exhibit-visual");
  const image = add(plate, "img");
  image.src = "assets/sue-skull-detail.webp";
  image.alt = "SUE’s reconstructed skull in side view";
  image.width = 377;
  image.height = 263;
  const pin = add(plate, "span", "", "exhibit-marker selected");
  pin.style.left = x + "%";
  pin.style.top = y + "%";
  pin.setAttribute("aria-hidden", "true");
  add(figure, "figcaption", structure);

  const fossil = add(parent, "details", "", "fossil-photo");
  add(fossil, "summary", "See SUE’s fossil skull");
  const photo = add(fossil, "img");
  photo.src = "assets/sue-skull-fossil.webp";
  photo.alt = "Front view of SUE’s original fossil skull and teeth in its Field Museum display case";
  photo.loading = "lazy";
  photo.width = 427;
  photo.height = 640;
  const credit = add(fossil, "p", "", "visual-credit");
  add(credit, "a", "Photo by Rklawton").href = "https://commons.wikimedia.org/wiki/File:Sues_original_head.jpg";
  credit.append(" · Resized · ");
  add(credit, "a", "CC BY-SA 3.0").href = "https://creativecommons.org/licenses/by-sa/3.0/";
}

function mountExhibit(prefix, entries) {
  const controls = document.getElementById(prefix + "-controls");
  const markers = document.getElementById(prefix + "-markers");
  const detail = document.getElementById(prefix + "-detail");
  const skeleton = document.querySelector(".skeleton-top");
  const buttons = [];
  const dots = [];

  function select(index) {
    const entry = entries[index];
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
    dots.forEach((marker, i) => marker.classList.toggle("selected", i === index));
    if (prefix === "anatomy") skeleton.hidden = entry.title !== "Skeleton";
    detail.replaceChildren();
    add(detail, "span", entry.label, "eyebrow");
    add(detail, "h3", entry.title);
    if (entry.formation) add(detail, "p", entry.formation, "formation");
    add(detail, "p", entry.detail);
    sourceLink(detail, entry.source);
    if (entry.closeUp) renderSkullDetail(detail, entry.closeUp);
  }

  entries.forEach((entry, index) => {
    const button = add(controls, "button", entry.control || entry.title);
    button.type = "button";
    button.setAttribute("aria-controls", detail.id);
    button.addEventListener("click", () => select(index));
    buttons.push(button);

    const marker = add(markers, "span", prefix === "map" ? String(index + 1) : "", "exhibit-marker");
    marker.style.left = entry.x + "%";
    marker.style.top = entry.y + "%";
    marker.title = entry.control || entry.title;
    marker.addEventListener("click", () => {
      select(index);
      button.focus({ preventScroll: true });
    });
    dots.push(marker);
  });
  select(0);
}

mountExhibit("anatomy", anatomy.map(([title, x, y, label, detail, source]) => (
  { title, x, y, label, detail, source, closeUp: skullDetails[title] }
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
