# Verification

Tested on a MacBook Pro with Apple M2 Pro, Node 26.8.1 and npm 11.19.0. Playwright used its bundled Chromium with Metal acceleration, Firefox and WebKit. The Browser plugin was unavailable. The development server ran at http://127.0.0.1:5173 and the automated browser suite exercised the Vite production preview at http://127.0.0.1:4318.

## Final checks

| Check | Result |
| --- | --- |
| TypeScript strict mode, ESLint | Passed |
| Vitest | 14 passed across model, rendering, timer and camera behaviour |
| Playwright | 9 passed in 37.2 s, three workflows per browser |
| Production build | Passed. Main JavaScript 666.71 kB minified, 180.42 kB gzip. Vite flags the single chunk above 500 kB. |
| Identity, canvas, UI, console | Correct title and controls. No error overlay or application console errors during the final workflows. The narrow viewport test also samples a central rendered screenshot. |
| Manual inspection | Reviewed the Chromium captures below. No critical defect observed in these scenes. |

Tests cover footprint rotation, height adaptation, masonry, colour and roof changes, neighbour masking, staircase clearance, finite buffer values and valid indices, brush coverage, spline edits, history branching, schema handling, camera movement and deadline recovery. A simulated long sleep is checked against stepwise timer progression. Browser runs place and drag buildings, customize a facade, change surface and roof, duplicate, delete, undo, redo, paint paths and hills, switch worlds, export and import, reject malformed files, persist a paused session, resume, skip, change camera mode and return to construction. Node warns about the absence of server-side localStorage in unit tests. Real storage is exercised in the browsers.

## Measurements

Production Chromium, 1440 × 900 CSS pixels at device scale 2, balanced pixel ratio cap 1.3 (1872 × 1170 canvas). After a 700 ms settling period, each sample spanned 300 animation callbacks on a roughly 60 Hz display. Counted colour clears on the default WebGL framebuffer, excluding shadow passes. Frame timing columns measure browser callbacks. Values are rounded to reflect the short sample windows.

| Scene | Rendered FPS | Median callback | 95th percentile |
| --- | ---: | ---: | ---: |
| Starting village | 60 | 16.7 ms | 16.7 ms |
| Moving focus camera | 60 | 16.7 ms | 16.7 ms |
| Low-power focus, 0.8 pixel ratio | 30 | 16.7 ms | 16.7 ms |
| Wide view with 30 structures | 60 | 16.7 ms | 16.8 ms |

Low power skips draws between callbacks. Timing samples exclude world generation and edit commits. Ten automated tower placements and deletions took 4.17 seconds including pointer actions and Playwright waits. Live WebGL buffer counts rose from 1,515 to 1,520 after the ten cycles, then fell to 1,424 after switching between the meadow and village repeatedly. The pooled construction particles allocate buffers on first use. Garbage-collected JS heap measured about 8, 9 and 9 MiB at those checkpoints. These are short stress checks, not a long-session leak guarantee or measurements of total GPU memory.

## Visual audit

Compared the concept and final 1586 × 992 browser capture at native size. Also inspected 1280 × 800 and 390 × 844 layouts.

| Concept or test | Observation and resolution |
| --- | --- |
| Centre manor, spire and right pond | A foreground canopy originally obscured the village. Adjusted camera framing and near-tree fading. |
| Warm ivory controls, pine accents and serif labels | Implemented with Lora and SVG controls. The visible opening text matches “Briar Glen” and “Focus” exactly. |
| Illustrated eight-slot dock | Separate transparent atlas with a pointer, divider and sage selection. Utility controls move up on narrow displays. |
| Portrait landscape | A fixed fog distance hid the village. Fog now follows camera distance. |
| Timber, shingles and foliage | Repaired missing tile patches, gable braces and chimney placement. The editable 3D assets have simpler silhouettes and less surface detail than the painted concept. |
| Hill and boundaries | Reworked stair support depths. Fences and walls reserve entrance space and break at paths. |
| Night and cinematic mode | Checked lit windows, camera transitions, timer legibility and removal of construction UI. Sky colour and haze replace optical blur. |

## Captures

- [Daytime construction, connected manor, curved path, fence, dense planting and pond](screenshots/day.jpg)
- [Empty meadow](screenshots/meadow.jpg) · [Cottage garden](screenshots/garden.jpg) · [Hillside foundations](screenshots/hill.jpg) · [Larger settlement](screenshots/town.jpg)
- [Sunset](screenshots/sunset.jpg) · [Night](screenshots/night.jpg) · [Close-up](screenshots/close.jpg)
- [Wide focus view](screenshots/focus.jpg) · [Water-side transition](screenshots/track.jpg) · [Portrait](screenshots/phone.jpg)

Physical phones, other GPU families, actual multi-hour sleep and prolonged thermal behaviour were not tested. Automated checks cover application errors but do not certify subjective audio quality or every free-form geometric arrangement.
