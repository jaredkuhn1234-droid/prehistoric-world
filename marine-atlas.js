import { mountSpecimenMap } from "./specimen-map.js?v=0.23.0";

const sites = [
  {
    short: "1 · Maastricht",
    place: "Limburg, Netherlands",
    point: [5.69, 50.83],
    inset: true,
    specimen: "The Maastricht skull",
    formation: "MNHN AC 9648 · Maastricht Formation",
    detail: "Quarry workers found this skull near Maastricht in the late 1700s. It became the type specimen of Mosasaurus hoffmannii, the fossil that anchors the species name. The original is held at the Muséum national d’Histoire naturelle in Paris.",
    source: ["Street and Caldwell · Specimen history", "https://doi.org/10.1017/S0016756816000236"],
    related: ["See the historic engraving", "#marine-discovery"],
  },
  {
    short: "2 · Ciply",
    place: "Ciply near Mons, Belgium",
    point: [3.95, 50.42],
    inset: true,
    specimen: "Fossils in the Ciply chalk",
    formation: "Ciply Phosphatic Chalk · Early Maastrichtian",
    detail: "Fossils identified as Mosasaurus hoffmannii from the Ciply Phosphatic Chalk are among the older records of this species in Europe. The chalk predates the beds that held the Maastricht type skull.",
    source: ["Harrell and Martin · Published stratigraphic review", "https://doi.org/10.1017/njg.2014.27"],
  },
  {
    short: "3 · South Dakota",
    place: "Ziebach County, South Dakota, United States",
    point: [-101.66, 44.98],
    specimen: "The Ross mosasaur",
    formation: "TLAM NH.HR.2009.032.0001 · Fox Hills Formation, Trail City Member",
    detail: "A hard mass of sediment preserved the bones of this skull in three dimensions. Mosasaurus hoffmannii lived in the northern part of the Western Interior Seaway, which once covered this part of modern South Dakota.",
    source: ["Harrell and Martin · Fox Hills skull description", "https://doi.org/10.1017/njg.2014.27"],
  },
  {
    short: "4 · Penza",
    place: "Penza, Russia",
    point: [45.02, 53.20],
    specimen: "The Penza skull",
    formation: "CCMGE 10/2469 and casts under PRM 2546 · Maastrichtian deposits",
    detail: "This large skull was found in 1927. Some of the original bones were lost, so the published reconstruction combines surviving fossils with casts. Researchers have used the skull to estimate body length.",
    source: ["Grigoriev · Penza specimen description", "https://doi.org/10.31610/trudyzin/2014.318.2.148"],
    related: ["Compare body-length estimates", "#marine-scale"],
  },
];

// Match the overview and inset bounds in scripts/build-marine-map.py.
function project([lon, lat], site) {
  if (site.inset) {
    const x = 232 + (lon - 3.5) * 252 / (6.55 - 3.5);
    const y = 201 + (51.75 - lat) * 178 / (51.75 - 50.14);
    return [x * 100 / 660, y * 100 / 396];
  }
  return [(lon + 125) * 100 / 187, (66 - lat) * 100 / 42];
}

mountSpecimenMap(sites, project);
