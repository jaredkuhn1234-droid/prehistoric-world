import { skeletonRegions } from "./data/amnh-5027.js?v=0.9.1";

const stage = document.querySelector(".skeleton-tour-stage");
const poster = stage.querySelector(".skeleton-tour-poster");
const actions = stage.querySelector(".skeleton-tour-actions");
const status = stage.querySelector(".skeleton-tour-status");
const loadButton = document.querySelector("#load-skeleton-tour");
const orbitButton = document.querySelector("#toggle-skeleton-orbit");
const resetButton = document.querySelector("#reset-skeleton-view");
const regionList = document.querySelector("#skeleton-tour-regions");
const detail = document.querySelector("#skeleton-tour-detail");
const chapterBar = document.querySelector(".chapter-nav");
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
let visible = false;
let frame = 0;
let orbitStart;
let orbitAngle;

function degrees(radians) {
  return radians * 180 / Math.PI;
}

function updateDetails(index) {
  selected = index;
  const region = skeletonRegions[index] || overview;
  detail.querySelector("h3").textContent = region.title;
  detail.querySelector("p").textContent = region.detail;
  for (const group of [buttons, pins]) {
    group.forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
  }
}

function wholeDistance() {
  return compact.matches ? 124 : 70;
}

function wholeView() {
  return "180deg 81deg " + wholeDistance() + "%";
}

function showWholeView() {
  viewer.cameraTarget = "auto auto auto";
  viewer.cameraOrbit = wholeView();
  viewer.fieldOfView = fullFieldOfView;
  if (reducedMotion.matches) viewer.jumpCameraToGoal();
}

function focusRegion(index) {
  setAutoOrbit(false);
  updateDetails(index);
  if (!viewer?.loaded) return;

  const region = skeletonRegions[index];
  viewer.cameraTarget = region.position;
  const [yaw, pitch, distance] = region.orbit;
  const fittedDistance = compact.matches ? distance * 1.35 : distance;
  viewer.cameraOrbit = yaw + "deg " + pitch + "deg " + fittedDistance + "%";
  viewer.fieldOfView = "32deg";
  if (reducedMotion.matches) viewer.jumpCameraToGoal();
}

function selectRegion(index) {
  focusRegion(index);
  if (!compact.matches) return;

  // Scroll only far enough to read the note so the close-up stays in view.
  const note = detail.getBoundingClientRect();
  const top = Math.max(0, chapterBar.getBoundingClientRect().bottom) + 12;
  const bottom = innerHeight - 12;
  const distance = note.top < top ? note.top - top : Math.max(0, note.bottom - bottom);
  if (distance !== 0) {
    const motionPaused = document.documentElement.classList.contains("motion-paused");
    scrollBy({ top: distance, behavior: reducedMotion.matches || motionPaused ? "instant" : "smooth" });
  }
}

function animateOrbit(now) {
  orbitStart ??= now;
  const seconds = (now - orbitStart) / 1000;
  const yaw = orbitAngle + seconds * 8;
  const pitch = 81 + 4 * Math.sin(seconds * 0.3);
  viewer.cameraOrbit = yaw + "deg " + pitch + "deg " + wholeDistance() + "%";
  frame = requestAnimationFrame(animateOrbit);
}

function updateOrbit() {
  cancelAnimationFrame(frame);
  const running = autoOrbit && visible && !document.hidden && !reducedMotion.matches;
  if (!running || !viewer?.loaded) return;
  orbitStart = undefined;
  orbitAngle = degrees(viewer.getCameraOrbit().theta);
  frame = requestAnimationFrame(animateOrbit);
}

function setAutoOrbit(enabled) {
  autoOrbit = enabled && !reducedMotion.matches;
  orbitButton.setAttribute("aria-pressed", String(autoOrbit));
  orbitButton.textContent = autoOrbit ? "Pause orbit" : "Resume orbit";
  updateOrbit();
}

skeletonRegions.forEach((region, index) => {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = region.title;
  button.setAttribute("aria-controls", detail.id);
  button.setAttribute("aria-pressed", "false");
  button.addEventListener("click", () => selectRegion(index));
  buttons.push(button);
  regionList.append(button);
});

function createViewer() {
  const model = document.createElement("model-viewer");
  for (const [name, value] of Object.entries({
    alt: "Interactive scan of the full mounted T. rex skeleton AMNH 5027. Drag to rotate, scroll or pinch to zoom.",
    "camera-controls": "",
    "camera-orbit": wholeView(),
    "field-of-view": fullFieldOfView,
    "min-camera-orbit": "auto 15deg 13%",
    "interpolation-decay": "170",
    "interaction-prompt": "none",
    "touch-action": "pan-y",
    loading: "eager",
  })) model.setAttribute(name, value);

  model.classList.add("tour-loading");
  skeletonRegions.forEach((region, index) => {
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
    pin.addEventListener("click", () => selectRegion(index));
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
  loadButton.disabled = true;
  loadButton.textContent = "Loading skeleton…";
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
    viewer.src = "assets/models/amnh-5027.glb";
    await ready;
    viewer.classList.remove("tour-loading");
    const hasFocus = document.activeElement === loadButton;
    poster.hidden = true;
    actions.hidden = false;
    orbitButton.hidden = reducedMotion.matches;
    status.textContent = "";
    if (selected >= 0) focusRegion(selected);
    else setAutoOrbit(true);
    if (hasFocus) resetButton.focus({ preventScroll: true });
  } catch {
    viewer?.remove();
    viewer = undefined;
    pins.length = 0;
    loadButton.disabled = false;
    loadButton.textContent = "Retry 3D tour";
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
new IntersectionObserver(([entry]) => {
  visible = entry.intersectionRatio >= 0.15;
  updateOrbit();
}, { threshold: 0.15 }).observe(stage);
compact.addEventListener("change", () => {
  if (!viewer?.loaded) return;
  if (selected >= 0) focusRegion(selected);
  else showWholeView();
});
document.addEventListener("visibilitychange", updateOrbit);
loadButton.addEventListener("click", loadTour);
document.querySelector("#open-skeleton-tour").addEventListener("click", loadTour);
