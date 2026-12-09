import { tours } from "./data/skeleton-tours.js?v=0.12.0";
import { renderFossil } from "./fossil-evidence.js?v=0.10.2";

const guide = document.querySelector(".skeleton-guide");
const tour = tours[guide.dataset.specimen];
const stage = guide.querySelector(".guide-stage");
const view = stage.querySelector(".guide-view");
const poster = view.querySelector(".guide-poster");
const viewTitle = view.querySelector(".guide-view-title");
const status = stage.querySelector(".guide-status");
const startButton = stage.querySelector("#enable-guide-camera");
const modeButton = stage.querySelector("#guide-camera-mode");
const narrationButton = stage.querySelector("#guide-narration-button");
const narrationStatus = stage.querySelector(".guide-narration-status");
const narration = stage.querySelector("audio");
const stopPicker = stage.querySelector(".guide-stop-picker");
const links = Array.from(stage.querySelectorAll(".guide-chapters a"));
const photoTemplate = guide.querySelector("#guided-fossil-photo");
const compact = matchMedia("(max-width: 760px)");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

const stops = links.map(link => {
  const note = document.getElementById(link.hash.slice(1));
  const { region, fossil, poster } = note.dataset;
  stopPicker.add(new Option(link.textContent, link.hash));
  const photo = photoTemplate.content.firstElementChild.cloneNode(true);
  const example = tour.photos[fossil];
  photo.style.setProperty("--photo-width", example.width + "px");
  photo.style.setProperty("--photo-ratio", example.width / example.height);
  renderFossil(photo, example);
  const largerImage = photo.querySelector(".guide-enlarge");
  if (largerImage) largerImage.href = "assets/" + example.asset;
  if (example.height > example.width * 1.5) photo.classList.add("guide-evidence-portrait");
  note.append(photo);
  return { note, link, region, poster, camera: tour.regions.find(pose => pose.title === region) };
});

let viewer;
let active = 0;
let manual = false;
let loading = false;
let failedLoads = 0;
let scrollFrame = 0;
let narrating = false;
let narratedStop = -1;
let audioRequest = 0;

function motionPaused() {
  return reduceMotion.matches || document.documentElement.classList.contains("motion-paused");
}

function moveCamera() {
  if (!viewer?.loaded || manual) return;
  const camera = stops[active].camera;
  if (camera) {
    const [yaw, pitch, radius] = camera.orbit;
    viewer.cameraTarget = camera.position;
    viewer.cameraOrbit = yaw + "deg " + pitch + "deg " + radius * (compact.matches ? 1.2 : 1.08) + "%";
    viewer.fieldOfView = "34deg";
  } else {
    const distance = Math.min(260, Math.max(68, tour.frameRatio * view.clientHeight / view.clientWidth));
    viewer.cameraTarget = "auto auto auto";
    viewer.cameraOrbit = tour.yaw + "deg " + tour.pitch + "deg " + distance + "%";
    viewer.fieldOfView = "30deg";
  }
  if (motionPaused()) viewer.jumpCameraToGoal();
}

function showStop(next) {
  if (next === active) return;

  stops[active].link.removeAttribute("aria-current");
  active = next;
  const stop = stops[active];
  stop.link.setAttribute("aria-current", "location");
  stopPicker.value = stop.link.hash;
  poster.src = "assets/models/" + stop.poster;
  poster.alt = stop.region + " in the mounted skeleton";
  if (!manual) viewTitle.textContent = stop.region;
  moveCamera();
  updateNarrationButton();
}

function updateStop() {
  scrollFrame = 0;
  if (narrating) {
    const { top, bottom } = guide.getBoundingClientRect();
    if (top >= innerHeight || bottom <= 0) pauseNarration();
    return;
  }
  const top = parseFloat(getComputedStyle(stage).top);
  const line = compact.matches ? top + stage.offsetHeight + 62 : top + view.offsetHeight * .38;
  const index = stops.findLastIndex(stop => stop.note.getBoundingClientRect().top <= line);
  showStop(Math.max(0, index));
}

function queueStop() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updateStop);
}

new ResizeObserver(() => {
  guide.style.setProperty("--guide-height", stage.offsetHeight + "px");
  moveCamera();
  queueStop();
}).observe(stage);
addEventListener("scroll", queueStop, { passive: true });
addEventListener("pageshow", queueStop);
reduceMotion.addEventListener("change", moveCamera);

async function enableCamera() {
  if (loading || viewer?.loaded) return;
  loading = true;
  const startedAtButton = document.activeElement === startButton;
  startButton.disabled = true;
  status.textContent = "Loading the 3D skeleton…";
  let timeout;

  try {
    await import("./assets/vendor/model-viewer-4.0.0.min.js");
    viewer = document.createElement("model-viewer");
    viewer.setAttribute("data-loading", "");
    const ready = new Promise((resolve, reject) => {
      viewer.addEventListener("load", resolve, { once: true });
      viewer.addEventListener("error", reject, { once: true });
      timeout = setTimeout(reject, 30000);
    });
    for (const [name, value] of Object.entries({
      alt: tour.alt,
      "camera-orbit": tour.yaw + "deg " + tour.pitch + "deg 90%",
      "min-camera-orbit": "auto 15deg 13%",
      "max-camera-orbit": "auto 165deg 290%",
      "field-of-view": "30deg",
      "interpolation-decay": "235",
      "touch-action": "pan-y",
      "interaction-prompt": "none",
      loading: "eager",
    })) viewer.setAttribute(name, value);
    view.prepend(viewer);
    const modelUrl = new URL("assets/models/" + tour.file, document.baseURI);
    // The model-viewer cache retains empty models after failed loads.
    if (failedLoads) modelUrl.searchParams.set("retry", failedLoads);
    viewer.src = modelUrl.href;
    await ready;
    moveCamera();
    viewer.jumpCameraToGoal();
    viewer.removeAttribute("data-loading");
    const restoreFocus = startedAtButton &&
      (document.activeElement === startButton || document.activeElement === document.body);
    modeButton.hidden = false;
    startButton.hidden = true;
    poster.hidden = true;
    status.textContent = "";
    if (restoreFocus) modeButton.focus({ preventScroll: true });
  } catch {
    failedLoads++;
    viewer?.remove();
    viewer = undefined;
    startButton.textContent = "Retry 3D";
    status.textContent = "The model couldn’t load. Scroll to continue with still images.";
  } finally {
    clearTimeout(timeout);
    loading = false;
    startButton.disabled = false;
  }
}

function setManual(enabled) {
  manual = enabled;
  viewer.toggleAttribute("camera-controls", manual);
  viewTitle.textContent = manual ? "Free rotation" : stops[active].region;
  modeButton.textContent = manual ? "Follow scroll" : "Rotate freely";
  moveCamera();
}

function updateNarrationButton() {
  if (narrating) narrationButton.textContent = "Pause tour";
  else if (narratedStop === active && narration.ended && active === stops.length - 1) narrationButton.textContent = "Replay tour";
  else if (narratedStop === active && narration.currentTime > 0 && !narration.ended) narrationButton.textContent = "Resume tour";
  else narrationButton.textContent = "Play tour";
}

function pauseNarration() {
  if (!narrating) return;
  narrating = false;
  audioRequest++;
  narration.pause();
  updateNarrationButton();
  queueStop();
}

function narrationFailed() {
  if (!narrating) return;
  pauseNarration();
  narratedStop = -1;
  updateNarrationButton();
  narrationStatus.textContent = "Narration couldn’t play. The tour text is available below.";
}

function playStop(index) {
  const request = ++audioRequest;
  narrating = true;
  narrationStatus.textContent = "";
  if (manual) setManual(false);
  showStop(index);
  const { note } = stops[index];
  note.scrollIntoView({ block: "start", behavior: motionPaused() ? "instant" : "smooth" });
  if (narratedStop !== index) {
    narratedStop = index;
    narration.src = "assets/narration/" + note.id + ".mp3";
  } else if (narration.ended) {
    narration.currentTime = 0;
  }
  updateNarrationButton();
  narration.play().catch(() => {
    if (request === audioRequest) narrationFailed();
  });
}

narration.addEventListener("error", narrationFailed);
narration.addEventListener("ended", () => {
  if (!narrating) return;
  if (narratedStop + 1 < stops.length) playStop(narratedStop + 1);
  else pauseNarration();
});
narrationButton.addEventListener("click", () => {
  if (narrating) {
    pauseNarration();
    return;
  }
  const finished = narratedStop === active && narration.ended && active === stops.length - 1;
  playStop(finished ? 0 : active);
  enableCamera();
});
for (const event of ["wheel", "touchmove", "hashchange", "pagehide"]) {
  addEventListener(event, pauseNarration, { passive: true });
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pauseNarration();
});
document.addEventListener("keydown", event => {
  if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"].includes(event.key)) pauseNarration();
});
document.addEventListener("click", event => {
  if (event.target instanceof Element && event.target.closest("a[href], #load-skeleton-tour")) pauseNarration();
});

startButton.hidden = false;
narrationButton.hidden = false;
stopPicker.hidden = false;
stopPicker.addEventListener("change", () => stops[stopPicker.selectedIndex].link.click());
startButton.addEventListener("click", enableCamera);
document.querySelector("#start-guided-tour").addEventListener("click", event => {
  if (!(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) enableCamera();
});
modeButton.addEventListener("click", () => {
  pauseNarration();
  setManual(!manual);
});
const openingStop = stops.find(stop => stop.link.hash === location.hash);
if (openingStop && performance.getEntriesByType("navigation")[0]?.type === "navigate") {
  // The evidence figures are inserted after the document's initial anchor jump.
  addEventListener("load", () => {
    if (location.hash !== openingStop.link.hash) return;
    openingStop.note.scrollIntoView({ block: "start", behavior: "instant" });
    queueStop();
  }, { once: true });
}
queueStop();
