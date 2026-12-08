import { skeletonRegions } from "./amnh-5027.js?v=0.9.2";
import { fossilExamples, skullDetails } from "./trex-fossils.js?v=0.10.0";
import { hatcherTour } from "./hatcher.js?v=0.10.3";

export const tours = {
  rex: {
    file: "amnh-5027.glb",
    alt: "Interactive scan of the full mounted T. rex skeleton AMNH 5027.",
    yaw: 180,
    pitch: 81,
    frameRatio: 124,
    overviewEvidence: "Skeleton",
    photos: fossilExamples,
    regions: skeletonRegions,
    aliases: { "Rib cage": "Torso" },
    skullOptions: ["Skull", "Jaws", "Teeth", "Eyes"],
    skullDetails,
  },
  hatcher: hatcherTour,
};
