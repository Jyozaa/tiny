# Design notes before implementation

The [store overview](https://store.steampowered.com/app/2198150/Tiny_Glade/), [studio site](https://pouncelight.games/tiny-glade/), [interview](https://80.lv/articles/exclusive-tiny-glade-developers-discuss-bevy-proceduralism-publishers-cozy-games) and [engineering notes](https://pouncelight.games/tiny-glade/info/) suggest starting with a responsive construction operation and keeping intent independent of render detail. Here a cottage should imply a facade rhythm, beam spacing and a ridge. A neighbour can invalidate the visible bays. Keep those rules local to a parcel. One drag is one reversible transaction.

The [guides](https://steamcommunity.com/app/2198150/guides/), [discussion topics](https://steamcommunity.com/app/2198150/discussions/), [courtyard and decor posts](https://www.reddit.com/r/TinyGlades/) and [update notes](https://store.steampowered.com/news/app/2198150/view/525336841073722747) inform interaction priorities. Expose rotation even for circular buildings, keep a discoverable control key, automate small details, allow revision and offer lower rendering cost.

The [GPC talk](https://www.youtube.com/watch?v=jusWW2pPnA0) ([transcript](https://youtube2text.diguardia.org/v/rendering-tiny-glades-with-entirely-too-much-ray-marching-jusWW2pPnA0)) and [Digital Foundry analysis](https://www.youtube.com/watch?v=cvswAg5Lrtw) emphasize lighting, depth and throughput. Video access was limited to indexed descriptions, coverage and available transcript excerpts. Budget for stable shadows, warm bounce, distance haze, foliage batching and limited pixel density in WebGL. Measure on hardware before adding post processing.

[Three instancing](https://threejs.org/docs/pages/InstancedMesh.html) suits repeated geometry. Prefer indexed batches for mixed shapes with different colours. [Earcut](https://github.com/mapbox/earcut) expects clean rings. Avoid fragile freehand polygon triangulation with distance fields for terrain strokes and sampled splines for rails. Reviewed [Kenney Nature Kit](https://kenney.nl/assets/nature-kit) as a CC0 option. Generate the trees and buildings here to keep the palette, dimensions and wind consistent.

## First-pass visual system

Full bleed sunlit meadow with a central russet manor, slate tower, curving path, right pond, sheep and blossom flanks. No overlay wash. Warm ivory #fff5dc surfaces, pine #173d22 ink, sage #c0cf96 selection, soft brown shadow. Book serif title and Focus, readable humanist controls. Round 48px utility buttons with 2px line glyphs. Compact menu and world name at top left, sunlight, sound and hourglass Focus at right. Eight slot centered illustrated dock with pointer and separator, undo pair and help at lower corners. Move corner tools above dock on narrow screens. Hide construction UI in focus. Only world name and Focus visible as initial text.

## Second pass, before changing the renderer

Reviewed 58be878, including its saved screenshots, then ran the same production game through a recorded sequence with captured Web Audio. At 3–8 seconds rapid slider changes leave two superimposed shells. The hill appears only on release. At 18–20 seconds the camera sweeps through foliage. Several tools emit the same three knocks over a continuous, conspicuous hiss.

No local Tiny Glade copy was available on macOS. Revisited the links above. Sampled five embedded public [gameplay demonstrations](https://store.steampowered.com/app/2198150/Tiny_Glade/) as timed sequences, including [volume placement and roof manipulation](https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2198150/extras/0ede9fe8c9e85808bbaa71c745648f57.mp4), [changes to a hillside](https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2198150/extras/4ea47d0500dec48ebd98e6879f028658.mp4) and [changes under a facade](https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2198150/extras/593176b1e4efdcf2f039178c30d2d67f.mp4). The volume stays spatially anchored during rapid changes. Support and access adapt with it. Keep these principles while using independent controls and geometry. YouTube access remains limited, so the visual study uses Steam clips.

- [Shape grammar](https://course.khoury.northeastern.edu/cs5150f13/readings/muller_buildings.pdf) suggests hierarchical component addresses. Keep a bay's trim stable across changes to other bays. Classify intersecting portions against neighbouring local volumes.
- [Tree modelling](https://www.algorithmicbotany.org/papers/colonization.egwnp2007.html) and [stylised tree shading](https://www.aversionofreality.com/blog/2022/8/7/stylized-tree-shader) inform tapered forks, grouped crown masses and shared canopy normals. Avoid the original noisy cutouts.
- [PBR](https://learnopengl.com/PBR/Theory), [reflection geometry](https://sbcode.net/threejs/reflector/) and [miniature photography](https://bhautik.org/tilt-shift-a-diy-guide/) suggest soft rough highlights, grazing reflections and selective focus. Measure scene complexity and extra passes before enabling them.

## Second-pass result

The starting view now leaves room beside a smaller cottage. The existing manor remains available as a village preset. All seven tool illustrations come from the scene generators. See [visual comparisons and measurements](verification.md) for the changes and remaining trade-offs.

## Lighting study

For the third pass, I compared the supplied four lighting references against [the public gameplay clips and Steam gallery](https://store.steampowered.com/app/2198150/Tiny_Glade/), [developer showcases](https://steamcommunity.com/app/2198150/allnews/) and [community captures](https://steamcommunity.com/app/2198150/screenshots/). The rendering presentation linked above provided technical context. These are visual observations. The implementation choices below belong to Briar Glen.

- In morning scenes the lit edge of a roof or blossom stands out against violet shade. A single orange ambient colour obscured this contrast in the old renderer. The new dawn profile uses peach light, cooler fill and a brighter mist layer in the distance.
- In daylight the brightest greens occur near the tops of the trees. Blue-green shadow remains visible beneath them. The new shader reuses the sun visibility sample to vary leaf transmission and keeps the response of timber distinct from the lime infill.
- At low sun angles, long shadows and bright gaps in distant foliage give the scene depth. The shader weights scattered light by viewing direction. Water reflects those changes through the same sky and a mirrored camera.
- Night needs both a legible roof silhouette and a much smaller pool of warm light. Window emission and local lamps ramp independently of the moon's angle. Focus softens the foreground while the building stays readable.

No reference imagery or game assets are bundled. [View the matched captures and profiling notes](lighting.md).
