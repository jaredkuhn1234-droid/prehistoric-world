const smithsonian = "https://3d.si.edu/object/3d/triceratops-horridus-marsh-1889:d8c623be-4ebc-11ea-b77f-2e728ce88125";
const mount = {
  kind: "mount",
  specimen: "Hatcher · USNM PAL500000",
  artist: "Smithsonian 3D Digitization",
  creditLabel: "Model by ",
  source: smithsonian,
  license: "CC0",
  licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
  edit: "Rendered from the composite mount",
};
const paris = {
  kind: "photo",
  specimen: "MNHN 1912.20 · Muséum national d’Histoire naturelle",
  artist: "Dudva",
  source: "https://commons.wikimedia.org/wiki/File:Triceratops_horridus_1.jpg",
  license: "CC BY-SA 4.0",
  licenseVersion: "4.0",
  asset: "triceratops-skull.webp",
  width: 960,
  height: 642,
  edit: "Resized",
};
const growthStudy = {
  kind: "photo",
  artist: "J. de Rooij and colleagues",
  creditLabel: "Research photograph by ",
  source: "https://doi.org/10.1016/j.cretres.2023.105738",
  license: "CC BY 4.0",
  licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
};

export const hatcherTour = {
  file: "hatcher.glb",
  alt: "Interactive scan of Hatcher, the Smithsonian’s composite Triceratops horridus mount in its display pose.",
  yaw: 270,
  pitch: 55,
  frameRatio: 114,
  overviewEvidence: "Mount",
  photos: {
    Mount: {
      ...mount, asset: "models/hatcher-poster.webp", width: 1000, height: 550,
      title: "A reconstructed museum mount",
      caption: "The Smithsonian’s display uses casts and 3D prints based on fossils from several individuals.",
    },
    Horns: {
      ...paris, title: "The horns on the Paris skull",
      caption: "The brow and nose horn cores are visible on this restored Wyoming skull.",
    },
    Frill: {
      kind: "photo",
      specimen: "Big John · Triceratops horridus",
      artist: "D’Anastasio and colleagues",
      creditLabel: "Research figure by ",
      source: "https://commons.wikimedia.org/wiki/File:Injured_Triceratops.jpg",
      license: "CC BY-SA 4.0",
      licenseVersion: "4.0",
      asset: "fossils/triceratops-frill.webp",
      width: 760,
      height: 515,
      edit: "Cropped to panel c",
      title: "A healing injury in Big John’s frill",
      caption: "Researchers documented reactive bone around this opening, consistent with healing after an injury.",
    },
    Beak: {
      ...paris, title: "Bones behind the beak",
      caption: "The front of the Paris skull preserves the bony structure that supported the beak’s outer covering.",
    },
    "Rib cage": {
      ...growthStudy, asset: "fossils/triceratops-rib.webp", width: 279, height: 960,
      specimen: "RGM.1394097 · Naturalis Biodiversity Center",
      edit: "Cropped from figure 1B",
      title: "A Triceratops rib",
      caption: "This rib from Wyoming’s Lance Formation preserves the curve that helped form the chest. The numbered circles mark where researchers took samples to study bone growth.",
    },
    Forelimbs: {
      ...growthStudy, asset: "fossils/triceratops-humerus.webp", width: 366, height: 745,
      specimen: "RGM.1394102 · Naturalis Biodiversity Center",
      edit: "Cropped from supplementary figure S3",
      title: "The upper forelimb bone",
      caption: "This left humerus is about 76 cm long. The red circle marks where researchers sampled the fossil to study how the bone grew.",
    },
    Hindlimbs: {
      ...growthStudy, asset: "fossils/triceratops-femur.webp", width: 369, height: 955,
      specimen: "RGM.1394110 · Naturalis Biodiversity Center",
      edit: "Cropped from supplementary figure S4",
      title: "The thigh bone",
      caption: "This femur measures 1.12 m. The photo shows the broad ends of the bone, which articulated with the hip and knee. The red arrow points toward the sampling site on the reverse side.",
    },
    Tail: {
      ...mount, asset: "fossils/hatcher-tail.webp", width: 230, height: 187,
      title: "Tail vertebrae in the mount",
      caption: "This close-up shows the chain of vertebrae narrowing away from the hips. The curve follows the mount’s display pose.",
    },
  },
  // Surface points sampled from the Smithsonian GLB in its original orientation.
  regions: [
    {
      title: "Horns", mobilePin: "above",
      position: "-0.1234m 0.0106m 2.4819m", normal: "-0.5919 0.8049 -0.0410", orbit: [275, 53, 31],
      detail: "Two long bony cores rise over the eyes. A shorter horn core sits on the snout. Fossils preserve the cores, while the shape of their outer coverings is reconstructed.",
    },
    {
      title: "Frill",
      position: "0.2837m 0.1571m 1.4024m", normal: "-0.4649 0.0915 -0.8806", orbit: [247, 58, 34],
      detail: "The parietal and squamosal bones form the frill. Its size and shape changed as the animal grew. Its possible roles include display and protection.",
    },
    {
      title: "Beak",
      position: "-0.8702m -0.7841m 2.4394m", normal: "-0.5212 0.8481 -0.0955", orbit: [291, 51, 30],
      detail: "The bones at the tip of the jaws supported a beak that cropped plants. Farther back, stacked teeth sliced vegetation as the jaws closed.",
    },
    {
      title: "Rib cage",
      position: "0.7111m 0.0364m -0.1905m", normal: "-0.6514 0.6673 -0.3610", orbit: [260, 53, 39],
      detail: "Ribs curve from the backbone to frame the trunk. The exhibit’s pose exposes the underside and helps show how the ribs fit together.",
    },
    {
      title: "Forelimbs",
      position: "-0.8942m -0.4208m -0.2039m", normal: "-0.5369 0.8178 -0.2073", orbit: [271, 61, 36],
      detail: "The upper arm bone links the shoulder and elbow. Hatcher’s mounted left upper arm is a mirrored replacement made from the scan of its right counterpart.",
    },
    {
      title: "Hindlimbs",
      position: "-0.3835m -0.0824m -1.2978m", normal: "-0.7507 0.4289 0.5024", orbit: [291, 60, 35],
      detail: "The femur links hip and knee. Lower leg and foot bones complete the limb. The current mount’s rear feet are casts based on Triceratops fossils.",
    },
    {
      title: "Tail",
      position: "0.5041m -0.4588m -2.2242m", normal: "-0.8450 0.2443 0.4757", orbit: [294, 56, 35],
      detail: "The tail consists of a series of vertebrae behind the pelvis. Individual vertebrae become smaller farther along the tail.",
    },
  ],
};
