# Wonder Atlas

[Open the app](https://phelineg.github.io/wonder-atlas/)

Explore elements, volcanoes, dinosaurs, the solar system, weather and life cycles in English, French and Swedish. On iPad, open the app in Safari and choose Share → Add to Home Screen. Let the first visit finish loading online to enable offline use.

## Offline narration

The app includes 700 recordings made with ElevenLabs. Gideon reads English, Justin Dore reads French and Bengt reads Swedish. The three audio bundles total about 68 MB. Open the app online before using it offline. If you have an older installed copy, let the update download and then close and reopen the app. A device voice can read a missing clip.

Playback needs no API key. See the [recording instructions](tools/README.md) to update narration. Run `node tests/audio-release.cjs` with Chrome and playwright-core installed to check the packaged audio and offline playback. The test also accepts a deployed URL as its first argument.

## Development

Serve `docs/` with a local HTTP server. No build step is needed. GitHub Pages publishes the contents of `docs/` from the `main` branch. Update the version in `docs/worker.js` when changing the files.

## Science references

The short reading prompts are original summaries. For more detail see the [Royal Society of Chemistry periodic table](https://periodic-table.rsc.org/), [Swedish element list](https://periodiskasystemet.nu/grundamnen), [French element list](https://fr.wikipedia.org/wiki/Tableau_p%C3%A9riodique_des_%C3%A9l%C3%A9ments), [PubChem](https://pubchem.ncbi.nlm.nih.gov/periodic-table/), [Natural History Museum Dino Directory](https://www.nhm.ac.uk/discover/dino-directory.html) and [USGS volcano explanations](https://www.usgs.gov/faqs/how-do-volcanoes-erupt). Dinosaur lengths are estimates. Colours and landscapes are reconstructions. The volcano shows one possible eruption in a simplified cone. Hazard icons highlight selected properties of pure substances and do not provide handling guidance.

## Solar System, Weather and Life Cycles

The new sections use 37 photographs, scientific composites and observation images. The [image register](docs/credits.js) supplies the in-app photo credits, source titles, authors and individual licences. Open any enlarged photograph or the photo credits at the bottom of a section for links to the source files and terms. Files are resized and converted to WebP for offline use. The water cycle uses an animated teaching model over Krzysztof Golik’s Lake Tekapo photograph.

- [NASA Solar System overview](https://science.nasa.gov/learn/basics-of-space-flight/chapter1-2/) and [planetary ratios](https://nssdc.gsfc.nasa.gov/planetary/factsheet/planet_table_ratio.html) inform the planet comparisons. The comparison uses approximate equatorial diameter, compensating for photo margins and excluding rings. Distances and thumbnail sizes are illustrative. The Sun is an ultraviolet observation shown in false colour.
- Weather explanations draw on the [USGS water cycle](https://water.usgs.gov/edu/watercycle-kids-adv.html), [National Weather Service lightning science](https://www.weather.gov/safety/lightning-science-overview) and [Met Office fog guide](https://weather.metoffice.gov.uk/learn-about/weather/types-of-weather/fog).
- Life cycle sequences show different individuals at successive stages. See [National Park Service monarchs](https://home.nps.gov/articles/000/monarch-butterfly-featured-creature.htm), [Natural History Museum frog development](https://www.nhm.ac.uk/discover/frogspawn-tadpoles-and-froglets.html), [Exploratorium chicken development](https://www.exploratorium.edu/exhibits/live-chicken-embryos) and [Clemson Extension sunflowers](https://hgic.clemson.edu/lets-grow-sunflowers/).

Run `node tests/atlas.cjs` with playwright-core and Chrome installed. Pass a deployed URL as the first argument and optionally `webkit` as the second argument. Tests load the site, disconnect the browser from the network and exercise all six sections.

## Elements, volcanoes and dinosaurs

The 17 illustrated elements use photographs of familiar objects, materials or scientific observations. The cover is a bismuth crystal photographed by [Chad Ajamian](https://commons.wikimedia.org/wiki/File:Rainbow_Bismuth_%28198159087%29.jpeg). The volcano gallery shows seven real landscapes and eruption details. The interactive cross-section is a schematic drawing. It illustrates the underground features that are hidden in a photograph.

The dinosaur plates pair nine life reconstructions with photographs of museum displays or skull casts. The illustrations are interpretations based on fossil evidence. Colours are conjectural. The skeletons can include casts, reconstructed parts and material from other specimens. See the [complete image register](docs/credits.js) for the corresponding creators, filenames and reuse terms. The cover shows the Los Angeles Natural History Museum display photographed by Matthew Dillon.

The globe mark, controls and geological section are original SVG drawings. The local Source Serif 4 and Source Sans 3 fonts include their SIL Open Font Licences in the art directory.
