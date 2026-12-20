# Briar Glen construction review

The starting point was [02ee707](https://github.com/Jyozaa/tiny/commit/02ee70747b5e9cab14365b3d03b17f2e75493714). The completed application code is in [0dd0305](https://github.com/Jyozaa/tiny/commit/0dd0305). [Watch the production recording](construction/build.mp4) or open a JSON file below with **Worlds → Import**.

![A connected wing with a continuous slope and narrower windows beside the junction](construction/after/cottage.jpg)

## What changed

The [public trailer](https://store.steampowered.com/app/2198150/Tiny_Glade/), [developer updates](https://steamcommunity.com/app/2198150/allnews/), [player screenshots](https://steamcommunity.com/app/2198150/screenshots/), [discussions](https://steamcommunity.com/app/2198150/discussions/) and [community builds](https://www.reddit.com/r/TinyGlades/) informed three design choices. Keep the far wall fixed when pulling a face, let the player see the finished shape during the gesture and let paths change the architecture they cross. All geometry, controls and material sounds are original. See [asset origins](assets.md).

- **Placement and selection.** The former single placement size and pixel deltas made proportioning buildings awkward from oblique views. Click still works. Drag draws a live footprint from a corner. Shape, Roof and Base expose different handles. A camera snapshot, local axis and ray-plane intersection drive each pull. A nearly end-on axis uses a distance-scaled fallback. Rotation uses a horizontal plane. Handles support arrow keys and avoid the compact inspector.
- **Building relationships.** Placement, facade picking and generation share bay rules. A wing aligns its high side to a selected cottage wall. Bays retain version 1 addresses across changes in width and storey count. Narrow clearances take smaller windows. Jambs, stairs and approaching paths are checked against terrain, water, walls and neighbouring massing. Suppression leaves the saved overrides intact.
- **Roofs and materials.** Gables, offset ridges and lean-tos share curved sections with the infill. Four-sided hip beds carry tapered courses and capped edges. The convex cutter now accounts for ridge offsets, hip slopes, eaves, tower taper and raised openings. Local variations include segmented door arches, shutters, window bars, twin pots, finishes, palettes and proportions. Tower spires and parapets remain available.
- **Ground and passages.** The foundation samples the footprint and drops buried courses. Lower stones step into banks. A raised entrance keeps its sampled stair run. Explicit Archway creates a through passage with piers, soffit, radial stones and spandrels. A road across a tall stone boundary can form a smaller gate. Initial screenshots showed air between the tower and wall. Bisecting the entering span seats it in the masonry.
- **Motion.** The old animation could skip a changed course or leave cut edges behind. Matching ranges now start at the displayed positions, including on rapid reversal. Cut vertices follow the interpolated edges in generation order. Changed topology gets a short material-specific settle. Manual removal of fittings by blanking a bay or disabling a chimney filters the old batch in place. Complete removal lowers the assembly over 190 ms. Undo releases a retiring copy before restoring it. Drag sounds are quantized and throttled, with separate ceramic, wood, stone and soil responses.
- **Environment.** Restored the full warped crowns and canopy shading from [d2befae](https://github.com/Jyozaa/tiny/commit/d2befaea87d38524f98dcbe06706cc8f04dea819). Kept the meadow, pond, seven lighting conditions and existing animals. Added surface locks to the fleece, longer behavioural cycles, a worksite margin, duck wing layers, jointed rabbit paws, less regular butterfly movement and ridge perches. The first moving Focus shot considers the last edited structure and its roof height. The timer still starts explicitly.

## Visual evidence

These are paired 1280 × 800 production captures with the same exported world, camera and time. Reduced motion holds the scene for stills. The old loader ignores the new profile and passage fields. The seven compositions were laid out with scripted Playwright pointer gestures and inspector inputs in the shipping application. They were visually reviewed by comparing the resulting images. The frame p95 column is a separate two-second animated sample at 1440 × 900 CSS pixels on battery. Every scene averaged 30 submissions per second in that run.

| Importable world | Old | New | What to inspect | p95 ms | Median draws |
|---|---|---|---|---:|---:|
| [Cottage](construction/worlds/cottage.json) | [Before](construction/before/cottage.jpg) | [After](construction/after/cottage.jpg) | High edge, reduced jambs and timber | 34.3 | 455 |
| [Hillside](construction/worlds/hillside.json) | [Before](construction/before/hillside.jpg) | [After](construction/after/hillside.jpg) | Sculpting before and after placement, steps to stone path | 34.3 | 450 |
| [Gatehouse](construction/worlds/gatehouse.json) | [Before](construction/before/gatehouse.jpg) | [After](construction/after/gatehouse.jpg) | Clear road beneath the vault, tower contacts | 34.7 | 445 |
| [Court](construction/worlds/court.json) | [Before](construction/before/court.jpg) | [After](construction/after/court.jpg) | Boundary arch and adjoining roof heights | 34.2 | 415 |
| [Village](construction/worlds/village.json) | [Before](construction/before/village.jpg) | [After](construction/after/village.jpg) | Angled houses, tree and twilight colour | 34.4 | 507 |
| [Towers](construction/worlds/towers.json) | [Before](construction/before/towers.jpg) | [After](construction/after/towers.jpg) | Cone, parapet and multi-roof junction | 36.6 | 483 |
| [30 structures](construction/worlds/town.json) | [Before](construction/before/town.jpg) | [After](construction/after/town.jpg) | Repetition, chimney and roof variation | 35.6 | 727 |
| [Original glen](lighting/briar-glen.json) | [Before](construction/before/meadow.jpg) | [After](construction/after/meadow.jpg) | Restored tree silhouettes and pond | — | — |

![Gatehouse with path and towers](construction/after/gatehouse.jpg)

The [41.56-second recording](construction/build.mp4) includes the original Web Audio mix. The opening 13 seconds cover drawing, width, depth, height, rotation, roof rise and bow, a wing, deletion, undo, redo, sculpting and tower placement. Focus follows at golden hour. The last ten seconds show a second meadow, path, archway, hip and walls. No playback speed change was applied. Frame sampling around deletion exposed an early roof collapse and the resize sequence showed an obscured rotation handle. Both were revised before recording again.

## Verification and performance

TypeScript and ESLint passed. Vitest passed 46 tests. Playwright passed 18 tests, six each in Chromium, Firefox and WebKit. The production build passed with Vite's large chunk advisory. Main JavaScript was 750.36 kB, 212.54 kB gzip. New checks cover rotated and elevated gestures, opposed edges, all four wing directions, cut interpolation, bay identity, migration, history, arch clearance, foundations, deletion, wildlife and Focus.

Apple M2 Pro, 16 GB, Chromium with ANGLE Metal, 1872 × 1170 Balanced drawing buffer. The counters measure submission intervals at the default framebuffer colour clear. They include offscreen rendering work and do not measure physical presentation. The later short runs were on a discharging battery. Even the empty editing workload ran at a 33.3 ms median cadence. These samples do not establish 60 FPS editing.

| Workload | Submissions/s | Frame p95 ms | Regeneration p95 ms | [Previous p95](environment.md) ms |
|---|---:|---:|---:|---:|
| Day / night | 30 / 30 | 34.4 / 34.3 | — | — |
| Continual wildlife | 30 | 34.5 | — | — |
| Previous 30-building fixture | 30 | 35.2 | — | — |
| Width | 30 | 34.8 | 6.8 | 11.9 |
| Move | 30 | 35.6 | 7.1 | 8.9 |
| Sculpt | 30.1 | 46.3 | 15.7 | — |
| Eight world changes | 28 | 99.9 | 76.0 | 411.4 |
| Moving / stationary Focus | 30 / 30 | 34.3 / 34.2 | — | — |
| Low power | 30 | 34.1 | — | — |

Unrelated vegetation now keys on its own data and ground height. Terrain and settled buildings have separate 48 MiB CPU array budgets. The repeated-switch figure includes warm returns. Cold loads can be substantially slower. After forced collection outside the switch samples, JS heap was 14 MiB both times. That excludes typed-array backing stores. The previous dense fixture submitted a median 3,089,420 triangles in 649 draws. The new town submitted 2,269,699 in 727 draws. Their geometry differs.

### GPU investigation and endurance

In a separate instrumented Stage, three sweeps repeated the same 24 views. Live buffers went from 1,505 to 2,340 on lap one. The 835 additions matched first uploads of 469 terrain, 312 tree and 54 other attributes or indices. Laps two and three created zero buffers. Twelve add, remove-chimney and delete cycles then created and freed 4,812 buffers each way. Every cycle ended at 2,340, with 539 renderer geometries and zero retiring objects. This supports first visibility as the explanation for growth on this route.

The real 25-minute Focus session used automatic daylight and the moving camera. It ran after disposal and terrain caching landed, before final refinements to wall ends, openings, world-switch caching and camera framing. Across 90,001 submissions the wall and monotonic averages were both 60.00 FPS. Median was 16.6 ms, p95 18.7 ms, p99 21.2 ms and maximum 34.9 ms. Nineteen intervals exceeded 25 ms and none exceeded 50 ms. Minute medians ranged from 171 to 397 draws and 426,804 to 1,084,170 triangles. Heap ranged from 12 to 46 MiB, ending at 22 MiB. External storage was 77 MiB. Buffers rose from 1,604 at startup to 2,253 in minute seven and stayed there through minute 25. Textures stayed at ten. Zero runtime errors, visibility changes or context losses were detected. Each sampled minute had 3,599–3,601 submissions. The break appeared 200 ms after the deadline, within the 250 ms UI tick. No long measurement gap recurred.

The optional hour run was stopped after three minutes at 13% battery with only 31 minutes of estimated charge. No hour-long, thermal or battery-life conclusion is warranted.

## Reproduction and limits

After the [setup and verification commands](../README.md), run the following as needed.

- `node scripts/construction.mjs` recaptures the checked-in saves. Add `--before=http://127.0.0.1:4514` with the old build served separately. Add `--construct` to replace the fixtures through the UI.
- `node scripts/gameplay.mjs` records the tour using Chromium and FFmpeg.
- `node scripts/benchmark.mjs --scenes` samples the seven worlds. `node scripts/resources.mjs` repeats the GPU trace.
- `node scripts/endurance.mjs` runs the default session. Add `--hour` for a 60-minute timer on external power.

The structures are exterior models. Conservative cuts can leave a lip at extreme pitch changes or coincident surfaces. A wing becomes an independently editable building after placement. It does not stay parented when the original house moves. Very steep or wide road crossings can leave a gap instead of a vault. Sudden construction directly on wildlife can briefly overtake its escape. Dense edits, first loads and world changes can still exceed a frame budget.
