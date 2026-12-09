import { fossilExamples } from "./data/trex-fossils.js?v=0.10.0";
import { renderFossil } from "./fossil-evidence.js?v=0.10.2";

const stops = [
  {
    id: "forest", label: "Woodland", point: [19, 33],
    title: "A forest recorded in leaves",
    text: "Leaves impressed into sediment preserve outlines and veins. Pollen and spores capture a different part of the plant record, including plants that left few recognizable leaves. Together these fossils help reconstruct the vegetation of Hell Creek.",
    research: ["Nichols · Pollen and spores from Hell Creek", "https://doi.org/10.1130/0-8137-2361-2.393"],
    evidence: {
      title: "A fossil leaf from Mud Buttes",
      specimen: "Liriodendrites bradacii · HC166 · Denver Museum of Nature & Science",
      caption: "The dark impression shows the shape of the leaf and the veins branching from its center. The fossil came from Bowman County, North Dakota.",
      artist: "TyRex Paleobotany", edit: "Resized",
      source: "https://commons.wikimedia.org/wiki/File:Liriodendrites_bradacii_(HC166).jpg",
      license: "CC BY-SA 4.0", licenseVersion: "4.0",
      asset: "fossils/hell-creek-leaf.webp", width: 640, height: 572,
    },
  },
  {
    id: "river", label: "River", point: [56, 65],
    title: "What the river left behind",
    text: "Sandstone records sediment carried and deposited by rivers. Finer mud settled on the floodplain. Together, the rock layers help geologists reconstruct how channels and floodplains shifted through time.",
    research: ["Murphy and colleagues · Hell Creek rock layers", "https://doi.org/10.1130/0-8137-2361-2.9"],
    evidence: {
      title: "The upper shell of a soft-shelled turtle",
      specimen: "Helopanoplia distincta · NDGS 353",
      caption: "The left photo shows the outside of the shell and the right photo shows its underside. The fossil was recovered from fine sandstone in Slope County, North Dakota.",
      artist: "Walter G. Joyce and Tyler R. Lyson", creditLabel: "Research figure by ",
      edit: "Cropped to photographs",
      source: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5733369/#fig-2",
      license: "CC BY 4.0", licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
      asset: "fossils/hell-creek-turtle.webp", width: 749, height: 374,
    },
  },
  {
    id: "dinosaurs", label: "Dinosaur fossils", point: [76, 41],
    title: "Dinosaurs in the same formation",
    text: "A census in Montana recorded Triceratops, Tyrannosaurus, the duck-billed Edmontosaurus, and the smaller Thescelosaurus. The list describes a regional community assembled from many discoveries.",
    research: ["Horner and colleagues · Hell Creek dinosaur census", "https://doi.org/10.1371/journal.pone.0016574"],
    links: [["Explore T. rex anatomy", "./#anatomy"], ["Explore Triceratops anatomy", "triceratops.html#trike-tour"]],
    evidence: {
      ...fossilExamples.Skull,
      caption: "SUE was discovered in the Hell Creek Formation of South Dakota. This photograph shows the original skull at the Field Museum.",
    },
  },
  {
    id: "bite", label: "Bite trace", point: [24, 84],
    title: "A tooth that stayed behind",
    text: "In South Dakota, researchers found a T. rex tooth lodged between two fused hadrosaur tail vertebrae. Bone healed around the injury, showing that the hadrosaur survived the initial bite. The researchers identified it as likely Edmontosaurus.",
    research: ["DePalma and colleagues · The healed bite", "https://doi.org/10.1073/pnas.1216534110"],
    links: [["Investigate the healed bite", "./#bite-that-healed"]],
    evidence: {
      ...fossilExamples.Teeth,
      caption: "This isolated tooth is from Garfield County, Montana. It is a separate specimen that shows the shape of a T. rex tooth.",
    },
  },
];

const exhibit = document.querySelector(".field-exhibit");
const windowFrame = exhibit.querySelector(".field-window");
const controls = exhibit.querySelector(".field-hotspots");
const readEvidence = document.createElement("a");
readEvidence.href = "#field-reading";
readEvidence.textContent = "Read the evidence ↓";
exhibit.querySelector(".field-landscape figcaption").append(" ", readEvidence);
exhibit.insertAdjacentHTML("beforeend", `
  <article id="field-reading" class="field-reading" aria-live="polite">
    <div class="field-note">
      <h3></h3>
      <p class="field-description"></p>
      <p class="field-research"><a></a></p>
      <div class="field-links" hidden></div>
    </div>
    <figure class="fossil-photo field-fossil">
      <img alt="" loading="lazy" hidden>
      <figcaption>
        <strong></strong>
        <small class="fossil-specimen"></small>
        <p class="fossil-caption"></p>
        <small class="visual-credit"><a class="fossil-source"></a> · <span class="fossil-edit"></span> · <a class="fossil-license"></a></small>
      </figcaption>
    </figure>
  </article>
`);

const title = exhibit.querySelector(".field-note h3");
const description = exhibit.querySelector(".field-description");
const research = exhibit.querySelector(".field-research a");
const links = exhibit.querySelector(".field-links");
const fossil = exhibit.querySelector(".field-fossil");
const buttons = stops.map(stop => {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = stop.label;
  button.style.left = stop.point[0] + "%";
  button.style.top = stop.point[1] + "%";
  button.setAttribute("aria-controls", "field-reading");
  button.addEventListener("click", () => select(stop));
  return button;
});

function select(stop) {
  buttons.forEach((button, index) => {
    const selected = stops[index] === stop;
    button.setAttribute("aria-pressed", String(selected));
  });
  windowFrame.style.setProperty("--field-x", stop.point[0] + "%");
  windowFrame.style.setProperty("--field-y", stop.point[1] + "%");
  title.textContent = stop.title;
  description.textContent = stop.text;
  [research.textContent, research.href] = stop.research;
  links.replaceChildren(...(stop.links || []).map(([label, href]) => {
    const link = document.createElement("a");
    link.textContent = label;
    link.href = href;
    return link;
  }));
  links.hidden = !stop.links;
  renderFossil(fossil, stop.evidence);
}

controls.append(...buttons);
controls.hidden = false;
select(stops.find(stop => stop.id === exhibit.dataset.fieldStart) || stops[0]);
