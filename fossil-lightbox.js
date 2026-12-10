const viewer = document.querySelector(".fossil-image-viewer");
const title = viewer.querySelector("h2");
const image = viewer.querySelector("img");

if (typeof viewer.showModal === "function") {
  for (const link of document.querySelectorAll("[data-fossil-image]")) {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      title.textContent = link.dataset.fossilImage;
      image.src = link.href;
      image.alt = link.querySelector("img").alt;
      viewer.showModal();
    });
  }

  viewer.addEventListener("click", event => {
    if (event.target === viewer) viewer.close();
  });
}
