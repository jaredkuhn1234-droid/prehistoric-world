const stage = document.querySelector("#marine-tooth-stage");
const poster = stage.querySelector(".fossil-viewer-poster");
const load = stage.querySelector("#load-marine-tooth");
const reset = stage.querySelector(".fossil-reset");
const status = document.querySelector("#marine-tooth-status");
const initialOrbit = "0deg 75deg 105%";
let failedLoads = 0;
load.hidden = false;

load.addEventListener("click", async () => {
  load.disabled = true;
  load.textContent = "Loading 3D…";
  status.textContent = "";
  let viewer;
  let timeout;
  try {
    await import("./assets/vendor/model-viewer-4.0.0.min.js");
    viewer = document.createElement("model-viewer");
    for (const [name, value] of Object.entries({
      alt: "Scan of a Mosasaurus hoffmannii tooth crown. Drag to rotate or pinch to zoom.",
      "camera-controls": "",
      "camera-orbit": initialOrbit,
      "field-of-view": "32deg",
      "interaction-prompt": "none",
      "touch-action": "pan-y",
      loading: "eager",
    })) viewer.setAttribute(name, value);
    viewer.classList.add("fossil-model-loading");

    const ready = new Promise((resolve, reject) => {
      viewer.addEventListener("load", resolve, { once: true });
      viewer.addEventListener("error", reject, { once: true });
      timeout = setTimeout(reject, 25000);
    });
    stage.prepend(viewer);
    const source = new URL("assets/models/mosasaurus-tooth.glb", document.baseURI);
    if (failedLoads) source.searchParams.set("retry", failedLoads);
    viewer.src = source.href;
    await ready;

    const restoreFocus = document.activeElement === load || document.activeElement === document.body;
    poster.hidden = true;
    viewer.classList.remove("fossil-model-loading");
    reset.hidden = false;
    reset.addEventListener("click", () => {
      viewer.cameraOrbit = initialOrbit;
      viewer.cameraTarget = "auto auto auto";
      viewer.fieldOfView = "32deg";
      viewer.jumpCameraToGoal();
    });
    if (restoreFocus) reset.focus({ preventScroll: true });
  } catch {
    failedLoads++;
    viewer?.remove();
    load.disabled = false;
    load.textContent = "Retry 3D model";
    status.textContent = "The scan couldn’t load. The preview remains available.";
  } finally {
    clearTimeout(timeout);
  }
});
