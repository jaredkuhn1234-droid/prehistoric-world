const amnh = ["American Museum of Natural History", "https://www.amnh.org/dinosaurs/tyrannosaurus-rex"];
const sue = ["Field Museum · SUE", "https://www.fieldmuseum.org/blog/sue-t-rex"];
const scotty = ["Persons et al. · Scotty", "https://doi.org/10.1002/ar.24118"];
const bite = ["Gignac & Erickson · Bone fragmentation", "https://doi.org/10.1038/s41598-017-02161-w"];
const motion = ["Sellers et al. · Running mechanics", "https://doi.org/10.7717/peerj.3420"];
const tail = ["Persons and Currie · Tail musculature", "https://doi.org/10.1002/ar.21290"];
const healedBite = "https://pmc.ncbi.nlm.nih.gov/articles/PMC3732924/";

export const anatomy = [
  ["Skull", 11.3, 26, "Fossil evidence", "Preserved adult skulls show a deep shape and openings behind the eyes. Biomechanical studies model how the skull handled large forces during feeding.", bite],
  ["Jaws", 9, 35, "Biomechanical estimate", "Muscle reconstructions and models estimate the forces the jaws could generate. Tooth marks and fragmented bone independently record what tyrannosaurs did while feeding.", bite],
  ["Teeth", 3.1, 35, "Fossil evidence", "Thick, serrated teeth punctured flesh and could damage bone. Preserved bite traces and bone fragments in fossil dung help reconstruct feeding.", bite],
  ["Eyes", 7.6, 18, "Anatomical inference", "Forward-facing eye sockets allowed overlapping fields of view. Visual performance is inferred from skull geometry, and eye color remains unknown.", ["Stevens · Binocular vision", "https://doi.org/10.1671/0272-4634(2006)26%5B321:BVITD%5D2.0.CO;2"]],
  ["Neck", 16.7, 22, "Anatomical inference", "Neck vertebrae and muscle attachment surfaces help reconstruct how the head was supported and moved. The precise muscle dimensions are inferred.", amnh],
  ["Forelimbs", 24.5, 52, "Function unresolved", "The short arms bore two functional fingers. Bone and joints constrain the movements available to the animal, while specific uses during life remain debated.", amnh],
  ["Hindlimbs", 48.5, 67, "Biomechanical estimate", "The hindlimbs supported the animal’s weight. A stress-constrained simulation found that true running in a large adult could impose excessive skeletal loads. Maximum speed remains model dependent.", motion],
  ["Torso", 30.5, 37, "Fossil evidence", "Ribs and belly ribs help constrain the shape of the trunk. Reconstructing the soft tissue around the skeleton is a major source of uncertainty in mass estimates.", scotty],
  ["Tail", 68, 28, "Anatomical inference", "A long tail helped balance the animal. Attachment sites on tail vertebrae and the femur inform reconstructions of muscles that pulled the hindlimb backward.", tail],
  ["Skeleton", 42, 19, "Fossil evidence", "SUE preserves much of one individual’s skeleton. Select Skeleton to see the reconstruction from above. It shows the breadth of the skull and rib cage and how the tail narrows behind the hips.", sue],
];

export const localities = [
  { place: "Eastern Montana, USA", short: "Type specimen", specimen: "Type specimen · CM 9380", formation: "Hell Creek Formation", point: [-106.4, 47.4], detail: "Barnum Brown collected the type specimen in 1902. Henry Fairfield Osborn used it when naming Tyrannosaurus rex in 1905. The Carnegie Museum of Natural History holds the fossil.", source: ["Carnegie Museum · Type specimen", "https://carnegiemnh.org/tyrannosaurus-rex/"] },
  { place: "Northwestern South Dakota, USA", short: "SUE", specimen: "SUE · FMNH PR 2081", formation: "Hell Creek Formation", point: [-102.0, 45.0], detail: "Sue Hendrickson discovered the skeleton near Faith in 1990. It is now held at the Field Museum in Chicago.", source: sue },
  { place: "Southwestern Saskatchewan, Canada", short: "Scotty", specimen: "Scotty · RSM P2523.8", formation: "Frenchman Formation", point: [-108.9, 49.6], detail: "Found in the Frenchman River Valley in 1991, Scotty is among the largest described T. rex individuals by estimated mass.", source: scotty },
  {
    place: "Big Dry Creek region, Montana, USA",
    short: "AMNH 5027",
    specimen: "AMNH 5027",
    formation: "Hell Creek Formation",
    point: [-106.6, 47.3],
    offset: [-9, 7],
    detail: "Barnum Brown collected this skeleton near Big Dry Creek in 1908. Its mount is on display at the American Museum of Natural History in New York. This site’s 3D tour uses a scan of the replica displayed at Knuthenborg Safaripark in Denmark.",
    source: ["American Museum of Natural History · Mounted specimen", "https://www.amnh.org/exhibitions/permanent/saurischian-dinosaurs/tyrannosaurus-rex"],
  },
  {
    place: "Fort Peck Reservoir region, Montana, USA",
    short: "Wankel rex",
    specimen: "Wankel rex · MOR 555",
    formation: "Hell Creek Formation",
    point: [-106.4, 47.9],
    offset: [9, -8],
    detail: "Kathy Wankel found the first bone near Fort Peck Reservoir in 1988. The skeleton is displayed as the Nation’s T. rex at the Smithsonian.",
    source: ["Smithsonian · Nation’s T. rex", "https://naturalhistory.si.edu/explore/dinosaurs-fossils/nations-t-rex"],
  },
  {
    key: "healed-bite",
    place: "Harding County, South Dakota, USA",
    short: "Healed bite",
    specimen: "Healed hadrosaur tail · PBMNH.P.09.039",
    formation: "Hell Creek Formation",
    point: [-103.5, 45.6],
    offset: [9, 14],
    detail: "A T. rex tooth lodged between two tail vertebrae of a hadrosaur. The animal survived long enough for bone to grow around the tooth. The marker points to the county region.",
    source: ["DePalma and colleagues · Specimen and CT study", healedBite],
    related: ["Investigate the healed bite", "#bite-that-healed"],
  },
];

export const research = [
  ["Evolutionary history", "T. rex was one of the last and largest tyrannosauroids. Earlier members of that wider group include smaller-bodied animals. The large-bodied tyrannosaurids were a later branch.", ["Brusatte & Carr · Tyrannosauroid evolution", "https://doi.org/10.1038/srep20252"]],
  ["Growth and lifespan", "Growth rings in fossil bones provide age estimates. One study estimated that SUE died at about 28 years old. That is an estimate for an individual. The species’ maximum lifespan remains unknown.", ["Erickson et al. · Growth and life history", "https://doi.org/10.1038/nature02699"]],
  ["A living prey animal", "A tyrannosaur tooth lodged in a healed hadrosaur tail injury records an encounter that the prey survived. This supports active predation. T. rex could also have scavenged when opportunities arose.", ["DePalma et al. · Direct evidence of predation", healedBite]],
  ["Reproduction", "Researchers identified tissue consistent with medullary bone in MOR 1125. In living birds this tissue serves as a calcium reservoir for eggshell formation. Clutch size and nesting behavior in T. rex remain unresolved.", ["Schweitzer et al. · Medullary bone", "https://doi.org/10.1126/science.1112158"]],
  ["Mass estimates", "A limb-bone scaling study estimated Scotty’s mass at roughly 8.9 metric tonnes. The result depends on the specimen and estimation method.", scotty],
  ["Extinction", "T. rex disappears from the fossil record at the end of the Cretaceous, about 66 million years ago. A global review links the Chicxulub impact to the end-Cretaceous mass extinction.", ["Schulte et al. · Chicxulub impact", "https://doi.org/10.1126/science.1177265"]],
];
