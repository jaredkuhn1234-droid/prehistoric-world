import { tibiaRegions } from "./data/peter-tibia.js";

const stage = document.querySelector("#fossil-viewer-stage");
const poster = stage.querySelector(".fossil-viewer-poster");
const loadButton = stage.querySelector("#load-fossil");
const status = stage.querySelector("#fossil-viewer-status");
const controls = document.querySelector("#fossil-part-controls");
const information = document.querySelector("#fossil-part-info");
const initialOrbit = "20deg 78deg 120%";
const buttons = [];
const markers = [];

function selectRegion(index) {
  const region = tibiaRegions[index];
  information.querySelector("h3").textContent = region.title;
  information.querySelector("p").textContent = region.detail;
  for (const group of [buttons, markers]) {
    group.forEach((control, i) => control.setAttribute("aria-pressed", String(i === index)));
  }
}

tibiaRegions.forEach((region, index) => {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = region.title;
  button.setAttribute("aria-controls", information.id);
  button.setAttribute("aria-pressed", "false");
  button.addEventListener("click", () => selectRegion(index));
  buttons.push(button);
  controls.append(button);
});

async function loadModel() {
  loadButton.disabled = true;
  loadButton.textContent = "Loading 3D model…";
  let viewer;
  let timeout;
  try {
    await import("./assets/vendor/model-viewer-4.0.0.min.js");
    viewer = document.createElement("model-viewer");
    viewer.setAttribute("alt", "Interactive scan of Peter’s right tibia. Drag to rotate, scroll or pinch to zoom.");
    viewer.setAttribute("camera-controls", "");
    viewer.setAttribute("camera-orbit", initialOrbit);
    viewer.setAttribute("field-of-view", "32deg");
    viewer.setAttribute("interaction-prompt", "none");
    viewer.setAttribute("touch-action", "pan-y");
    viewer.setAttribute("loading", "eager");
    viewer.classList.add("fossil-model-loading");
    tibiaRegions.forEach((region, index) => {
      const marker = document.createElement("button");
      marker.type = "button";
      marker.className = "fossil-3d-pin";
      marker.slot = "hotspot-" + index;
      marker.dataset.position = region.position;
      marker.dataset.normal = region.normal;
      marker.dataset.visibilityAttribute = "visible";
      marker.textContent = String(index + 1);
      marker.setAttribute("aria-label", region.title);
      marker.setAttribute("aria-controls", information.id);
      marker.setAttribute("aria-pressed", buttons[index].getAttribute("aria-pressed"));
      marker.addEventListener("click", () => selectRegion(index));
      markers.push(marker);
      viewer.append(marker);
    });

    const ready = new Promise((resolve, reject) => {
      viewer.addEventListener("load", resolve, { once: true });
      viewer.addEventListener("error", reject, { once: true });
      timeout = setTimeout(reject, 25000);
    });
    stage.prepend(viewer);
    viewer.src = "assets/models/peter-tibia.glb";
    await ready;

    const reset = document.createElement("button");
    reset.type = "button";
    reset.className = "fossil-reset";
    reset.textContent = "Reset view";
    reset.addEventListener("click", () => {
      viewer.cameraOrbit = initialOrbit;
      viewer.cameraTarget = "auto auto auto";
      viewer.fieldOfView = "32deg";
      viewer.jumpCameraToGoal();
    });
    stage.append(reset);
    viewer.classList.remove("fossil-model-loading");
    const hasFocus = document.activeElement === loadButton;
    poster.hidden = true;
    if (hasFocus) reset.focus({ preventScroll: true });
    status.textContent = "";
  } catch {
    viewer?.remove();
    markers.length = 0;
    loadButton.disabled = false;
    loadButton.textContent = "Retry 3D model";
    status.textContent = "The 3D model couldn’t load. The scan preview and region buttons are still available.";
  } finally {
    clearTimeout(timeout);
  }
}

loadButton.addEventListener("click", loadModel);
