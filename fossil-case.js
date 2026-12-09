const healedBite = document.querySelector("#bite-that-healed");
const controls = healedBite.querySelector(".case-controls");
const buttons = Array.from(controls.querySelectorAll("button"));
const observations = healedBite.querySelectorAll("[data-case-observation]");
const reticle = healedBite.querySelector(".case-reticle");

function inspect(button) {
  const part = button.dataset.casePart;
  buttons.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
  observations.forEach(note => {
    note.hidden = note.dataset.caseObservation !== part;
  });
  reticle.dataset.part = part;
}

buttons.forEach(button => button.addEventListener("click", () => inspect(button)));
inspect(buttons[0]);
controls.hidden = false;
reticle.hidden = false;
