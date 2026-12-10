const exhibit = document.querySelector(".habitat-exhibit");
const controls = Array.from(exhibit.querySelectorAll(".habitat-switch a"));
const panels = Array.from(exhibit.querySelectorAll(".habitat-panel"));
const wave = exhibit.querySelector(".habitat-wave");
const announcement = exhibit.querySelector(".habitat-announcement");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let active;
let requested;
let cancelAnimation = () => {};

function habitatFromURL() {
  const name = location.hash.slice(1);
  if (name === "sea" || name === "sea-fossil") return "sea";
  if (name === "land" || name === "land-fossil" || !name) return "land";
  return requested || "land";
}

function applyHabitat(habitat) {
  const keepFocus = panels.find(panel => panel.id === active)?.contains(document.activeElement);
  panels.forEach(panel => { panel.hidden = panel.id !== habitat; });
  controls.forEach(link => {
    if (link.hash === "#" + habitat) {
      link.setAttribute("aria-current", "location");
      if (keepFocus) link.focus({ preventScroll: true });
    } else {
      link.removeAttribute("aria-current");
    }
  });
  if (active && active !== habitat) {
    announcement.textContent = habitat === "sea" ? "Maastricht sea" : "Hell Creek floodplain";
  }
  active = habitat;
}

function clearWave() {
  cancelAnimation();
  delete wave.dataset.speciesTurn;
  delete wave.dataset.speciesWave;
}

function afterWave(name, timeout, finish) {
  const timer = setTimeout(complete, timeout);
  function cancel() {
    clearTimeout(timer);
    wave.removeEventListener("animationend", ended);
  }
  function complete() {
    cancel();
    finish();
  }
  function ended(event) {
    if (event.animationName === name && event.pseudoElement === "::after") complete();
  }
  wave.addEventListener("animationend", ended);
  cancelAnimation = cancel;
}

function select(habitat, animate = false) {
  clearWave();
  requested = habitat;
  const environment = habitat === "sea" ? "marine" : "terrestrial";
  if (document.body.dataset.exhibitEnvironment !== environment) {
    document.body.dataset.exhibitEnvironment = environment;
    document.dispatchEvent(new Event("pw:exhibit-environment-change"));
  }

  const image = panels.find(panel => panel.id === habitat).querySelector(".habitat-scene img");
  image.loading = "eager";
  if (active === habitat) return;
  if (!animate || reducedMotion.matches) {
    applyHabitat(habitat);
    return;
  }

  const effect = habitat === "sea" ? "dive" : "surface";
  afterWave("species-wave-cover", 500, () => {
    applyHabitat(habitat);
    afterWave("species-wave-" + effect, 610, clearWave);
    wave.dataset.speciesTurn = "reveal";
  });
  wave.dataset.speciesWave = effect;
  wave.dataset.speciesTurn = "cover";
}

controls.forEach(link => {
  link.addEventListener("click", event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const habitat = link.hash.slice(1);
    if (habitat === requested) return;
    history.pushState(null, "", link.hash);
    if (exhibit.getBoundingClientRect().top < 0) exhibit.scrollIntoView({ block: "start", behavior: "instant" });
    select(habitat, true);
  });
});
addEventListener("hashchange", () => {
  const habitat = habitatFromURL();
  if (habitat !== requested) select(habitat);
});
reducedMotion.addEventListener("change", () => {
  if (reducedMotion.matches) select(requested);
});
select(habitatFromURL());

const viewer = document.querySelector(".habitat-viewer");
const viewerTitle = viewer.querySelector("h2");
const viewerImage = viewer.querySelector("img");
if (typeof viewer.showModal === "function") {
  for (const link of exhibit.querySelectorAll(".habitat-enlarge")) {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const title = link.closest(".habitat-fossil").querySelector("h3");
      viewerTitle.textContent = title.textContent;
      viewerImage.src = link.href;
      viewerImage.alt = link.querySelector("img").alt;
      viewer.showModal();
    });
  }
  viewer.addEventListener("click", event => { if (event.target === viewer) viewer.close(); });
}
