for (const exhibit of document.querySelectorAll("[data-evidence-views]")) {
  const controls = exhibit.querySelector("[data-evidence-controls]");
  const buttons = Array.from(controls.querySelectorAll("button"));
  const views = exhibit.querySelectorAll("[data-evidence-view]");

  function select(active) {
    buttons.forEach(button => button.setAttribute("aria-pressed", String(button === active)));
    views.forEach(view => { view.hidden = view.dataset.evidenceView !== active.value; });
  }

  buttons.forEach(button => button.addEventListener("click", () => select(button)));
  select(buttons[0]);
  controls.hidden = false;
}
