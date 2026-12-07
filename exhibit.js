import { anatomy, localities, research } from "./data/trex-exhibit.js?v=0.7.2";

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
