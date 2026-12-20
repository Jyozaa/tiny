# Briar Glen environmental review

The best place to see what changed is at the fence. The old sheep was grazing through a rail. In the same save the new sheep has room to lower its muzzle, and light passes through the rose leaves beside it.

| [Reviewed build](https://github.com/Jyozaa/tiny/commit/d2befaea87d38524f98dcbe06706cc8f04dea819) | Current build |
| --- | --- |
| ![Original sheep at the fence](environment/before/graze.jpg) | ![Grazing beside the rail](environment/after/graze.jpg) |

## Recordings

- [Building and landscaping, 23 seconds](environment/edit.mp4). Watch the handles change a cottage, the ground rise, a tower join the cottage, then fence, tree, flowers, pond, undo, redo and an orbit into evening. The material sounds come from the game.
- [Wildlife, 38 seconds](environment/wildlife.mp4). Watch the uphill gait, grazing and folding legs, swallows leaving a post, swimming ducks, butterflies, a rabbit hop and a sheep lying down, sleeping and standing back up.
- [Focus, 67 seconds](environment/focus.mp4). The shot settles above the cottage as the last light moves across the trees. Watch the windows illuminate and the camera descend towards the ducks. The long hold is deliberate.

Chromium captured the production editor and Focus through the UI, including the Web Audio output. The silent wildlife reel uses the same scene code through a development camera harness. It resets the animals at cuts, extends one grazing pose and cues the final sleep sequence so the transitions fit into a short clip. The animation runs in real time. All three MP4s are 1280 × 800 at 25 fps. Recording cadence is independent of the benchmark.

## What informed the changes

I reviewed the [earlier research](research.md), [verification](verification.md), [lighting comparisons](lighting.md), the two existing screenshot sets and the implementation from world editing through assembly, rendering, animation, audio and camera control. I captured the original production build before changing the generators.

- The [public trailer and gameplay demonstrations](https://store.steampowered.com/app/2198150/Tiny_Glade/), [developer updates](https://steamcommunity.com/app/2198150/allnews/) and [community screenshots](https://steamcommunity.com/app/2198150/screenshots/) show why small gaps between lit leaves matter at eye level. In wide views, still areas of meadow make a few high-contrast details more legible. I used those observations to shape branch silhouettes and leave space between grass patches.
- The [rendering presentation](https://www.youtube.com/watch?v=jusWW2pPnA0) was available through [indexed transcript excerpts](https://youtube2text.diguardia.org/v/rendering-tiny-glades-with-entirely-too-much-ray-marching-jusWW2pPnA0). Its discussion of foliage and painted detail informed the choice to put leaf shapes into a generated mask and keep sunlight directional. I used public imagery and sampled gameplay footage. I had no local playable copy of the reference.
- The [discussion board](https://steamcommunity.com/app/2198150/discussions/) and [animal behaviour thread](https://steamcommunity.com/app/2198150/discussions/0/4695658043402205121/) prompted explicit tests for an animal stranded by a structure or a removed perch. The requested singular subreddit was inaccessible. I used this [community camera discussion](https://www.reddit.com/r/TinyGlades/comments/1ftns07) to check the value of low views.
- [English oak](https://en.wikipedia.org/wiki/Quercus_robur), [meadow photographs](https://en.wikipedia.org/wiki/Meadow), [Rodborough Common](https://www.nationaltrust.org.uk/visit/gloucestershire-cotswolds/minchinhampton-and-rodborough-commons/rodborough-common-views-walk) and [Cotswold landscapes](https://en.wikipedia.org/wiki/Cotswolds) suggested spreading limbs with an uneven reach, shorter grass on open slopes and heavier growth at boundaries. [Eguisheim](https://en.wikipedia.org/wiki/Eguisheim) informed the irregular timber bays. [Diorama examples](https://en.wikipedia.org/wiki/Diorama) suggested framing the subject between a nearby edge and a soft backdrop.
- [Sheep photographs](https://en.wikipedia.org/wiki/Sheep) and a [sheep field guide](https://www.teeswatersheepsociety.org/02-Breed/Reference/Assessment-Methods/Capture-Field-Guide) informed the shoulder, rounded rump, narrow lower legs and muzzle. [Mallard photographs](https://en.wikipedia.org/wiki/Mallard) helped place the waterline, folded wings and collar.

All models, masks, materials, animations and sound synthesis are original to Briar Glen. No reference media ships with the game. The [asset manifest](assets.md) covers the procedural assets, local fonts and dependency notices.

## Implementation and visual findings

**Trees and meadow.** Solid crowns kept the same round outline even when the shader varied their colour. A tapered spine now branches into successively finer curved limbs. Flared roots follow the slope. Seeded broad, slender, younger, drooping and flowering forms vary their reach and density. Groups of oriented shoots share a mipmapped leaflet mask. Directional transmission, inward shade and tilted normals put highlights along exposed tips. The same cutouts admit light through the shadow map. Shoots near buildings test the eaves and facade before placement.

The old grass placed too much contrast on individual triangles. A spatial patch field now controls tuft density, curvature, colour and height. Worn ground, soil, mossy edges, small stones and leaf litter break up large areas. Entrances and paths stay short. Pond margins, trunks and fences shelter taller growth. Distant blades shorten gradually. Folded petals and raised centres sit at different angles in small groups. Ground heights still come from the sculptable field.

**Flock.** A single quilted surface follows the rib cage, shoulders and rump. The coat varies in density and tint. The face has a shaped muzzle, moving jaw, lids and ears. The neck, tail, trunk and four legs articulate separately. Each animal has a seeded clock and transitions between standing, walking, grazing, looking, lying down, resting, sleeping and rising. Turning slows the walk. The hooves retain world-space contact targets during stance and swing to new ground samples. The torso follows slope, breathing and weight transfer.

Local steering queries terrain bins, approach steps, roads, buildings, boundaries, rocks, plants and nearby sheep. A changed field forces a fresh decision. An animal directly covered by construction rises and walks out towards available pasture. The old model sampled the ground under the body and could leave its legs in water. Compare the bank below.

| [Original](environment/before/walk.jpg) | [Walking uphill](environment/after/walk.jpg) |
| --- | --- |
| ![Old footing](environment/before/walk.jpg) | ![Walking sheep clear of the bank](environment/after/walk.jpg) |
| ![Standing on the path](environment/before/rest.jpg) | ![Resting on the verge](environment/after/rest.jpg) |

**Other animals.** Four swallows use connected cubic routes, independent speeds, banking, flapping and glides. Landing targets come from the generated fence posts and wall caps. Removing a perch invalidates its route. Up to two mallards test water depth, bank clearance and spacing before moving. Their wakes combine spreading rings with a directional trail. Three butterflies visit flower strokes in daylight. A rabbit rests near cover and checks a short hop before moving. The scene reuses an indexed mesh for each animal across world changes. Transform hierarchies drive its position and normal buffers.

**Light, water and sound.** The seven linear-light profiles remain. Lower grass contrast limits lime highlights. Sunset puts more amber in direct light and keeps cooler fill. Night retains some local colour in stone, leaves and fleece. Local foundation shade, material response, screen-space contact and the four nearby lamps work together. Water writes depth for the lens. Two scales of wind-driven ripples perturb grazing reflections. The nearest pool's 448 × 288 mirror retains its own projection between updates. The minimum refresh interval drops from 112 ms at rest to 34 ms in motion.

Travelling gusts drive branch bend, tip flutter, grass, flowers, flags, dispersing smoke, water and filtered wind. The spatial mix follows the pond, walking hooves, occasional calls from standing or looking sheep, and perched birds in daylight. Focus attenuates ambience. Mute, category levels and the completion chime remain available. No external audio files are required.

**Construction and camera.** Seeded variation affects stone dimensions, mortar gaps, beam widths, pegged braces, openings, chimney height and overlapping shingle edges. The surface detail uses local geometry coordinates so it moves with the building. Existing join, roof, assembly and history rules still apply. The save format remains version 1. The tool atlas was regenerated from these models.

The director now considers settlement, pond, low facade, lane, courtyard, sheep, woodland and detail views. It scores sight lines and samples clearance along each route, including the approach to a tree. Target height eases with the camera. At normal speed there are 16–31 seconds of still composition after the five-second settling period. Stationary mode can jump to the next composition and resume from there. The lens uses depth to limit spill across silhouettes. DOM controls remain outside the render passes.

## Matched views

Import the [original world](lighting/briar-glen.json) through **Worlds → Import**. The first seven pairs share its saved target (0, 0.72), distance 25.8, tilt 0.389 and yaw 0.35 radians. I set the hour explicitly, turned off cycling and waited for the light to settle. The comparison uses Chromium with reduced motion, a 1280 × 800 viewport and device scale 1. The portrait pair uses 390 × 844. Open either image for the full resolution.

| Hour | d2befae | Updated |
| --- | --- | --- |
| Morning 07:00 | ![Before morning](environment/before/morning.jpg) | ![After morning](environment/after/morning.jpg) |
| Midday 12:00 | ![Before midday](environment/before/midday.jpg) | ![After midday](environment/after/midday.jpg) |
| Afternoon 15:00 | ![Before afternoon](environment/before/afternoon.jpg) | ![After afternoon](environment/after/afternoon.jpg) |
| Golden hour 17:00 | ![Before golden](environment/before/golden.jpg) | ![After golden](environment/after/golden.jpg) |
| Sunset 18:00 | ![Before sunset](environment/before/sunset.jpg) | ![After sunset](environment/after/sunset.jpg) |
| Blue hour 19:00 | ![Before blue](environment/before/blue.jpg) | ![After blue](environment/after/blue.jpg) |
| Night 23:00 | ![Before night](environment/before/night.jpg) | ![After night](environment/after/night.jpg) |

The following views keep camera settings identical within each pair. Parentheses give x, z, distance, tilt and yaw. All use noon except the two Focus rows. The stress test uses this [30-building world](environment/settlement.json), which includes intentionally overlapping wings.

| View | d2befae | Updated |
| --- | --- | --- |
| Foliage (4.9, −2.1, 12, 0.13, 0.45) | ![Before branches](environment/before/branches.jpg) | ![After branches](environment/after/branches.jpg) |
| Facade (−1, 0, 10, 0.17, 0.5) | ![Before beams](environment/before/beams.jpg) | ![After beams](environment/after/beams.jpg) |
| Garden (−3.75, 2.6, 11, 0.43, −0.15) | ![Before flowers](environment/before/flowers.jpg) | ![After flowers](environment/after/flowers.jpg) |
| Fence (−4, 3.5, 12, 0.4, 1.8) | ![Before birds](environment/before/birds.jpg) | ![After birds](environment/after/birds.jpg) |
| Water (5.5, 4, 12, 0.5, 1.42) | ![Before pond](environment/before/pond.jpg) | ![After pond](environment/after/pond.jpg) |
| Meadow (−1, 3, 39, 0.51, −0.87) | ![Before meadow](environment/before/meadow.jpg) | ![After meadow](environment/after/meadow.jpg) |
| Settlement (0, 0, 46, 0.83, 0.25) | ![Before town](environment/before/town.jpg) | ![After town](environment/after/town.jpg) |
| Focus 17:00 (0, 0.72, 21, 0.112, 0.35) | ![Before focus](environment/before/focus.jpg) | ![After focus](environment/after/focus.jpg) |
| Low power 23:00 (0, 0.72, 21, 0.112, 0.35) | ![Before low](environment/before/low.jpg) | ![After low](environment/after/low.jpg) |
| Portrait (saved view) | ![Before phone](environment/before/phone.jpg) | ![After phone](environment/after/phone.jpg) |

The three sheep pairs above use the same export at noon in a separate camera harness. The earlier camera normally aims 2.12 units above ground. I set a lower target in both versions and checked the resulting eye and aim coordinates against each other. Grazing uses (−5.94, 3.9, 4.9, 0.21, 0.05) at height 0.46. Rest uses (−3, 9, 3.5, 0.243, 0.66) at height 0.33. The bank uses (8.32, 0, 6.7, 0.21, −0.65) at height 0.49 after 90 simulation steps of 1/60 second. New clearance rules change animal positions even in the same save.

## Detailed inspection

These additional close-ups use the development scene with a camera aimed at each subject. They show the new rigs and behaviours in the original meadow. The recorded sequences helped check foot planting, wing folding, posture changes, moving water, wind, construction and camera motion. I reviewed sampled frames across the clips, denser sequences during walking and takeoff, and audio excerpts. During iteration I adjusted leg reach, grazing clearance, wing pose and flower geometry. A second sheep crossed the first resting close-up, so I recorded it again from the other side.

| | |
| --- | --- |
| ![Standing](environment/detail/standing.jpg) | ![Grazing](environment/detail/graze.jpg) |
| ![Walking](environment/detail/walk.jpg) | ![Lying down](environment/detail/rest.jpg) |
| ![Perched swallow](environment/detail/perch.jpg) | ![Swallow in flight](environment/detail/swallow.jpg) |
| ![After takeoff](environment/detail/flight.jpg) | ![Swimming mallards](environment/detail/duck.jpg) |
| ![Butterfly near the flowers](environment/detail/flutter.jpg) | ![Rabbit in cover](environment/detail/rabbit.jpg) |

## Regression results

The [README](../README.md#verification) lists the commands. TypeScript, ESLint and the production build passed. Vitest passed 37 tests in four files, including 11 [environment tests](../tests/environment.test.ts). These exercise the complete sheep state set, ground contact during a walk, separation, recovering from a cottage placed on a sleeping sheep, unsuitable terrain, perch loss, flight clearance, changing water levels, habitat availability, seeded mesh coordinates across save round-trips, camera clearance, seven lighting states and disposal of a streamed skin.

Playwright passed all 15 tests against the production build, five each in Chromium, Firefox and WebKit. They cover construction and editing, strokes, narrow layout, openings, file transfer, grips, cancellation, history, persistence, lighting, Focus and power controls. The browser performance measurements below are Chromium only. Vite reports a 733.80 kB minified main chunk, 206.20 kB gzip, up from 193.86 kB gzip. The 500 kB chunk warning remains. Review images and videos stay outside the runtime build.

## Measurements

Apple M2 Pro, 16 GB unified memory, Chromium with ANGLE Metal, 1440 × 900 CSS pixels at device scale 2. Balanced caps the drawing buffer at 1872 × 1170. Low power uses 1152 × 720. The [benchmark](../scripts/benchmark.mjs) samples intervals between default framebuffer colour clears. Counts include submitted shadow and reflection work. GPU completion times, displayed refreshes, battery consumption and temperature were not measured.

| Production sample | Frames | FPS | Median ms | p95 ms | p99 ms | Median draws | Median triangles |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Editor, daylight | 299 | 60.0 | 16.7 | 17.9 | 18.3 | 524 | 840,600 |
| Editor, night | 299 | 60.0 | 16.7 | 18.2 | 18.7 | 509 | 832,785 |
| Focus, night, transit and hold | 1,799 | 60.0 | 16.7 | 17.9 | 18.4 | 445 | 740,998 |
| Focus, low power | 149 | 30.0 | 33.3 | 36.3 | 37.4 | 461 | 756,171 |
| Default world, wildlife active, 12 seconds | 719 | 60.0 | 16.7 | 17.8 | 18.2 | 524 | 840,600 |
| 30 buildings | 359 | 60.0 | 16.7 | 17.9 | 18.5 | 753 | 3,090,733 |
| Moving Focus, daylight | 239 | 60.0 | 16.7 | 17.7 | 18.3 | 500 | 824,307 |
| Stationary Focus, daylight | 479 | 60.0 | 16.6 | 17.9 | 19.3 | 494 | 790,542 |

An earlier run immediately after the sustained test gave 60 FPS in the first three modes and 28.6 FPS in low power with a 50.7 ms p95. The low-power target is a cap. The new scene trades fewer triangles for more draws. With the identical workload on d2befae the starter submitted 1,017,889 triangles in 438 draws and the settlement submitted 3,292,778 in 679 draws. Both averaged 60 FPS.

### Continuous manipulation and switching

The workloads script uses five 48-step width drags, three 60-step moves, a 42-step terrain stroke, and four round trips between the starter and settlement. Regeneration times measure the CPU work recorded by the scene. Short samples include release and settling time. Averages can exceed 60 slightly because the measurement uses submission intervals.

| Operation | Regenerations | FPS | Frame p95 ms | Regeneration p95 ms | d2befae regeneration p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Width | 245 | 60.0 | 30.1 | 11.9 | 4.8 |
| Move | 183 | 60.0 | 21.4 | 8.9 | 3.9 |
| Sculpt | 23 | 60.4 | 31.2 | 14.4 | 23.7 |
| Switch worlds | 8 | 16.1 | 426.8 | 411.4 | 381.1 |

The most expensive operation remains rebuilding a dense world. The eight switches produced eight intervals over 25 ms. Width and move regeneration also cost more than on the reviewed build. Forced collection outside the measurement windows showed 13 MiB of JavaScript heap in the settlement both before and after the eight changes. The live buffer count changed from 2,545 to 2,518. These samples do not rule out every leak.

### Sustained Focus

The [endurance test](../scripts/endurance.mjs) started a normal 25-minute Focus session with automatic daylight, sound and the moving director in the production build. It observed the timer change from 25:00 to **Short break, 05:00** at 1,501.27 elapsed seconds. No clock acceleration, forced garbage collection, page errors, GL errors or context losses were recorded. Some early minutes overlapped separate capture work.

After the initial 1.21-second warm-up, 88,261 intervals spanned 1,500.06 wall seconds, **58.84 FPS by wall time**. The browser performance clock reported **59.99 FPS**, 16.7 ms median, 18.1 ms p95, 20.2 ms p99 and 20 intervals above 25 ms. The final minute contained only 1,859 frames, equivalent to about 31 seconds of browser timing. The log cannot establish why the clocks diverged. The timer completed, but there is no evidence of continuous 60 FPS through that gap.

| Minute | Frames in that minute | p95 ms | JS heap MiB | Backing storage MiB | GL buffers | GL textures |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 3,601 | 18.1 | 38 | 72 | 2,420 | 11 |
| 5 | 3,600 | 19.2 | 40 | 72 | 2,551 | 11 |
| 10 | 3,600 | 17.9 | 31 | 72 | 2,570 | 11 |
| 15 | 3,600 | 18.0 | 28 | 72 | 2,612 | 11 |
| 20 | 3,600 | 17.9 | 17 | 72 | 2,617 | 11 |
| 24 | 3,600 | 17.9 | 18 | 72 | 2,642 | 11 |
| 25 | 1,859 | 21.6 | 22 | 72 | 2,654 | 11 |

Sampled heap varied between 17 and 41 MiB. Buffer counts rose in steps as the camera explored the scene and had not reached a demonstrated final plateau. Counts are instrumented creations less deletions, not GPU byte totals. There was no hour-long run or battery or thermal test.

## Remaining limits

- Grass and foliage use inexpensive geometry. Thin cutouts can shimmer and the spray planes become visible at extreme magnification. The lens and depth edges can show faint stippling.
- Navigation samples local space. A building placed directly on a sheep can intersect it briefly while it escapes. Reduced motion can reseat a stranded animal. Complete enclosure, extreme slopes and tightly packed scenery can defeat local clearance. Birds currently perch on posts and wall caps only.
- The nearest water elevation receives a planar reflection. Other levels and low quality use sky colour. Fast camera movement can reveal the interval between mirror updates. Lighting uses local approximations and four nearby lamps.
- The camera scores sampled paths. A moving animal may leave a composition during a hold. Dense foliage or unusual overlapping roofs can still obscure a view or leave imperfect cuts. A large world change can cause a visible pause.
