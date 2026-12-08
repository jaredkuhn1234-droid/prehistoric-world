import { skeletonRegions as rexRegions } from "./data/amnh-5027.js?v=0.9.2";
import { hatcherTour } from "./data/hatcher.js?v=0.10.3";

import { fossilExamples, skullDetails } from "./data/trex-fossils.js?v=0.10.0";
import { renderFossil } from "./fossil-evidence.js?v=0.10.2";

const inspector = document.querySelector("#skeleton-inspector");
const rexTour = {
  file: "amnh-5027.glb",
  alt: "Interactive scan of the full mounted T. rex skeleton AMNH 5027.",
  yaw: 180,
  pitch: 81,
  frameRatio: 124,
  overviewEvidence: "Skeleton",
  photos: fossilExamples,
  regions: rexRegions,
  aliases: { "Rib cage": "Torso" },
  skullOptions: ["Skull", "Jaws", "Teeth", "Eyes"],
  skullDetails,
};
const tour = inspector.dataset.specimen === "hatcher" ? hatcherTour : rexTour;
const stage = inspector.querySelector(".skeleton-tour-stage");
const poster = stage.querySelector(".skeleton-tour-poster");
const actions = inspector.querySelector(".skeleton-tour-actions");
const status = stage.querySelector(".skeleton-tour-status");
const openButton = document.querySelector("#load-skeleton-tour");
const closeButton = document.querySelector("#close-skeleton-tour");
const retryButton = document.querySelector("#retry-skeleton-tour");
const orbitButton = document.querySelector("#toggle-skeleton-orbit");
const resetButton = document.querySelector("#reset-skeleton-view");
const regionList = document.querySelector("#skeleton-tour-regions");
const detail = document.querySelector("#skeleton-tour-detail");
const evidence = inspector.querySelector(".skeleton-tour-fossils");
const evidenceSummary = evidence.querySelector("summary");
const evidenceOptions = evidence.querySelector("#tour-fossil-options");
const evidencePlate = evidence.querySelector(".tour-evidence-plate");
const evidencePhoto = evidence.querySelector(".fossil-photo");
const evidenceImageLink = evidence.querySelector(".tour-evidence-image");
const skullOptions = tour.skullOptions || [];
const overview = { title: detail.querySelector("h3").textContent, detail: detail.querySelector("p").textContent };
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const compact = matchMedia("(max-width: 700px)");
const fullFieldOfView = "30deg";
const buttons = [];
const pins = [];

let viewer;
let selected = -1;
let loading = false;
let autoOrbit = false;
let overviewDistance = 70;
let frame = 0;
let orbitStart;
let orbitAngle;

function degrees(radians) {
  return radians * 180 / Math.PI;
}

function motionAllowed() {
  return !reducedMotion.matches && !document.documentElement.classList.contains("motion-paused");
}

function showEvidence(region) {
  const example = tour.photos[region];
  renderFossil(evidencePhoto, example);
  if (evidenceImageLink) evidenceImageLink.href = "assets/" + example.asset;
  const plate = tour.skullDetails?.[region === "Eyes" ? "Skull" : region];
  if (evidencePlate) evidencePlate.hidden = !plate;
  if (plate) {
    const image = evidencePlate.querySelector("img");
    image.width = plate.width;
    image.height = plate.height;
    image.src = "assets/sue-" + plate.file + "-detail.webp";
    image.alt = plate.structure + " in a reconstruction of SUE";
    evidencePlate.querySelector("figcaption span").textContent = plate.structure;
  }
  Array.from(evidenceOptions.children).forEach((button, i) => {
    button.setAttribute("aria-pressed", String(skullOptions[i] === region));
  });
}

skullOptions.forEach(region => {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = region === "Eyes" ? "Eye socket" : region;
  button.addEventListener("click", () => showEvidence(region));
  evidenceOptions.append(button);
});

function updateEvidence() {
  const name = tour.regions[selected]?.title;
  const region = tour.aliases?.[name] || name || tour.overviewEvidence;
  evidenceOptions.hidden = !skullOptions.length || region !== "Skull";
  const kind = tour.photos[region].kind;
  if (kind) evidenceSummary.textContent = kind === "photo" ? "See fossil photograph" : "See 3D mount image";
  if (evidence.open) showEvidence(region);
}

evidence.addEventListener("toggle", updateEvidence);

function updateDetails(index) {
  selected = index;
  updateEvidence();
  const region = tour.regions[index] || overview;
  detail.querySelector("h3").textContent = region.title;
  detail.querySelector("p").textContent = region.detail;
  detail.parentElement.scrollTop = 0;
  if (inspector.open && motionAllowed()) {
    detail.getAnimations().forEach(animation => animation.cancel());
    detail.animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 220, easing: "ease-out" });
  }
  for (const group of [buttons, pins]) {
    group.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
  }
}

function updateFraming() {
  if (!stage.clientWidth || !stage.clientHeight) return;
  const fittedDistance = Math.min(260, Math.max(68, tour.frameRatio * stage.clientHeight / stage.clientWidth));
  if (Math.abs(fittedDistance - overviewDistance) < 2) return;
  overviewDistance = fittedDistance;
  if (viewer?.loaded && selected < 0 && !autoOrbit) {
    const { theta, phi } = viewer.getCameraOrbit();
    viewer.cameraOrbit = degrees(theta) + "deg " + degrees(phi) + "deg " + overviewDistance + "%";
    if (!motionAllowed()) viewer.jumpCameraToGoal();
  }
}

function wholeView() {
  return tour.yaw + "deg " + tour.pitch + "deg " + overviewDistance + "%";
}

function showWholeView() {
  viewer.cameraTarget = "auto auto auto";
  viewer.cameraOrbit = wholeView();
  viewer.fieldOfView = fullFieldOfView;
  if (!motionAllowed()) viewer.jumpCameraToGoal();
}

function focusRegion(index) {
  setAutoOrbit(false);
  updateDetails(index);
  if (!viewer?.loaded) return;

  const region = tour.regions[index];
  viewer.cameraTarget = region.position;
  const [yaw, pitch, distance] = region.orbit;
  const fittedDistance = compact.matches ? distance * 1.35 : distance;
  viewer.cameraOrbit = yaw + "deg " + pitch + "deg " + fittedDistance + "%";
  viewer.fieldOfView = "32deg";
  if (!motionAllowed()) viewer.jumpCameraToGoal();
}

function animateOrbit(now) {
  orbitStart ??= now;
  const seconds = (now - orbitStart) / 1000;
  const yaw = orbitAngle + seconds * 8;
  const pitch = tour.pitch + 4 * Math.sin(seconds * 0.3);
  viewer.cameraOrbit = yaw + "deg " + pitch + "deg " + overviewDistance + "%";
  frame = requestAnimationFrame(animateOrbit);
}

function updateOrbit() {
  cancelAnimationFrame(frame);
  const running = autoOrbit && inspector.open && !document.hidden && motionAllowed();
  if (!running || !viewer?.loaded) return;
  orbitStart = undefined;
  orbitAngle = degrees(viewer.getCameraOrbit().theta);
  frame = requestAnimationFrame(animateOrbit);
}

function setAutoOrbit(enabled) {
  autoOrbit = enabled && motionAllowed();
  orbitButton.setAttribute("aria-pressed", String(autoOrbit));
  orbitButton.textContent = autoOrbit ? "Pause orbit" : "Resume orbit";
  updateOrbit();
}

tour.regions.forEach((region, index) => {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = region.title;
  button.setAttribute("aria-controls", detail.id);
  button.setAttribute("aria-pressed", "false");
  button.addEventListener("click", () => focusRegion(index));
  buttons.push(button);
  regionList.append(button);
});

function createViewer() {
  const model = document.createElement("model-viewer");
  for (const [name, value] of Object.entries({
    alt: tour.alt + " Drag to rotate, scroll or pinch to zoom.",
    "camera-controls": "",
    "camera-orbit": wholeView(),
    "field-of-view": fullFieldOfView,
    "min-camera-orbit": "auto 15deg 13%",
    "max-camera-orbit": "auto 165deg 290%",
    "interpolation-decay": "170",
    "interaction-prompt": "none",
    "touch-action": "none",
    loading: "eager",
  })) model.setAttribute(name, value);

  model.classList.add("tour-loading");
  tour.regions.forEach((region, index) => {
    const pin = document.createElement("button");
    pin.type = "button";
    pin.className = "skeleton-tour-pin";
    pin.slot = "hotspot-" + index;
    pin.dataset.position = region.position;
    pin.dataset.normal = region.normal;
    pin.dataset.visibilityAttribute = "visible";
    if (region.mobilePin) pin.dataset.mobilePin = region.mobilePin;
    const number = document.createElement("span");
    number.textContent = String(index + 1);
    pin.append(number);
    pin.setAttribute("aria-label", region.title);
    pin.setAttribute("aria-controls", detail.id);
    pin.setAttribute("aria-pressed", String(index === selected));
    pin.addEventListener("click", () => focusRegion(index));
    pins.push(pin);
    model.append(pin);
  });

  model.addEventListener("camera-change", event => {
    if (autoOrbit && event.detail.source === "user-interaction") setAutoOrbit(false);
  });
  return model;
}

async function loadTour() {
  if (loading || viewer?.loaded) return;
  loading = true;
  retryButton.hidden = true;
  status.textContent = "Loading the 3D scan…";
  let timeout;
  try {
    await import("./assets/vendor/model-viewer-4.0.0.min.js");
    viewer = createViewer();
    const ready = new Promise((resolve, reject) => {
      viewer.addEventListener("load", resolve, { once: true });
      viewer.addEventListener("error", reject, { once: true });
      timeout = setTimeout(reject, 30000);
    });
    stage.prepend(viewer);
    viewer.src = "assets/models/" + tour.file;
    await ready;
    viewer.classList.remove("tour-loading");
    poster.hidden = true;
    actions.hidden = false;
    orbitButton.hidden = reducedMotion.matches;
    status.textContent = "";
    if (selected >= 0) focusRegion(selected);
    else setAutoOrbit(true);
  } catch {
    viewer?.remove();
    viewer = undefined;
    pins.length = 0;
    retryButton.hidden = false;
    status.textContent = "The 3D scan couldn’t load. You can still select a region to read about it.";
  } finally {
    loading = false;
    clearTimeout(timeout);
  }
}

orbitButton.addEventListener("click", () => {
  if (autoOrbit) {
    setAutoOrbit(false);
    return;
  }
  updateDetails(-1);
  showWholeView();
  setAutoOrbit(true);
});
resetButton.addEventListener("click", () => {
  setAutoOrbit(false);
  updateDetails(-1);
  showWholeView();
});
reducedMotion.addEventListener("change", () => {
  orbitButton.hidden = reducedMotion.matches;
  if (reducedMotion.matches) setAutoOrbit(false);
});
new ResizeObserver(updateFraming).observe(stage);
compact.addEventListener("change", () => {
  if (viewer?.loaded && selected >= 0) focusRegion(selected);
});
document.addEventListener("visibilitychange", updateOrbit);

function openInspector() {
  inspector.showModal();
  document.documentElement.classList.add("skeleton-inspecting");
  updateFraming();
  if (viewer?.loaded) updateOrbit();
  else loadTour();
}

openButton.addEventListener("click", openInspector);
document.querySelector("#open-skeleton-tour").addEventListener("click", event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  openInspector();
});
retryButton.addEventListener("click", loadTour);
closeButton.addEventListener("click", () => inspector.close());
inspector.addEventListener("close", () => {
  document.documentElement.classList.remove("skeleton-inspecting");
  updateOrbit();
});
