# Briar Glen workshop review

[Watch the 51-second production recording](workshop/build.mp4) · [Try the benchmark house](art/worlds/benchmark.json) · [Controls and setup](../README.md)

![The benchmark facade from the path](workshop/after/benchmark-low.jpg)

This release continues [3e375e5](https://github.com/Jyozaa/tiny/commit/3e375e51013a15d2239dc451e56fa673c0d564fe). A new profile opens straight onto buildable land. Existing profiles resume their saved world. Use the world name in the upper left to create a landscape or import a JSON file from this page. Download the raw file first. Import creates another world.

## What changed and why

The earlier cottage looked fairly convincing at a distance. At path level the plaster had a fine screen pattern, the glazing read as dark cutouts and the short roof courses ran together. Regular joints were conspicuous on round towers. The standard entrance could face an obstacle while a path led to a different side. A furnished starting site and several animal systems also competed with the player's first building.

### Reference study

I used the [public trailer and stills](https://store.steampowered.com/app/2198150/Tiny_Glade/), [developer posts](https://steamcommunity.com/app/2198150/allnews/), [Steam gallery](https://steamcommunity.com/app/2198150/screenshots/) and [community builds](https://www.reddit.com/r/TinyGlades/) to compare broad roof silhouettes, small recessed details, groups of warm windows and how much of the screen stays clear during a drag. The [developer interview](https://80.lv/articles/exclusive-tiny-glade-developers-discuss-bevy-proceduralism-publishers-cozy-games) informed the decision to make the surroundings influence a building. The [discussion of steps and materials](https://steamcommunity.com/app/2198150/discussions/0/571549538645603264/) and [bridge and stairs example](https://steamcommunity.com/sharedfiles/filedetails/?id=3337755936) motivated visible controls for overriding automatic crossings. I sampled recorded public material. I did not play the reference game or get playback of the [additional YouTube link](https://www.youtube.com/watch?v=-lthWN4B3i8).

[Bayleaf Farmstead](https://www.wealddown.co.uk/buildings/bayleaf-farmstead-chiddingstone/) informed the relationship between posts, braces and projecting beams. The [Bourton model village](https://historicengland.org.uk/listing/the-list/list-entry/1413021) and [sketchbook photographs](https://www.lesliefehling.com/england-sketchbook-bourton-model-village/) helped judge the scale of masonry against planting. [GPU Gems on depth of field](https://developer.nvidia.com/gpugems/gpugems3/part-iv-image-effects/chapter-28-practical-post-process-depth-field) was useful for evaluating silhouette bleed. All the scenes, models, materials, sounds and controls here are Briar Glen work. See [asset origins and licence notices](assets.md). The tool strip was rendered again from the project's meshes. The gallery and video live outside the game bundle.

### Surface, light and motion

- Stone courses share joints with varying block widths. Arched heads, bracing, projecting timber supports and branching climbers break up long, flat facades. Staggered tile lips and darker joints separate courses. Existing curved roofs, intersections and editable eaves remain procedural.
- The fine pattern persisted after reducing the limewash relief. The rotating shadow filter contributed a second layer of variation on broad surfaces. A fixed five-sample filter on solid receivers, quieter plaster relief and more sky fill now keep the light walls readable. Daytime glass picks up a view-dependent sky and ground gradient. The seven light settings still interpolate and the warm lamps take over after dusk.
- The lens follows the selected subject within a bounded range. Foreground and background blur have different falloffs. Depth rejection across large discontinuities reduces colour leaking onto roof edges. The radius follows render resolution. The DOM remains outside the lens pass. Low power bypasses it.
- Live edits interpolate changing terrain and building components. Stone settles with less bounce, timber relaxes more slowly and tile and glass updates follow separate timings. Treads stay aligned during assembly. Static terrain stays cached. The existing wind drives foliage, smoke, flags and ripples. Winter flurries and autumn leaves add movement within the same view.
- The rounded [tree generator](../src/trees.ts) is byte-identical to the baseline. Seasonal shading changes its appearance. Snow coverage depends on surface orientation. Winter reduces grass and incidental blooms, softens daylight and adds cool reflected light. Autumn warms crowns and ground. Waves use a wind-dependent normal and angular reflection blend.
- Four swallows retain individual flight, gliding and landing behaviour. Perches are filtered again after edits. The other animals, their navigation, wakes, sounds and camera targets were removed. Wind, water, perched bird phrases, construction sounds and timer use local Web Audio. Earlier reports show historical wildlife.

### Editing the world

- **Entrances and fittings.** An automatic entrance scores the centre and shoulders of a short approach, checks water, walls, trees, rocks and other buildings, and favours an aligned path. A manual door takes priority. In an intermediate comparison the lean-to sprouted an extra front door. A seated lean-to now stays quiet until approached. A regression test removes the path again. Alt-click or double-click a bay to edit it. Drag a fitting to another bay, adjust size or placement and change its style. Thresholds stay grounded. Out-of-range overrides survive resizing.
- **Structure and groups.** The cottage inspector also offers a porch, terrace or open ruin. Use Cmd/Ctrl-click for a selection. Rotate around the active member, change compatible finishes or duplicate and place. Linked descendants travel with parents. Copies remap internal parent IDs. Escape cancels placement and a committed group edit takes one undo. Alt gives finer handle control. Wheel zoom follows the terrain under the pointer.
- **Paths and boundaries.** Point editing supports insertion, shortening, extension, removal, splitting and joining nearby compatible ends. A crossing samples the bed and banks, then propagates landing heights in both directions to limit successive rises. Auto responds to water and sharp grades. Ground, Bridge and Stairs offer manual control. Decks can meet nearby structures, with timber rails and supports or masonry under stone stairs.
- **Land.** Radius, strength, falloff and hold time control a stroke. Smooth uses neighbours sampled at the beginning of the edit. Restore blends toward the site's initial relief. Local erasing can cut a path, boundary or planting. Grass clearance leaves an explicit mask that can be restored or planted over.
- **Focus.** The director scores sight lines to the centre and sides of a subject, considers the entrance bearing and visits gardens, water, towers and passages. It holds views for 32–52 seconds between moves. Stationary, Next view, hidden clock, low power and the persistent deadline remain available.
- **Persistence.** Version 1 saves keep optional landscape and seed, fitting, finish, form, crossing and brush fields. Existing independent buildings stay independent. The save regression reads the shipped examples and checks identities and transforms through serialization. The original meadow remains available as a file. A separate cottage example is available in Worlds.

## Matched production views

The left and right images use the same JSON, pose, hour, Balanced quality, Chromium viewport of 1280 × 800 and reduced motion. Captures wait 1.1 seconds after import. Close views use 62% of the saved distance, or 46% for the town. Time studies change angle between rows. Live animation can differ between captures. Open an image for the full resolution.

| Importable world | Before | After | Before close | After close |
| --- | --- | --- | --- | --- |
| [Benchmark](art/worlds/benchmark.json) | ![before benchmark](workshop/before/benchmark.jpg) | ![after benchmark](workshop/after/benchmark.jpg) | ![before benchmark-close](workshop/before/benchmark-close.jpg) | ![after benchmark-close](workshop/after/benchmark-close.jpg) |
| [Extension](construction/worlds/cottage.json) | ![before cottage](workshop/before/cottage.jpg) | ![after cottage](workshop/after/cottage.jpg) | ![before cottage-close](workshop/before/cottage-close.jpg) | ![after cottage-close](workshop/after/cottage-close.jpg) |
| [Stone house](workshop/worlds/stone.json) | ![before stone](workshop/before/stone.jpg) | ![after stone](workshop/after/stone.jpg) | ![before stone-close](workshop/before/stone-close.jpg) | ![after stone-close](workshop/after/stone-close.jpg) |
| [Hillside](construction/worlds/hillside.json) | ![before hillside](workshop/before/hillside.jpg) | ![after hillside](workshop/after/hillside.jpg) | ![before hillside-close](workshop/before/hillside-close.jpg) | ![after hillside-close](workshop/after/hillside-close.jpg) |
| [Gatehouse](construction/worlds/gatehouse.json) | ![before gatehouse](workshop/before/gatehouse.jpg) | ![after gatehouse](workshop/after/gatehouse.jpg) | ![before gatehouse-close](workshop/before/gatehouse-close.jpg) | ![after gatehouse-close](workshop/after/gatehouse-close.jpg) |
| [Courtyard](construction/worlds/court.json) | ![before court](workshop/before/court.jpg) | ![after court](workshop/after/court.jpg) | ![before court-close](workshop/before/court-close.jpg) | ![after court-close](workshop/after/court-close.jpg) |
| [Towers](construction/worlds/towers.json) | ![before towers](workshop/before/towers.jpg) | ![after towers](workshop/after/towers.jpg) | ![before towers-close](workshop/before/towers-close.jpg) | ![after towers-close](workshop/after/towers-close.jpg) |
| [Village](construction/worlds/village.json) | ![before village](workshop/before/village.jpg) | ![after village](workshop/after/village.jpg) | ![before village-close](workshop/before/village-close.jpg) | ![after village-close](workshop/after/village-close.jpg) |
| [Town](construction/worlds/town.json) | ![before town](workshop/before/town.jpg) | ![after town](workshop/after/town.jpg) | ![before town-close](workshop/before/town-close.jpg) | ![after town-close](workshop/after/town-close.jpg) |
| [Original meadow](lighting/briar-glen.json) | ![before meadow](workshop/before/meadow.jpg) | ![after meadow](workshop/after/meadow.jpg) | ![before meadow-close](workshop/before/meadow-close.jpg) | ![after meadow-close](workshop/after/meadow-close.jpg) |

| Benchmark view | Before | After |
| --- | --- | --- |
| 07:00 oblique | ![before benchmark-morning](workshop/before/benchmark-morning.jpg) | ![after benchmark-morning](workshop/after/benchmark-morning.jpg) |
| 12:00 overhead | ![before benchmark-noon](workshop/before/benchmark-noon.jpg) | ![after benchmark-noon](workshop/after/benchmark-noon.jpg) |
| 15:00 at path level | ![before benchmark-low](workshop/before/benchmark-low.jpg) | ![after benchmark-low](workshop/after/benchmark-low.jpg) |
| 17:00 rear | ![before benchmark-gold](workshop/before/benchmark-gold.jpg) | ![after benchmark-gold](workshop/after/benchmark-gold.jpg) |
| 18:00 sunset | ![before benchmark-sunset](workshop/before/benchmark-sunset.jpg) | ![after benchmark-sunset](workshop/after/benchmark-sunset.jpg) |
| 19:00 side | ![before benchmark-twilight](workshop/before/benchmark-twilight.jpg) | ![after benchmark-twilight](workshop/after/benchmark-twilight.jpg) |
| 23:00 front | ![before benchmark-night](workshop/before/benchmark-night.jpg) | ![after benchmark-night](workshop/after/benchmark-night.jpg) |

The low view shows the wing meeting the timber frame, the planter sitting under the sill and the single main entrance. The high view is more useful for checking roof courses. The stone close-up shows the lintels, recessed mortar and two perched birds. Against the blue night scene the warm pool at the doorway is distinct from the light behind the panes. The fixed twilight side view remains partly obscured by the foreground tree. Its camera was kept unchanged for comparison.

## Additional playable studies

These examples exercise new controls. Each image has a corresponding editable save.

| | | |
| --- | --- | --- |
| ![after Porch](workshop/after/Porch.jpg) [Porch](workshop/worlds/Porch.json) | ![after Terrace](workshop/after/Terrace.jpg) [Terrace](workshop/worlds/Terrace.json) | ![after Ruin](workshop/after/Ruin.jpg) [Ruin](workshop/worlds/Ruin.json) |
| ![after Bridge](workshop/after/Bridge.jpg) [Bridge](workshop/worlds/Bridge.json) | ![after Stairs](workshop/after/Stairs.jpg) [Stairs](workshop/worlds/Stairs.json) | ![after Stilt](workshop/after/Stilt.jpg) [Stilt](workshop/worlds/Stilt.json) |

## Blank landscapes

The same Cottage tool click at (633, 463) follows each empty view. The tool can choose different house designs. The clearing, tree line, relief, season and starting camera belong to the landscape. The buildings are player edits. [Portrait Worlds panel at 390 × 844](workshop/sites/portrait.jpg).

| Landscape | On creation | After building |
| --- | --- | --- |
| Open Meadow | ![sites open-meadow](workshop/sites/open-meadow.jpg) | ![sites open-meadow-built](workshop/sites/open-meadow-built.jpg) |
| Woodland | ![sites woodland](workshop/sites/woodland.jpg) | ![sites woodland-built](workshop/sites/woodland-built.jpg) |
| Snowy Forest | ![sites snowy-forest](workshop/sites/snowy-forest.jpg) | ![sites snowy-forest-built](workshop/sites/snowy-forest-built.jpg) |
| Castle Grounds | ![sites castle-grounds](workshop/sites/castle-grounds.jpg) | ![sites castle-grounds-built](workshop/sites/castle-grounds-built.jpg) |
| Hillside | ![sites hillside](workshop/sites/hillside.jpg) | ![sites hillside-built](workshop/sites/hillside-built.jpg) |
| Village Outskirts | ![sites village-outskirts](workshop/sites/village-outskirts.jpg) | ![sites village-outskirts-built](workshop/sites/village-outskirts-built.jpg) |
| Lakeside | ![sites lakeside](workshop/sites/lakeside.jpg) | ![sites lakeside-built](workshop/sites/lakeside-built.jpg) |
| Autumn Grove | ![sites autumn-grove](workshop/sites/autumn-grove.jpg) | ![sites autumn-grove-built](workshop/sites/autumn-grove-built.jpg) |

## Gameplay and browser verification

[Play the recording with game audio](workshop/build.mp4). This is a Chromium session driven by pointer and keyboard input, captured at 1280 × 800. Times are approximate.

| Time | What to inspect |
| --- | --- |
| 0–12 s | Placement, resizing, roof changes, wing assembly, deletion and reversal, terrain and tower |
| 12–30 s | Golden-hour Focus, descending approach, birds crossing the shot, moving flag and running timer |
| 30–38 s | Path through a gatehouse, open vault and edited wall |
| 38–45 s | Snow on newly placed structures, window controls, rotation, duplicate group and undo |
| 45–51 s | Autumn pond, drawing the crossing and inspecting its supports |

I reviewed the captured sequence at sampled intervals and listened to a construction excerpt. The lower Focus angle keeps the facade readable through the approach. The repeated building edits exposed the extra door discussed above. The terrace and ruin were also revised after the first visual pass. The wooded night shots can spend some time on dark foliage. The still below is from minute 20 of the separate real-time session.

![Focus, five minutes remaining](workshop/focus.jpg)

| Check | Result |
| --- | --- |
| TypeScript and ESLint | Passed |
| Vitest | 58 passed across 7 files, including all 18 packaged JSON worlds, 11 of them from earlier releases |
| Production build | Passed. Vite still warns about the main chunk exceeding 500 kB. Main JS is 761.90 kB, 217.16 kB gzip compared with [215.06 kB previously](art.md). No new runtime dependencies. |
| Playwright on the production preview | 27 passed, 9 each in Chromium, Firefox and WebKit. Coverage includes persistence, pointer cancellation, openings, world transfer, wings, grouped duplication, crossings, clearing, history, lighting, Focus and narrow layout. |
| Additional Chromium exercises | Constructed seven scenes by gesture during development. Recaptured the fixed exports and the eight new landscapes on the final build. The gesture runs exercise particular examples. They cannot guarantee every possible combination of overlaps and edits. |

## Measured performance

Apple M2 Pro, 16 GB, AC power, Chromium with ANGLE Metal. Balanced at 1440 × 900 CSS pixels, device scale 2, initial rendering buffer 1872 × 1170. Low power explicitly changes resolution and skips the lens and mirrored camera. The harness counts frame submissions at default framebuffer colour clears. It includes shadow and mirror draws. Display presentation and input-to-photon latency are unmeasured. Columns show frame intervals in milliseconds and median work per frame. The final column is p95 CPU time for the application's regeneration measure.

### Baseline and final production builds

The furnished scene on the baseline is opened through Cottage example on the new build. The [30-building settlement](environment/settlement.json) is separate from the [30-building town](construction/worlds/town.json) used for dense width edits. New meadow now generates different terrain, so the individual placement, move, width and sculpt comparisons are workload comparisons only. Each before/after pair in the first two numeric columns is ordered baseline → final. Other columns describe the final build.

| Activity | FPS | p95 ms | Median ms | p99 ms | Draws | Triangles | Regen ms |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Day edit | 60 → 60 | 17.6 → 17.9 | 16.7 | 19.9 | 418 | 1,116,323 | — |
| Night edit | 60 → 60 | 17.7 → 17.9 | 16.7 | 20.2 | 414 | 1,108,862 | — |
| Moving Focus, 30 s | 60 → 60 | 17.7 → 19.3 | 16.6 | 20.8 | 357 | 988,918 | — |
| Low power | 30 → 30 | 36.9 → 35.6 | 33.3 | 36.4 | 356 | 988,916 | — |
| Garden, 12 s | 60 → 60 | 17.6 → 18.6 | 16.6 | 20.4 | 418 | 1,116,323 | — |
| 30 buildings | 60 → 60 | 17.7 → 18 | 16.6 | 18.8 | 640 | 2,870,780 | — |
| Eight world changes | 47.3 → 48.1 | 72.6 → 74 | 16.6 | 84.1 | 636 | 2,867,958 | 58.9 |
| Width | 60 → 60 | 18 → 17.9 | 16.7 | 34.7 | 434 | 1,066,221 | 3.9 |
| Move | 60 → 60 | 18.4 → 17.7 | 16.7 | 21.4 | 433 | 1,062,152 | 3.2 |
| Sculpt | 60.5 → 60.4 | 24.9 → 33.1 | 16.5 | 38.7 | 435 | 1,052,579 | 11.6 |
| Moving Focus, 4 s | 60 → 60.1 | 18 → 19.3 | 16.6 | 20.6 | 396 | 1,081,595 | — |
| Stationary | 60 → 60 | 17.9 → 19.5 | 16.6 | 20.6 | 391 | 1,058,076 | — |
| Dense resize | 59.8 → 59.8 | 31.8 → 33 | 12.7 | 38.4 | 716 | 2,170,788 | 20.8 |

Dense resizing had 241 of 505 intervals above 25 ms, compared with 239 of 503 before. Fast and slow submissions alternate, so the average overstates smoothness. The sculpt sample was short, with 6 of 54 intervals above 25 ms. Regeneration and world changes are still visible sources of delay. The settlement submitted about 3.3% more triangles with 14 fewer draws.

### Individual scenes and empty landscapes

Two-second settled samples for each construction export and three seconds per new site, four for the fresh profile. These runs include seasonal effects.

| Scene | FPS | Median ms | p95 ms | p99 ms | Draws | Triangles |
| --- | --- | --- | --- | --- | --- | --- |
| Cottage | 60 | 16.7 | 17.8 | 18 | 437 | 1,125,707 |
| Hillside | 60 | 16.7 | 17.5 | 17.9 | 432 | 1,080,114 |
| Gatehouse | 60.1 | 16.6 | 18.8 | 19.5 | 433 | 1,117,427 |
| Court | 60 | 16.6 | 18.7 | 19.4 | 397 | 1,118,216 |
| Village | 60 | 16.6 | 18.6 | 19.4 | 491 | 1,250,540 |
| Towers | 60 | 16.6 | 17.9 | 19.4 | 471 | 1,252,259 |
| Town | 59.9 | 16.7 | 17.7 | 19.6 | 717 | 2,171,788 |
| Open Meadow, fresh profile | 60 | 16.7 | 17.8 | 19.4 | 428 | 1,031,926 |
| Woodland | 60 | 16.7 | 17.5 | 17.8 | 412 | 1,317,834 |
| Snowy Forest | 60 | 16.6 | 17.1 | 17.4 | 328 | 874,117 |
| Castle Grounds | 60 | 16.7 | 17.4 | 17.8 | 456 | 774,173 |
| Hillside | 60 | 16.7 | 17.1 | 17.7 | 407 | 1,004,719 |
| Village Outskirts | 60 | 16.6 | 17.2 | 17.9 | 499 | 1,433,603 |
| Lakeside | 60 | 16.7 | 17.3 | 17.5 | 388 | 883,379 |
| Autumn Grove | 60 | 16.6 | 17 | 17.2 | 458 | 1,455,821 |

### Post-processing and resource lifetime

The WebGL timer query around the six-index fullscreen draw returned median / p95 times of 5.842 / 7.280 ms during day (239 samples), 6.045 / 7.276 ms at night (240) and 5.881 / 7.915 ms in moving Focus (241). This measures the combined final draw, excluding the mirror, scene rasterization and framebuffer blits. It cannot isolate just the blur.

After forced garbage collection the settlement used 14 MiB of JavaScript heap before and after eight switches. A separate development resource probe swept the camera and ran 12 edit cycles. Live buffers settled at 2,297 after the first sweep. Each cycle allocated and released 416 buffers. Each ended with 528 geometries and zero pending retirements. These counters cover a bounded exercise.

### Full Pomodoro

A real start click began a 25-minute work interval on the production cottage scene with automatic daylight and a moving camera. A DOM observer saw Short break at 1,500,183 ms, 183 ms past the deadline. No clock acceleration or forced garbage collection was used. The first few minutes overlapped other browser verification. The script excludes approximately 1.2 seconds of startup from its frame sample.

- 90,003 frame intervals, 60.0 submissions/s by wall time. Median 16.6 ms, p95 19.7 ms, p99 21.6 ms, maximum 37.5 ms. Eight exceeded 25 ms and none exceeded 50 ms.
- Minute samples ranged from 14 to 33 MiB of JS heap and reported 115 MiB of backing storage throughout. Ten textures stayed live. Live buffers grew from 1,561 to 2,188 as the view changed and were stable from minute 21 through minute 25.
- Zero recorded console or page errors, visibility changes or context losses. The production JS matched the final rebuild byte for byte. No hour-long run, battery test or thermal measurement was performed. The sustained test and GPU measurements were Chromium only.

## Reproduction

Follow the [installation instructions](../README.md) including Playwright browsers. Install ffmpeg for video. Run these commands at the repository root. Use a scratch directory to leave the archived evidence intact.

```sh
npm run check
npm run lint
npm test
npm run build
npm run e2e
node scripts/benchmark.mjs
node scripts/benchmark.mjs --workloads
node scripts/benchmark.mjs --scenes
node scripts/benchmark.mjs --dense
node scripts/benchmark.mjs --sites
node scripts/lens.mjs
node scripts/resources.mjs
export ART_DIR="$(mktemp -d)"
cp -R docs/workshop/worlds "$ART_DIR/"
node scripts/construction.mjs --art
node scripts/construction.mjs stone stone-close benchmark-sunset Porch Ruin Terrace Bridge Stairs Stilt
ART_DIR="$ART_DIR/sites" node scripts/landscapes.mjs
node scripts/gameplay.mjs --workshop
ART_DIR="$ART_DIR/rebuild" node scripts/construction.mjs --construct
FOCUS_STILLS="$ART_DIR/focus" node scripts/endurance.mjs
```

For paired output build the baseline commit in a separate checkout and serve its dist directory locally. Append `--before=http://127.0.0.1:4617` to both capture commands, substituting the actual preview port. Keep the machine awake for endurance. The optional `--hour` switch extends the session.

## Remaining constraints

Fittings occupy facade bays. Houses are exterior shells. Closely intersecting or coplanar roofs and extreme slopes can still leave imperfect joins. Short, steep or sharply bending crossings can leave gaps or clip nearby work. The height solver follows the drawn line and does not route around obstacles. Restore and Smooth are sampled brush operations. Snow depends on normals and can reach sheltered ledges. Only the closest pond level gets planar reflection. Sampled sight lines can still leave part of a subject hidden in a crowded view. The main performance costs to revisit are dense live geometry changes, long terrain strokes, switching worlds and the combined lens pass.
