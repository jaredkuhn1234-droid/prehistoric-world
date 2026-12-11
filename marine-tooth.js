const stage = document.querySelector("#marine-tooth-stage");
const viewport = stage.querySelector(".hunt-tooth-viewport");
const poster = stage.querySelector(".fossil-viewer-poster");
const pointer = stage.querySelector(".hunt-tooth-pointer");
const load = stage.querySelector("#load-marine-tooth");
const reset = stage.querySelector(".fossil-reset");
const status = document.querySelector("#marine-tooth-status");
const features = Array.from(document.querySelectorAll("#marine-tooth [data-evidence-controls] button"));
const initialOrbit = "28deg 82deg 2.75m";
const fieldOfView = "30deg";
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

// Surface points sampled from the web mesh with model-viewer's positionAndNormalFromPoint.
const surface = {
  tip: { label: "Inspect the pointed tip", position: "0.27834m 0.96216m 0.00945m", normal: "0.04671 0.18611 0.98142" },
  edge: { label: "Inspect the cutting edge", position: "0.22721m 0.53725m 0.01438m", normal: "0.82493 -0.07715 0.55994" },
};
let selected = features[0].value;
let model;
let failedLoads = 0;

load.hidden = false;
pointer.hidden = false;

function resetCamera(instant) {
  model.cameraOrbit = initialOrbit;
  model.cameraTarget = "auto auto auto";
  model.fieldOfView = fieldOfView;
  if (instant || reducedMotion.matches || document.documentElement.classList.contains("motion-paused")) {
    model.jumpCameraToGoal();
  }
}

for (const button of features) {
  button.addEventListener("click", () => {
    selected = button.value;
    pointer.dataset.point = selected;
    if (!model) return;
    for (const pin of model.querySelectorAll(".fossil-3d-pin")) {
      pin.setAttribute("aria-pressed", String(pin.dataset.feature === selected));
    }
    if (model.loaded) resetCamera(false);
  });
}
reset.addEventListener("click", () => resetCamera(true));

load.addEventListener("click", async () => {
  load.disabled = true;
  load.textContent = "Loading 3D…";
  status.textContent = "";
  let timeout;
  try {
    await import("./assets/vendor/model-viewer-4.0.0.min.js");
    model = document.createElement("model-viewer");
    for (const [name, value] of Object.entries({
      alt: "Illustrative reconstruction of a Mosasaurus hoffmannii tooth crown. Drag to rotate or pinch to zoom.",
      "camera-controls": "",
      "camera-orbit": initialOrbit,
      "field-of-view": fieldOfView,
      "max-camera-orbit": "auto auto 3.8m",
      "interaction-prompt": "none",
      "touch-action": "pan-y",
      loading: "eager",
    })) model.setAttribute(name, value);
    model.classList.add("fossil-model-loading");

    for (const [index, feature] of features.entries()) {
      const { value } = feature;
      const { label, position, normal } = surface[value];
      const pin = document.createElement("button");
      pin.className = "fossil-3d-pin";
      pin.type = "button";
      pin.slot = "hotspot-" + value;
      pin.dataset.feature = value;
      pin.dataset.position = position;
      pin.dataset.normal = normal;
      pin.dataset.visibilityAttribute = "visible";
      pin.textContent = String(index + 1);
      pin.setAttribute("aria-label", label);
      pin.setAttribute("aria-controls", feature.getAttribute("aria-controls"));
      pin.setAttribute("aria-pressed", String(value === selected));
      pin.addEventListener("click", () => feature.click());
      model.append(pin);
    }

    const ready = new Promise((resolve, reject) => {
      model.addEventListener("load", resolve, { once: true });
      model.addEventListener("error", reject, { once: true });
      timeout = setTimeout(reject, 25000);
    });
    viewport.prepend(model);
    const source = new URL("assets/models/mosasaurus-crown-reconstruction.glb?v=0.22.0", document.baseURI);
    if (failedLoads) source.searchParams.set("retry", failedLoads);
    model.src = source.href;
    await ready;

    const restoreFocus = !stage.closest("[hidden]") &&
      (document.activeElement === load || document.activeElement === document.body);
    poster.hidden = true;
    model.classList.remove("fossil-model-loading");
    load.hidden = true;
    reset.hidden = false;
    if (restoreFocus) reset.focus({ preventScroll: true });
  } catch {
    failedLoads++;
    model?.remove();
    model = undefined;
    load.disabled = false;
    load.textContent = "Retry 3D model";
    status.textContent = "The model couldn’t load. The preview remains available.";
  } finally {
    clearTimeout(timeout);
  }
});
