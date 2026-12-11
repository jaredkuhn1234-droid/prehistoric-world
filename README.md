# Prehistoric World

An independent digital museum of prehistoric life, hosted on GitHub Pages. The collection features *Tyrannosaurus rex*, *Triceratops horridus*, and *Mosasaurus*. The site uses static HTML, CSS and JavaScript with no paid services.

## Local development

Run `python3 -m http.server 3000` from the repository root and open http://localhost:3000/. An HTTP server is required for the browser’s JavaScript modules.

The catalog lives in `data/creatures.js`. T. rex anatomy and localities live in `data/trex-exhibit.js`, with part-specific fossil examples in `data/trex-fossils.js`. The Triceratops and Mosasaurus localities live in `triceratops.js` and `marine-atlas.js`. All three use `specimen-map.js` for map controls. The land exhibits share `skeleton-tour.js` for the full-screen tour and `fossil-evidence.js` for evidence captions and credits.

## Browser checks

With Playwright and Chromium available, run `node scripts/smoke.cjs` against the local server. Set `CHROMIUM_PATH` to use system Chromium, `EXHIBIT_URL` for another server and `EXHIBIT_SCREENSHOTS` to an existing directory to save screenshots. Outside environments that provide Playwright, install it locally with `npm install --no-save --no-package-lock playwright` and run `npx playwright install chromium`.

## Artwork and data

The public [credits and reuse page](credits.html) records source items, adaptations, and license versions. Keep its credits and the relevant exhibit caption current when an asset changes. Third-party licenses apply to their respective materials.

- The entrance uses original generated art. It depicts a speculative floodplain scene and life reconstruction. Desktop and mobile WebP files are served locally.
- The anatomy plate uses side and top views of [Scott A. Hartman’s skeletal reconstruction of SUE](https://commons.wikimedia.org/wiki/File:Tyrannosaurus_Sue_skeletal_reconstruction.png), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The local WebP views and labeled skull, jaw and teeth close-ups are cropped and omit the original panel labels and scale bar. The [photo of SUE’s original skull by Rklawton](https://commons.wikimedia.org/wiki/File:Sues_original_head.jpg) is resized and distributed under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). The black scale silhouette is the SUE (FMNH PR 2081) outline isolated, cropped and recolored from [Tyrannosaurus specimens by KoprX](https://commons.wikimedia.org/wiki/File:Tyrannosaurus_specimens.svg) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The chart uses 50 SVG units per metre, with a 12 m animal and 1.75 m person on the same baseline. Both are reference sizes.
- The modern locator uses public-domain [Natural Earth data](https://www.naturalearthdata.com/about/terms-of-use/). Rebuild it with `python3 scripts/build-map.py COUNTRIES.geojson BOUNDARY_LINES.geojson` using the 110m admin-0 countries and 50m admin-1 boundary lines from [Natural Earth Vector](https://github.com/nvkelso/natural-earth-vector). Markers represent selected fossil discovery regions. No inferred range polygon is displayed.
- Exhibit claims link to museum accounts and research papers. Label estimates and anatomical inferences wherever they appear. Cite a documented specimen before adding a fossil marker.

## Roadmap

1. **Flagship refinement.** Review artwork and schematic anatomy with a paleontologist or museum educator. Add specimen photographs and close-up plates, and complete coverage of evolutionary relationships, habitat, behavior and contemporary species.
2. **Geography.** Expand the specimen inventory from published locality data and add a separately labeled inferred distribution only where supported. Evaluate licensed paleogeographic reconstructions for a modern/ancient switch.
3. **Collection.** Add reusable species pages and richer search, filters and comparisons once the flagship template is ready.
4. **Optional exhibits.** Prototype local 3D models and opt-in environmental audio within the static-hosting and performance budget.

### Publishing and funding

- Keep the educational exhibits freely accessible on GitHub Pages. When adding an exhibit, update `sitemap.xml` and give the page a unique title, description, canonical URL, and social preview. Store social images in `assets/share/` as 1200 × 630 JPEGs and describe them in the image metadata. Run `node scripts/release-discovery-smoke.cjs` against the local or public site.
- An optional supporter link is a first funding option to evaluate. Confirm the intended setup fits [GitHub Pages’ usage limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) and the payment provider’s terms before publishing a link. If the project grows into a storefront or online business, move that operation to hosting that permits it and keep the museum available.
- Check the public [credits and reuse page](credits.html) before using third-party assets in commercial material. Keep the source, attribution, and license with each reused item or adaptation. Any sponsorship would get a clear visitor-facing disclosure.
- On iPhone VoiceOver, check the guided tour stops and audio controls, the evidence tabs, and whether the 3D exhibit announces its title and returns focus to its opener when closed. Include the keyboard-accessible region list and the static evidence fallback. Browser accessibility-tree and automated checks cover part of this pass.

## Interactive fossil model

The right tibia of “Peter” (Peter_014) is a digital scan by Palaeo3D, archived at [Zenodo](https://doi.org/10.5281/zenodo.10368232) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The site hosts a simplified GLB and a still rendered from that same mesh. The original scan is available in the source archive. The web mesh preserves the original scale and vertex colors with reduced geometric detail.

The web mesh was produced with gltfpack 1.3 using `gltfpack -i SOURCE.glb -o assets/models/peter-tibia.glb -si 0.008 -sp -se 0.003`. Recheck the three surface coordinates in `data/peter-tibia.js` if the mesh or its orientation changes.

The locally bundled [model-viewer 4.0.0](https://github.com/google/model-viewer/releases/tag/v4.0.0), its license, and bundled dependency notices are in `assets/vendor`. The module and GLB load only when a visitor chooses to open the model. With the local server running, `node scripts/fossil-viewer-smoke.cjs` exercises the 3D interactions and the fallback using Chromium.

### Full skeleton tour

Each species page opens its own full-screen exhibit. The model, selectable regions, and anatomy notes stay together while the camera moves. Close the exhibit or press Escape to return to the page.

The T. rex tour uses [Rigsters’s scan of the skeletal replica at Knuthenborg Safaripark](https://sketchfab.com/3d-models/tyrannosaurus-rex-skeleton-77e21c4e5d65468bbe11780ae0557b95) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The source GLB is archived in [Objaverse](https://huggingface.co/datasets/allenai/objaverse/blob/main/glbs/000-033/77e21c4e5d65468bbe11780ae0557b95.glb). The web mesh uses `gltfpack -i SOURCE.glb -o assets/models/trex-replica.glb -tw -tl 1800 -tq 9 -si 0.72`. Recheck the surface positions in `data/trex-replica.js` if the mesh changes.

Hatcher (USNM PAL500000) is [the Smithsonian’s scan of its composite Triceratops horridus mount](https://3d.si.edu/object/3d/triceratops-horridus-marsh-1889:d8c623be-4ebc-11ea-b77f-2e728ce88125), released [CC0](https://creativecommons.org/publicdomain/zero/1.0/). The mount uses casts and 3D prints based on bones from several individuals. The poster and tail close-up come from the same web mesh. To reproduce the web mesh from the Smithsonian’s 150k GLB, run `gltfpack -i SOURCE.glb -o assets/models/hatcher.glb -tw -tl 1600 -tq 8`. Recheck the surface positions and normals in `data/hatcher.js` with a raycast from the whole-mount view if the mesh changes. The frill evidence image is [panel c of D’Anastasio et al.’s research figure](https://commons.wikimedia.org/wiki/File:Injured_Triceratops.jpg), cropped and distributed under CC BY-SA 4.0.

The rib, humerus and femur photographs are [from de Rooij et al. (2024)](https://doi.org/10.1016/j.cretres.2023.105738) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). They are cropped and resized from figure 1B and supplementary figures S3 and S4 respectively, with research annotations preserved. Their Naturalis IDs are listed in `data/hatcher.js`.

Run `node scripts/skeleton-tour-smoke.cjs` against the local server to test camera moves, touch hotspots, reduced motion, the static fallback and Triceratops fossil evidence.

### Guided skeleton tour

The T. rex page pairs the replica scan with six scroll stops and SUE fossil photographs. The inline stage follows the current stop. Visitors can rotate freely, then resume the guided camera at the stop they are reading. The scan loads when a visitor starts the guided 3D tour. Reduced motion uses camera cuts, and a failed model load keeps the still views and specimen evidence available.

The still views in `assets/models/rex-guide-*.webp` and the replica poster were rendered from the same optimized web mesh and use its CC BY 4.0 license. Evidence reuses the specimen and photo credits in `data/trex-fossils.js`.

Triceratops uses the same viewer with Hatcher’s eight stops and specimen evidence. Its still images (`assets/models/hatcher-guide-*.webp`) are rendered from the Smithsonian’s CC0 model using the poses in `data/hatcher.js`. Both viewers share the tour catalog in `data/skeleton-tours.js`. The Big John case study connects the frill stop to its South Dakota record on the specimen map.

Run `node scripts/guided-tour-smoke.cjs` with the local server running to check scroll navigation, manual camera controls, phone layouts, loading fallback, and the linked Triceratops evidence.

The narrated tour starts when visitors enter the guided section. The browser decides whether sound may start on entry. If it blocks sound, the camera follows the same timing silently until the visitor selects **Unmute**. **Stop tour** ends automatic playback for the current visit. Visitors can choose another stop or take over the camera. Reduced-motion mode uses camera cuts.

Each tour uses one continuous MP3 generated offline with the [Kokoro v1 model](https://huggingface.co/hexgrad/Kokoro-82M) and its synthetic `af_heart` voice. The cue sheet in `data/tour-cues.js` moves the camera before the narration at each stop. Each recording reads the heading and paragraph visible in the exhibit. To regenerate the audio and cues together, run `python3 scripts/render-narration.py /path/to/kokoro-v1.0.int8.onnx /path/to/voices-v1.0.bin` with `kokoro-onnx` and FFmpeg installed. The static host should support HTTP byte ranges for seeking within the narration.

Run `node scripts/narrated-tour-smoke.cjs` against the local server to check audio and camera handoffs on desktop and phones.

### Cretaceous collection and atlas

- The Hell Creek field exhibit uses the same four interactive landmarks on both species pages. The scene is an original speculative reconstruction. Each landmark cites a published study and identifies the fossil photograph separately.
- The leaf photograph is [Liriodendrites bradacii (HC166) by TyRex Paleobotany](https://commons.wikimedia.org/wiki/File:Liriodendrites_bradacii_(HC166).jpg), resized under CC BY-SA 4.0. The turtle shell photograph is [from Figure 2 of Joyce and Lyson](https://pmc.ncbi.nlm.nih.gov/articles/PMC5733369/#fig-2), cropped to the photographs and reused under CC BY 4.0. SUE's skull and the isolated T. rex tooth reuse the existing credited anatomy photographs.
- Run `node scripts/field-exhibit-smoke.cjs` against the local server to check the landmarks, evidence, and expandable research on phones and desktop.

- **The Bite That Healed** links the skull tour and Hell Creek bite trace to a selectable cutaway of the healed hadrosaur tail PBMNH.P.09.039. The original schematic illustrates the relative positions described by [DePalma and colleagues](https://doi.org/10.1073/pnas.1216534110). It links to the published photographs and CT scans. The atlas marker uses an approximate location in Harding County, South Dakota. Run `node scripts/fossil-case-smoke.cjs` to check the exhibit and its links at desktop and phone widths.
- The collection links to the T. rex and Triceratops exhibits defined in `data/creatures.js`. The scale chart uses 50 SVG units per metre for both animals and the human reference.
- The Triceratops page uses original generated entrance artwork, licensed fossil photographs, and a public-domain outline adapted from Slate Weasel. Its map pins use the precision published by each institution, ranging from country subdivision to county. The exhibit credits the original sources.
- The fossil atlas uses modern regional markers with published specimen references. The optional rock layer is a generalized crop of the [USGS State Geologic Map Compilation](https://doi.org/10.5066/F7WH2N65), restricted to units named exactly Hell Creek Formation or Lance Formation. Rebuild it with the countries, borders, and SGMC GeoJSON files as the three arguments to `scripts/build-map.py`.
- The Late Cretaceous views use regional crops of `Data/png_equirect/equirectangular_80.png` and `equirectangular_70.png` from [Kocsis and Scotese’s PaleoCoastlines v7.1](https://doi.org/10.5281/zenodo.4297693) under CC BY 4.0. Both use the same crop (1200 × 792 at +650+135) so the reconstructions can be compared.
- Anatomy and the 3D tour share fossil photo metadata and attribution in `data/trex-fossils.js` and `fossil-evidence.js`. The 3D scan is the Rigsters replica from Knuthenborg Safaripark. AMNH 5027 is a separate fossil mount in New York. Each evidence caption identifies its own specimen.

### Growing Up T. rex

The growth exhibit in Life History compares femoral circumference for TCMI 2003.66.1 and FMNH PR 2081 using Zanno and Napoli’s [Supplementary Information, section SI.5.b](https://doi.org/10.1038/s41586-025-09801-6). The comparison uses a shared 0–60 cm scale. SUE’s age is a published estimate. The TCMI specimen’s preserved growth cycles provide a lower bound.

The three microscope views use [figure 3 from Woodward, Myhrvold and Horner (2026)](https://pmc.ncbi.nlm.nih.gov/articles/PMC12811967/#fig-3), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The site crops the original figure into its three panels in CSS, retaining the arrows and scale bars. Run `node scripts/fossil-growth-smoke.cjs` to verify the scale, interactions and evidence links.

### Visitor navigation

Both exhibit pages use the same chapter navigation. On narrow screens, the **Chapters** button opens a list and displays the current chapter when closed. Each chapter offers a next stop. Add new chapters to the page’s chapter navigation in reading order and use `data-next-label` on a destination link to describe what visitors will find. Run `node scripts/chapter-navigation-smoke.cjs` for touch, keyboard and desktop checks.

### Standard for new species exhibits

Use the T. rex and Triceratops pages as references for a sourced account of classification, anatomy, size, feeding, habitat, growth, fossil discoveries and open scientific questions. Distinguish photographs of fossils from reconstructions, estimates and hypotheses. Where a documented, reusable 3D model exists, give it anatomy stops paired with specimen evidence and a labeled static fallback. Test the page and interactive features at desktop and phone widths.

Use the [source review](docs/science-review.md) to track support for claims and identify the original figures, measurements, specimen records, and scope of each comparison.

## Exhibit ambience

The **Sound** controls opt into a local looping recording. The preference follows visitors between pages in the current tab, and the control offers a resume action when a browser requires a fresh gesture. A Web Audio gain ramp fades the sound at animated page transitions and while the narrated land tour is audible. The recordings are modern soundscapes for atmosphere.

- Jungle uses [Amada44’s Phuket rainforest recording](https://commons.wikimedia.org/wiki/File:Jungle_Sound_Thailand_Phuket.flac) under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), trimmed, level-adjusted and crossfaded into a loop.
- Ocean uses [Luftrum’s Røsnæs surf recording](https://commons.wikimedia.org/wiki/File:Oceanwavescrushing.ogg) under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), filtered for a muffled underwater sound, level-adjusted and crossfaded into a loop.
- The wave surface texture is cropped from the site’s original underwater entrance artwork.

Run `node scripts/ambience-smoke.cjs` to verify playback, sound changes between exhibits, and the browser activation fallback.

## Land and marine exhibits

The entrance links to the T. rex and Triceratops exhibits and opens the existing shared scale comparison. The **Marine exhibits** link leads to `mosasaurus.html`, which links back to the land exhibits. The catalog search includes Mosasaurus. Links tagged with `data-exhibit-environment="marine"` use the wave transition when entering a marine page. Marine pages use the same attribute on the body so their outgoing exhibit links lower the wave when landing. Reduced motion and the page’s **Pause motion** control skip the animation. Run `node scripts/species-wave-smoke.cjs` to verify navigation and motion preferences.

Big John’s investigation pairs the existing opening photograph with [D’Anastasio et al., Figure 3b](https://www.nature.com/articles/s41598-022-08033-2/figures/3), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The site displays panel b of the resized composite, with its arrows and scale bar. The intact comparison uses [Chris Woodrich’s photograph of a Royal Tyrrell Museum skull cast](https://commons.wikimedia.org/wiki/File:Triceratops_horridus_(TMP_1982.006.0001,_skull),_Royal_Tyrrell_Museum,_Drumheller,_Alberta,_2025-07-13.jpg), resized under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The exhibit distinguishes the healing evidence from the proposed horn strike.

The marine entrance is an original speculative reconstruction. The rotatable crown is an original teaching model based on descriptions in [Street and Caldwell](https://doi.org/10.1017/S0016756816000236). Its procedural enamel finish is illustrative. Run `blender -b --python scripts/build-mosasaurus-crown.py` to rebuild the mesh and texture and recheck the hotspots in `marine-tooth.js`. Ghedoghedo’s [jaw photograph](https://commons.wikimedia.org/wiki/File:Mosasaurus_hoffmannii_-_jaw.jpg) is resized under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). The [historic Maastricht engraving](https://commons.wikimedia.org/wiki/File:Mosasaurus_Paris_-_Faujas_de_Saint-Fond.png) is in the public domain.

The marine atlas plots documented fossil regions and uses an inset for Belgium and the Netherlands. Rebuild it with `python3 scripts/build-marine-map.py COUNTRIES_110M.geojson COUNTRIES_50M.geojson` using [Natural Earth Vector](https://github.com/nvkelso/natural-earth-vector) admin-0 data. The marine comparison uses the same pixel scale for both animals and the 1.75 m human reference. The Mosasaurus silhouette is adapted from the shorter reconstruction in [Slate Weasel’s MosaScale](https://commons.wikimedia.org/wiki/File:MosaScale.svg) under CC0 1.0. The length discussion cites estimates separately from the artwork.

Run `node scripts/land-and-sea-smoke.cjs` against the local server to test the exhibit entrance, both directions of the land and marine links, the frill evidence and map handoff, and the local tooth viewer at desktop and phone widths.

### Land & Sea habitat exhibit

`land-and-sea.html` compares the Hell Creek floodplain with the shallow sea of the Maastricht region. Open `#land` or `#sea` directly. Both habitat descriptions and fossils remain available without JavaScript. The enhanced switch reuses the wave texture and respects reduced motion. When sound is enabled, the exhibit fades between the two existing tracks and pauses the previous recording.

The scene images are original speculative reconstructions. The Hell Creek fossil leaf reuses the credited field-exhibit photo. The original sea urchin diagram illustrates two punctures described by [Stijn Goolaerts](https://doi.org/10.20341/gb.2025.011). Their outlines and spacing are schematic. The article remains the source for the published images and evidence.

Run `node scripts/habitat-exhibit-smoke.cjs` to check the entrance, switch, fossil evidence, history, ambience and no-JavaScript fallback.

### Mosasaurus fossil investigation

The marine investigation pairs an original tooth reconstruction, a documented fossil jaw photograph, and an original diagram of two published fossil punctures. Follow Tooth, Jaw, and Bite marks to the conclusion check. Feedback explains how healing and tooth shape answer different questions. The published conclusion is also readable without JavaScript. The teaching crown loads on request. Its two hotspots use positions sampled from that mesh, with matching feature notes on the static preview.

Run `node scripts/marine-investigation-smoke.cjs` to check the tabs, evidence, model hotspots, photograph enlargement, conclusion feedback, and fallback.

The Jaw view includes an original schematic of the front upper jaw informed by [Street and Caldwell](https://doi.org/10.1017/S0016756816000236) and [Goolaerts’s comparison of the front premaxillary pair with punctures S1 and S2](https://doi.org/10.20341/gb.2025.011). Tooth spacing in the diagram is illustrative. The comparison link uses the Bite marks fragment and works as a normal anchor when JavaScript is unavailable.
