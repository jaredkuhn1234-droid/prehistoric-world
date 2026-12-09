const exhibit = document.querySelector("#trex-growth");

function mountSelection(control, views) {
  const buttons = Array.from(exhibit.querySelectorAll("[" + control + "]"));
  const panels = views.map(attribute => ({ attribute, elements: exhibit.querySelectorAll("[" + attribute + "]") }));

  function select(active) {
    const value = active.getAttribute(control);
    buttons.forEach(button => button.setAttribute("aria-pressed", String(button === active)));
    panels.forEach(({ attribute, elements }) => {
      elements.forEach(panel => { panel.hidden = panel.getAttribute(attribute) !== value; });
    });
  }

  buttons.forEach(button => {
    button.disabled = false;
    button.addEventListener("click", () => select(button));
  });
  select(buttons[0]);
}

mountSelection("data-growth-specimen", ["data-growth-age"]);
mountSelection("data-growth-zoom", ["data-growth-panel", "data-growth-observation"]);
exhibit.querySelector(".growth-zoom").hidden = false;
