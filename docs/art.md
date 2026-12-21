# Architectural art review

[Play the construction and Focus recording](art/build.mp4) · [Import the benchmark](art/worlds/benchmark.json) · [Try a linked wing](art/worlds/linked.json)

The starting point was [da6573a](https://github.com/Jyozaa/tiny/commit/da6573afbcc10f2577777f92fe321290c7424faa). The paired captures below come from the same editor export. Open either image at its original size to inspect the eaves, step and windows.

| Reviewed build | Revised build |
| --- | --- |
| ![Original benchmark](art/before/benchmark.jpg) | ![Revised benchmark](art/after/benchmark.jpg) |

## Cottage study

I drew the main house and its lower wing with the production tools, then added the garden, path and rail. The old tile lips cast near-black stripes across the long roof. Heavy uprights, five near-identical front planters and a second full entrance competed for attention. Uniform course heights and an uninterrupted bare strip around the base emphasized the rectangular footprint.

The first pass reduced the tile lips, moved the chimney toward the ridge and tried smaller casements. Close inspection still showed a tangle of short diagonals in the lean-to and a thin string of climbing leaves. The next pass gave the wing simpler studs and the climber a second, shorter stem. I tested the form with a wider offset roof, an elevated passage and a quarter turn before carrying the treatment to the other buildings. The same generators build the editable examples and the tool thumbnails.

### References and interpretation

- The [public trailer and clips](https://store.steampowered.com/app/2198150/Tiny_Glade/), [developer demonstrations](https://steamcommunity.com/app/2198150/allnews/), [gallery](https://steamcommunity.com/app/2198150/screenshots/), [discussion board](https://steamcommunity.com/app/2198150/discussions/) and [community builds](https://www.reddit.com/r/TinyGlades/) informed the emphasis on a readable roofline, quieter secondary volumes and immediate response to editing. I reviewed public material only. I did not play the reference game.
- The [technical interview and rendering references](research.md) helped frame the trade between material detail and geometry. Briar Glen keeps its Three.js raster renderer. Fine grain is computed in local coordinates. Silhouettes, trim and ledges have physical depth.
- The frame and bays of [Bayleaf Farmstead](https://www.wealddown.co.uk/buildings/bayleaf-farmstead-chiddingstone/) and [North Cray](https://www.wealddown.co.uk/buildings/medieval-house-north-cray/) suggested leaving broad areas of infill. The [Cotswolds landscape study](https://www.cotswolds-nl.org.uk/wp/wp-content/uploads/2024/11/CCB-Local-Distinctiveness-and-Landscape-Change-report-ldr-09.pdf#page=73) and [Bourton model village](https://historicengland.org.uk/listing/the-list/list-entry/1413021) informed the pale joints and thin, close-set courses. The painted green doors, bowed clay ridges and honeysuckle are original design choices.

All mesh templates, shaders, animation, tool renders and sound are project-authored. See [asset origins and licences](assets.md). No reference media or external model files are shipped.

## Implementation

- **Walls.** Twelve reusable variations on a chamfered block move each corner as a unit. Shared course boundaries vary the height, stone lengths and mortar reveal. Foundation sampling and buried-course rejection remain in place. Arches use varied radial stones and a larger key. Towers broaden toward the ground together with their windows, leaving the coping and stairs anchored. Slender corbels and smaller pennants finish the skyline.
- **Materials.** The existing finish attribute distinguishes limewash from stone, timber and tile. Low-frequency plaster variation, relief and a darker foot soften the transition to masonry. The shader lifts the shaded side of solid surfaces, softens grain contrast and reduces shiny highlights. Roof colours blend toward earth or warm grey in linear light. The saved swatches are unchanged. The seven lighting presets, sky, reflections and exposure pipeline remain intact.
- **Roof.** Gable, offset and lean-to sections follow a shallow lengthwise bow, fading to zero at the gables and eaves. A four-strip backing closes the underside. Finer staggered tiles share joint positions. Removing hidden side faces pays for the extra courses. Hip caps, cone skirts and parapets have separate treatments. The neighbouring clipping volume allows for the bowed ridge. A stable offset separates adjacent duplicate envelopes.
- **Facade.** A building chooses a casement family. Width, finish and obstructions control the size and fittings. Thin lead strips stop at the reveal. Angled paired shutters need enough width. Narrow and masonry bays omit planters. A subset of windows lights up at night, with subdued sky glints by day. Attached lean-tos defer to the main entrance by default. Manual bay addresses and dormant overrides persist. The climber checks soil, water, available wall, neighbouring structures and boundary walls. Stair approaches test nearby rocks, trees and roses. Grass tapers closer to the foundation. All fittings share the existing batches.
- **Editing.** A new wing stores its parent's ID in the optional version-one field `support`. Previews and commits use the same local transform from the last committed state. Moving, turning or stretching a parent carries descendants in one history entry. Width changes keep the high edge of a wing seated. Elevation, pitch and surface remain independent. Moving or turning a wing, or choosing **Detach wing**, releases it. Deletion frees direct children. Copies start independent. Invalid links and cycles fail validation. Old exports remain independent, including the benchmark. Placement alone never infers a link.
- **Motion.** Stone, glazing, beams and tiles travel shorter distances during construction. Boxes and vines settle after their supports. Cut points follow the moving source edges. The camera favours angled entrances and views through gates, with holds of 24, 31 or 38 seconds at normal speed. The manual timer start, stationary preference, reduced motion and low-power cap are preserved.
- **Wildlife.** The continuous fleece rises over fuller shoulders and collar. Softer locks, swept ears, narrower hoof rings, individual strides, weight transfer and planted resting feet reduce the jointed appearance. Sheep get advance clearance around an active footprint. If a sudden edit covers their actual ground, they move immediately to an available nearby patch and reset their feet. This can be visible. The raised ridge perch follows the cap. Birds brake earlier, ducks bank into turns, rabbits compress on landing and butterflies flutter more gently at rest. Existing material impacts and ambient Web Audio are unchanged.

## Matched production views

Both builds imported identical JSON into fresh Chromium profiles, 1280 × 800, default quality, reduced motion. Normal views retain the export camera and time. Close views multiply distance by 0.62 (0.46 for the town). The six additional views set identical hours, yaw, tilt and distance in both builds. The close framing intentionally crops some roofs.

| Save | Normal, before / after | Close, before / after |
| --- | --- | --- |
| [Benchmark](art/worlds/benchmark.json) | [Before](art/before/benchmark.jpg) / [After](art/after/benchmark.jpg) | [Before](art/before/benchmark-close.jpg) / [After](art/after/benchmark-close.jpg) |
| [Cottage](construction/worlds/cottage.json) | [Before](art/before/cottage.jpg) / [After](art/after/cottage.jpg) | [Before](art/before/cottage-close.jpg) / [After](art/after/cottage-close.jpg) |
| [Hillside](construction/worlds/hillside.json) | [Before](art/before/hillside.jpg) / [After](art/after/hillside.jpg) | [Before](art/before/hillside-close.jpg) / [After](art/after/hillside-close.jpg) |
| [Gatehouse](construction/worlds/gatehouse.json) | [Before](art/before/gatehouse.jpg) / [After](art/after/gatehouse.jpg) | [Before](art/before/gatehouse-close.jpg) / [After](art/after/gatehouse-close.jpg) |
| [Court](construction/worlds/court.json) | [Before](art/before/court.jpg) / [After](art/after/court.jpg) | [Before](art/before/court-close.jpg) / [After](art/after/court-close.jpg) |
| [Towers](construction/worlds/towers.json) | [Before](art/before/towers.jpg) / [After](art/after/towers.jpg) | [Before](art/before/towers-close.jpg) / [After](art/after/towers-close.jpg) |
| [Village](construction/worlds/village.json) | [Before](art/before/village.jpg) / [After](art/after/village.jpg) | [Before](art/before/village-close.jpg) / [After](art/after/village-close.jpg) |
| [Town](construction/worlds/town.json) | [Before](art/before/town.jpg) / [After](art/after/town.jpg) | [Before](art/before/town-close.jpg) / [After](art/after/town-close.jpg) |
| [Meadow](lighting/briar-glen.json) | [Before](art/before/meadow.jpg) / [After](art/after/meadow.jpg) | [Before](art/before/meadow-close.jpg) / [After](art/after/meadow-close.jpg) |

| Cottage viewpoint | Comparison |
| --- | --- |
| Morning, left | [Before](art/before/benchmark-morning.jpg) / [After](art/after/benchmark-morning.jpg) |
| Midday, high | [Before](art/before/benchmark-noon.jpg) / [After](art/after/benchmark-noon.jpg) |
| Afternoon, approach | [Before](art/before/benchmark-low.jpg) / [After](art/after/benchmark-low.jpg) |
| Golden hour, rear | [Before](art/before/benchmark-gold.jpg) / [After](art/after/benchmark-gold.jpg) |
| Blue hour, side | [Before](art/before/benchmark-twilight.jpg) / [After](art/after/benchmark-twilight.jpg) |
| Night, front | [Before](art/before/benchmark-night.jpg) / [After](art/after/benchmark-night.jpg) |

The biggest difference at playing distance is the ratio of visible plaster to trim. The rear and high views show the finer tiles best. At golden hour the dark centre casement in the gatehouse stays unlit. The wing retains a strip of visible parent wall below the higher eave. Dense tower joins and the enlarged town view remain the best stress cases for seams. The meadow and rear cottage views retain the rounded canopies. The tree generator has the same Git blob as the reviewed build, `118fa1e8beaf81f49f25aa8232b12031db273df0`.

## Verification

TypeScript and ESLint passed. All **53 Vitest tests** and **21 production browser tests** passed, seven each in Chromium, Firefox and WebKit. I rebuilt the seven construction scenes with the editor, including the 30-structure town. The linked example is a fresh export from that run. Browser checks include the wing’s movement and rotation, saving and reopening the pair, independent detachment, opening and chimney changes, cancellation, history, import, narrow layout and timer controls. Geometry tests cover reversing edits, inclined sites, nested wings, validation, deterministic buffers and disposal. The final Vite build produced the same JS bytes used for endurance testing. Vite still warns about the main chunk size.

The 40.32-second [recording](art/build.mp4) shows live footprint and roof edits, attachment and history, a tower, the golden-hour transition, a moving Focus view from about 13 to 30 seconds, then a road, vaulted building and walls. It is a 1280 × 800 Chromium capture with the original Web Audio mix. I sampled the video across the timeline and listened separately to the construction and Focus sections. The latter has sparse ambience and a distant call. The recording does not show an entire timer interval.

### Performance

Both builds ran on the same 16 GB M2 Pro MacBook Pro on AC power in Chromium using ANGLE Metal, Balanced graphics, a 1440 × 900 viewport at device scale 2 and an initial 1872 × 1170 drawing buffer. Low power uses its existing resolution cap. The short comparisons used separate runs and the same scripts. Frame counts come from screen colour clears, including time spent on shadow and reflection passes. These measure submissions. Display presentation, GPU completion, battery life and thermal behaviour were not measured.

| Workload | Before FPS | After FPS | Before p95 ms | After p95 ms |
| --- | ---: | ---: | ---: | ---: |
| Day editor | 60 | 60 | 17.6 | 17.7 |
| Night editor | 60 | 60 | 17.7 | 17.5 |
| Moving Focus, 30 s | 60 | 60 | 17.9 | 17.6 |
| Low power | 30 | 30 | 36.9 | 35.0 |
| Wildlife, 12 s | 60 | 60 | 19.3 | 17.8 |
| 30 buildings | 60 | 60 | 17.8 | 17.7 |
| Eight world switches | 47.7 | 47.6 | 81.6 | 73.4 |
| Reversing width drags | 59.9 | 60 | 18.3 | 18.1 |
| Moving a building | 60 | 60 | 18.0 | 18.2 |
| Sculpting | 60.4 | 60.4 | 25.1 | 24.6 |
| Moving Focus, 4 s | 60 | 60 | 17.7 | 17.6 |
| Stationary Focus | 60 | 60 | 17.6 | 17.6 |

- On the [30-building load fixture](environment/settlement.json), median submissions fell from 3,089,420 to 2,778,106 triangles. Draws increased from 649 to 654. The starter scene used 440 draws in both runs and went from 1,182,864 to 1,172,715 triangles. The seven separate construction saves measured 60.0 to 60.1 FPS over short samples. Their town uses a different layout and measured 2,123,533 triangles and 729 draws.
- Regeneration p95 changed from 4.5 to 3.6 ms for resizing, 4.7 to 3.4 ms for movement, 10.1 to 9.3 ms for sculpting and 63.3 to 61.6 ms for switching worlds. World switches can visibly hitch. The revised settlement's collected JS heap was 14 MiB both before and after switching. Fractions of a millisecond can vary across runs.
- The main JS bundle grew from 750.36 to 756.28 kB, or 212.54 to 215.06 kB gzip. No dependencies were added. The capture files stay outside the build.
- The separate WebGL resource harness started at 1,505 live buffers. The first sweep uploaded previously unseen areas and reached 2,340. The next two sweeps added zero buffers. After each of 12 add, modify and remove cycles there were 2,340 live buffers, 539 geometries and zero retiring objects. Final totals were 7,152 allocations and 4,812 releases.

### Full focus session

The production app ran a real **25-minute** moving session with the day cycle enabled, beginning at 18:18:46 UTC on 20 December 2026. I sampled once per minute and captured a still every five minutes. Browser capture and regression jobs ran alongside the early portion. The independent short benchmark numbers above exclude those jobs.

- The measured interval following startup contained 90,003 submissions, 60.0 FPS by elapsed wall time, median 16.7 ms, p95 17.7 ms, p99 18.3 ms and maximum 34.4 ms. Sixteen intervals exceeded 25 ms and none exceeded 50 ms. The initial startup sample, excluded as in the existing harness, had one 217.4 ms interval.
- The short break appeared after 1,500,081 ms, 81 ms past the requested deadline. No runtime errors or WebGL context losses were observed. Textures held at ten. Live buffers rose from 1,604 to 2,290 as the camera visited new areas and held there from minute nine. Sampled heap ranged from 13 to 52 MiB and ended at 26 MiB. Backing storage ranged from 76 to 77 MiB.
- The main session stayed visible. In a separate Chromium navigation-away and back check, the document reported hidden then visible, and the running clock recovered from 25:00 to 24:57 after about 3.2 seconds away. The timer uses an absolute deadline. I did not run the optional hour-long session.

## Reproduce

Follow the [installation and verification instructions](../README.md#verification). From the project root after building, run the following with Chromium and FFmpeg installed. Use a scratch directory for fresh exports to keep the historical fixtures unchanged.

```sh
ART_DIR=/tmp/briar-scenes node scripts/construction.mjs --construct cottage hillside gatehouse court towers village town
ART_DIR=/tmp/briar-art node scripts/construction.mjs --art
ART_DIR=/tmp/briar-art node scripts/gameplay.mjs
node scripts/benchmark.mjs
node scripts/benchmark.mjs --workloads
node scripts/benchmark.mjs --scenes
node scripts/resources.mjs
FOCUS_STILLS=/tmp/briar-focus node scripts/endurance.mjs
```

To repeat the comparisons, build da6573a in a separate checkout, serve its dist on a second port and append `--before=http://127.0.0.1:4614` to the art command, substituting the actual address. The benchmark accepts the same URL as a positional argument following `--normal` or `--workloads`.

## Limits

Exterior reveals approximate wall depth. Extreme intersecting roofs, coincident copies and steep changes of grade can still expose short seams. Changing the number of courses or bays can redistribute details. The parent link preserves horizontal attachment while each building samples its own terrain. Older saves do not gain links automatically. An animal can visibly relocate when an edit overtakes it. The cinematic clearance tests protect the camera position, but some woodland views include a large foreground roof or canopy, particularly the dark view at minute 20. The sampled footage cannot rule out single-frame artifacts in every possible layout.
