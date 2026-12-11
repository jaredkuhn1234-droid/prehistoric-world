import { skeletonRegions } from "./trex-replica.js?v=0.21.3";
import { fossilExamples, skullDetails } from "./trex-fossils.js?v=0.10.0";
import { hatcherTour } from "./hatcher.js?v=0.10.3";

export const tours = {
  rex: {
    file: "trex-replica.glb",
    alt: "Interactive scan of the full-size Tyrannosaurus rex skeletal replica at Knuthenborg Safaripark.",
    yaw: 315,
    exposure: 1.55,
    pitch: 82,
    frameRatio: 100,
    overviewEvidence: "Skeleton",
    photos: fossilExamples,
    regions: skeletonRegions,
    aliases: { "Rib cage": "Torso" },
    skullOptions: ["Skull", "Jaws", "Teeth", "Eyes"],
    skullDetails,
  },
  hatcher: hatcherTour,
};
