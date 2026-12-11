import { creatures } from "./data/creatures.js?v=0.19.1";

const [rex, triceratops] = creatures;
const search = document.querySelector("#search");
const results = document.querySelector("#results");
const count = document.querySelector("#count");

function updateCollection() {
  const term = search.value.trim().toLowerCase();
  const matches = creatures.filter(creature => (
    [creature.name, creature.alias, creature.period, creature.diet, creature.region].join(" ").toLowerCase().includes(term)
  ));
  count.textContent = matches.length === 1 ? "1 species found" : matches.length + " species found";
  results.replaceChildren(...matches.map(creature => {
    const link = document.createElement("a");
    link.href = creature.url;
    if (!creature.url.startsWith("#")) link.dataset.speciesLink = "forward";
    if (creature.environment) link.dataset.exhibitEnvironment = creature.environment;
    link.className = "result-card collection-entry";

    const thumbnail = document.createElement("img");
    thumbnail.src = creature.thumbnail;
    thumbnail.alt = "";
    thumbnail.loading = "lazy";
    thumbnail.width = 240;
    thumbnail.height = 128;

    const label = document.createElement("span");
    const title = document.createElement("strong");
    const summary = document.createElement("small");
    title.textContent = creature.name;
    summary.textContent = creature.period + " · " + creature.diet;
    label.append(title, summary);
    link.append(thumbnail, label);
    return link;
  }));
  if (!matches.length) results.textContent = "No matching species.";
}

search.addEventListener("input", updateCollection);
updateCollection();

const exhibit = document.querySelector("#exhibit");
exhibit.innerHTML = `
  <span class="eyebrow">Species dossier</span>
  <h2>${rex.name}</h2>
  <p>${rex.overview}</p>
  <div class="stats">
    <div><strong id="adult-length"></strong>Reference adult length</div>
    <div><strong id="hip-height"></strong><a href="https://www.fieldmuseum.org/blog/sue-t-rex">SUE’s hip height</a></div>
    <div><strong>${rex.age}</strong>Time range</div>
    <div><strong>${rex.diet}</strong>Diet</div>
  </div>
  <section class="panel">
    <h2>How big was it?</h2>
    <div class="exhibit-controls scale-actions">
      <button type="button" id="units">Switch to imperial</button>
      <button type="button" id="compare-species" aria-pressed="false">Compare with Triceratops</button>
    </div>
    <div class="scale-board"></div>
    <small>Reference silhouettes use the same scale. Individual sizes varied.</small>
    <p class="visual-credit">SUE silhouette adapted from <a href="https://commons.wikimedia.org/wiki/File:Tyrannosaurus_specimens.svg">KoprX</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a><span id="comparison-credit" hidden> · Triceratops outline adapted from <a href="https://commons.wikimedia.org/wiki/File:Triceratops_Scale_V1.svg">Slate Weasel</a> (public domain)</span></p>
  </section>`;

const units = document.querySelector("#units");
const compare = document.querySelector("#compare-species");
const scale = document.querySelector(".scale-board");
let metric = true;
let comparison = new URLSearchParams(location.search).get("compare") === "triceratops";

function measurement(metres) {
  return metric ? metres + " m" : (metres * 3.28084).toFixed(1) + " ft";
}

function updateScale() {
  const person = metric ? "1.75 m" : "5 ft 9 in";
  const baseline = comparison ? 490 : 245;
  const triWidth = triceratops.length * 50;
  const triHeight = triWidth * 333.092 / 849.01;
  const triRow = comparison ? `
    <text x="35" y="284">Triceratops · ${measurement(triceratops.length)}</text>
    <image href="assets/triceratops-scale.svg" x="35" y="${baseline - triHeight}" width="${triWidth}" height="${triHeight}"/>
    <path stroke="#a49b87" d="M35 490H705"/>
    ` : "";
  const label = "T. rex and a 1.75 metre person" + (comparison ? " compared with Triceratops" : "");
  scale.innerHTML = `<svg viewBox="0 0 740 ${baseline + 55}" role="img" aria-label="${label}">
    <g stroke="#a49b87" stroke-width="1">
      <path d="M35 245H705 M35 ${baseline}v8 M185 ${baseline}v8 M335 ${baseline}v8 M485 ${baseline}v8 M635 ${baseline}v8"/>
    </g>
    <image href="assets/trex-sue-scale.svg" x="35" y="46.29" width="600" height="198.71"/>
    <g fill="#111">
      <circle cx="679" cy="165" r="7.5"/>
      <path d="M672 176H686L692 204L686 206L685 192L684 216L689 245H681L678 221L674 245H666L671 215L671 192L665 206L659 203Z"/>
    </g>
    <g fill="#191d19" font-size="17" font-family="system-ui">
      <text x="35" y="23">T. rex · ${measurement(rex.length)}</text>
      <text x="705" y="149" text-anchor="end">${person}</text>
      ${triRow}
      <text x="35" y="${baseline + 30}">0</text>
      <text x="335" y="${baseline + 30}" text-anchor="middle">${measurement(6)}</text>
      <text x="635" y="${baseline + 30}" text-anchor="end">${measurement(rex.length)}</text>
    </g>
  </svg>`;
  units.textContent = metric ? "Switch to imperial" : "Switch to metric";
  compare.setAttribute("aria-pressed", String(comparison));
  document.querySelector("#comparison-credit").hidden = !comparison;
  document.querySelector("#adult-length").textContent = measurement(rex.length);
  document.querySelector("#hip-height").textContent = metric ? "≈4 m" : "≈13 ft";
}
units.addEventListener("click", () => { metric = !metric; updateScale(); });
compare.addEventListener("click", () => { comparison = !comparison; updateScale(); });
updateScale();

document.querySelector("#references").replaceChildren(...rex.sources.map(([name, url]) => {
  const item = document.createElement("li");
  const link = document.createElement("a");
  link.href = url;
  link.textContent = name;
  item.append(link);
  return item;
}));

const periods = {
  triassic: "Approximately 252–201 million years ago. The earliest dinosaurs appeared.",
  jurassic: "Approximately 201–143 million years ago. Dinosaurs diversified.",
  cretaceous: "Approximately 143–66 million years ago. T. rex lived near its end.",
};
const periodButtons = Array.from(document.querySelectorAll("[data-period]"));
const periodDetail = document.querySelector("#period-detail");
periodDetail.textContent = periods.cretaceous;
periodButtons.forEach(button => button.addEventListener("click", () => {
  periodButtons.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
  periodDetail.textContent = periods[button.dataset.period];
}));
