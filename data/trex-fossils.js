const sue = {
  specimen: "SUE (FMNH PR 2081) · Field Museum",
  artist: "Evolutionnumber9",
  source: "https://commons.wikimedia.org/wiki/File:SUE_Trex_Real_Bones.jpg",
  license: "CC BY-SA 4.0",
  licenseVersion: "4.0",
};

const skull = {
  specimen: sue.specimen,
  artist: "Jonathan Chen",
  source: "https://commons.wikimedia.org/wiki/File:Sue_(Tyrannosaurus)_skull-Field_Museum.jpg",
  license: "CC BY-SA 4.0",
  licenseVersion: "4.0",
  asset: "fossils/skull.webp",
  width: 760,
  height: 507,
  edit: "Resized",
};

export const fossilExamples = {
  Skull: {
    ...skull,
    title: "SUE’s original fossil skull",
    caption: "The original skull is displayed separately from the mounted skeleton. Large openings interrupt the bones behind and in front of the eye socket.",
  },
  Jaws: {
    specimen: sue.specimen,
    artist: "Rklawton",
    source: "https://commons.wikimedia.org/wiki/File:Sues_original_head.jpg",
    license: "CC BY-SA 3.0",
    licenseVersion: "3.0",
    asset: "sue-skull-fossil.webp",
    width: 427,
    height: 640,
    edit: "Resized",
    title: "SUE’s upper and lower jaws",
    caption: "Seen from the front, the fossil skull shows the paired lower jaws below the curved row of upper teeth.",
  },
  Teeth: {
    specimen: "Garfield County, Montana · Museum of the Rockies",
    artist: "Tim Evanson",
    source: "https://commons.wikimedia.org/wiki/File:T_rex_tooth_-_Garfield_County_Montana_-_Museum_of_the_Rockies_-_2013-07-08.jpg",
    license: "CC BY-SA 2.0",
    licenseVersion: "2.0",
    asset: "fossils/tooth.webp",
    width: 504,
    height: 760,
    edit: "Resized",
    title: "An isolated T. rex tooth",
    caption: "This tooth was found in Garfield County, Montana. The tapered, curved crown is visible near the top of the fossil.",
  },
  Eyes: {
    ...skull,
    title: "The orbit in SUE’s skull",
    caption: "The eye socket is a bony opening behind the snout. The eyeball itself is soft tissue. Its position and possible field of view are inferred from skull anatomy.",
  },
  Neck: {
    specimen: "Tufts–Love Rex · Burke Museum",
    artist: "Joe Mabel",
    source: "https://commons.wikimedia.org/wiki/File:Cervical_vertebra_of_a_Tyrannosaurus_-_Burke_Museum.jpg",
    license: "CC BY-SA 3.0",
    licenseVersion: "3.0",
    asset: "fossils/neck.webp",
    width: 760,
    height: 507,
    edit: "Resized",
    title: "A fossil neck vertebra",
    caption: "The large rounded joint surface faces the camera. The projections above and to the sides show where neighboring structures connected.",
  },
  Forelimbs: {
    ...sue,
    asset: "fossils/forelimbs.webp", width: 225, height: 230, edit: "Cropped",
    title: "Forelimb region of SUE’s mount",
    caption: "The short, clawed forelimb sits below the shoulder toward the lower left. Green highlights indicate original fossil material in the mount.",
  },
  Hindlimbs: {
    ...sue,
    asset: "fossils/hindlimbs.webp", width: 360, height: 362, edit: "Cropped",
    title: "SUE’s hindlimb bones",
    caption: "The femur descends from the hip into the knee near the center of the photograph. Green highlights indicate original fossil material in the mount.",
  },
  Torso: {
    ...sue,
    asset: "fossils/torso.webp", width: 435, height: 160, edit: "Cropped",
    title: "SUE’s rib cage",
    caption: "The long curved ribs descend from the backbone. Green highlights indicate original fossil material in the mount.",
  },
  Tail: {
    ...sue,
    asset: "fossils/tail.webp", width: 319, height: 137, edit: "Cropped",
    title: "SUE’s tail vertebrae",
    caption: "The linked tail vertebrae taper toward the tip. Green highlights indicate original fossil material in the mount.",
  },
  Skeleton: {
    ...sue,
    asset: "fossils/skeleton.webp", width: 760, height: 348, edit: "Resized",
    title: "Original bones in SUE’s mounted skeleton",
    caption: "Green highlights identify the original fossil material in this mount. The original skull is displayed separately at the Field Museum.",
  },
};

export const skullDetails = {
  Skull: { file: "skull", width: 377, height: 263, x: 55, y: 22, structure: "Eye socket (orbit)" },
  Jaws: { file: "jaw", width: 338, height: 128, x: 38, y: 76, structure: "Lower jaw (mandible)" },
  Teeth: { file: "teeth", width: 155, height: 95, x: 40, y: 78, structure: "Exposed tooth crown" },
};
