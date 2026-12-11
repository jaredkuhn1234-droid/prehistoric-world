import { tours } from "./data/skeleton-tours.js?v=0.21.3";
import { narrationTracks } from "./data/tour-cues.js?v=0.21.3";
import { createTourPlayback } from "./tour-playback.js?v=0.17.0";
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
const modeLabel = modeButton.querySelector(".guide-mode-label");
const shortModeLabel = modeButton.querySelector(".guide-mode-short");
const narrationButton = stage.querySelector("#guide-narration-button");
const muteButton = stage.querySelector("#guide-mute-button");
const narrationStatus = stage.querySelector(".guide-narration-status");
const narration = stage.querySelector("audio");
const entry = document.querySelector("#start-guided-tour");
const inspector = document.querySelector("#skeleton-inspector");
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
let autoStarted = false;
let autoTimer = 0;
let finishedTour = false;
let reachedTour = false;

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
}

function updateStop() {
  scrollFrame = 0;
  if (playback.playing) {
    const { top, bottom } = guide.getBoundingClientRect();
    if (top < innerHeight && bottom > 64) reachedTour = true;
    else if (reachedTour) playback.stop();
    return;
  }
  const top = parseFloat(getComputedStyle(stage).top);
  const line = compact.matches ? top + stage.offsetHeight + 62 : top + view.offsetHeight * .38;
  const index = stops.findLastIndex(stop => stop.note.getBoundingClientRect().top <= line);
  showStop(Math.max(0, index));
  scheduleAutoplay();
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
  startButton.textContent = "Loading 3D";
  status.textContent = "";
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
      exposure: tour.exposure ?? 1,
      "interpolation-decay": "275",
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
  const label = manual ? "Follow scroll" : "Rotate freely";
  modeButton.setAttribute("aria-label", label);
  modeLabel.textContent = label;
  shortModeLabel.textContent = manual ? "Follow" : "Rotate";
  moveCamera();
}

const track = narrationTracks[guide.dataset.specimen];
const playback = createTourPlayback(narration, track, stops.map(stop => track.cues[stop.note.id]), {
  onCue(index) {
    showStop(index);
    stops[index].note.scrollIntoView({ block: "start", behavior: motionPaused() ? "instant" : "smooth" });
  },
  onState({ playing, muted, finished }) {
    finishedTour = finished;
    narrationButton.textContent = playing ? "Stop tour" : finished ? "Replay tour" : "Play tour";
    muteButton.textContent = muted ? "Unmute" : "Mute";
    document.documentElement.toggleAttribute("data-narration-audible", playing && !muted);
    document.dispatchEvent(new Event("pw:narration-change"));
  },
  onError(message) {
    narrationStatus.textContent = message;
  },
});

function startTour(index) {
  autoStarted = true;
  reachedTour = false;
  clearTimeout(autoTimer);
  if (manual) setManual(false);
  playback.start(index);
  enableCamera();
}

function stageInView() {
  const { top, bottom } = stage.getBoundingClientRect();
  return bottom > 105 && top < innerHeight * .72 && !document.hidden && !inspector.open;
}

function scheduleAutoplay() {
  clearTimeout(autoTimer);
  if (autoStarted || !stageInView()) return;
  autoTimer = setTimeout(() => {
    if (!autoStarted && stageInView()) startTour(active);
  }, 900);
}

function plainClick(event) {
  return !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
}

narrationButton.addEventListener("click", () => {
  if (playback.playing) {
    playback.stop();
    return;
  }
  startTour(finishedTour ? 0 : active);
});
muteButton.addEventListener("click", playback.toggleMute);
entry.addEventListener("click", event => {
  if (!plainClick(event)) return;
  event.preventDefault();
  history.pushState(null, "", entry.hash);
  startTour(0);
});
stops.forEach(({ link }, index) => {
  link.addEventListener("click", event => {
    if (!playback.playing || !plainClick(event)) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, "", link.hash);
    playback.start(index);
  });
});
for (const event of ["hashchange", "pagehide"]) {
  addEventListener(event, () => playback.stop());
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) playback.stop();
  else queueStop();
});
document.addEventListener("click", event => {
  if (!(event.target instanceof Element)) return;
  const target = event.target.closest("a[href], #load-skeleton-tour");
  if (target && target !== entry && !target.closest(".guide-chapters")) playback.stop();
});

startButton.hidden = false;
narrationButton.hidden = false;
muteButton.hidden = false;
stopPicker.hidden = false;
stopPicker.addEventListener("change", () => stops[stopPicker.selectedIndex].link.click());
startButton.addEventListener("click", () => {
  autoStarted = true;
  clearTimeout(autoTimer);
  enableCamera();
});
modeButton.addEventListener("click", () => {
  playback.stop();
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
