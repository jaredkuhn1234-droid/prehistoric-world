import { mountSpecimenMap } from "./specimen-map.js";

mountSpecimenMap([
  {
    short: "Hatcher",
    specimen: "Hatcher · USNM PAL500000",
    place: "Niobrara County, Wyoming, USA",
    formation: "Maastrichtian",
    point: [-104.48, 43.03],
    detail: "The Smithsonian collection record lists John Bell Hatcher as the collector in 1890. Preparators assembled the display from replicas of several individuals’ bones.",
    source: ["Smithsonian · Specimen record", "https://www.si.edu/object/triceratops-horridus-marsh-1889:nmnhpaleobiology_3572783"],
  },
  {
    short: "Horridus",
    specimen: "Horridus · Melbourne Museum",
    place: "Montana, USA",
    formation: "Late Cretaceous",
    point: [-110.7, 46.9],
    detail: "Part of the pelvis was spotted in sandstone in 2014. Museums Victoria describes Horridus as one of the most complete Triceratops fossils known. This marker represents the state named in the museum’s exhibit.",
    source: ["Museums Victoria · All about Horridus", "https://museumsvictoria.com.au/melbournemuseum/whats-on/triceratops-fate-of-the-dinosaurs/all-about-horridus/"],
  },
  {
    short: "Paris skull",
    specimen: "Paris skull · MNHN 1912.20",
    place: "Wyoming, USA",
    formation: "Late Cretaceous",
    point: [-107.5, 43.05],
    offset: [-6, 6],
    detail: "Charles Hazelius Sternberg collected the skull in Wyoming in 1911. It was restored with plaster before being displayed in Paris. This marker represents the state named in the public documentation.",
    source: ["Wikimedia Commons · Specimen photograph and collection history", "https://commons.wikimedia.org/wiki/File:Triceratops_horridus_1.jpg"],
  },
  {
    short: "Big John",
    specimen: "Big John · Triceratops horridus",
    place: "South Dakota, USA",
    formation: "Hell Creek Formation",
    point: [-100.3, 44.5],
    detail: "A study of the right side of Big John’s frill identified bone healing around a traumatic opening. The marker represents South Dakota, the locality given in the paper.",
    source: ["D’Anastasio and colleagues · The Big John frill injury", "https://doi.org/10.1038/s41598-022-08033-2"],
  },
]);
