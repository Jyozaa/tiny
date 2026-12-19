# Verification of the second pass

## Reproduce the checks

Run the [README commands](../README.md#verification) on a clean install. Tested with Node 26.8.1, npm 11.19.0 and Playwright on a MacBook Pro with Apple M2 Pro.

| Check | Result |
| --- | --- |
| Strict TypeScript and ESLint | Passed |
| Vitest | 21 passed in two files |
| Production Playwright | 12 passed in 44.9 s, four workflows each on Chromium, Firefox and WebKit |
| Vite production build | Passed. The main bundle is 691.02 kB minified and 189.84 kB gzip. Vite warns about the chunk exceeding 500 kB. |

The tests exercise geometry buffers, rotated cuts, attachment and suppression of openings, stair clearance, retargeted animation, cleanup, legacy worlds, editing, history, camera paths and deadline reconciliation. Browser workflows cover placement and editing, an interrupted drag, one-step undo and redo, file transfer, persistence, portrait layout, timer controls and stationary camera recall. Node reports that localStorage is unavailable in the unit-test environment. The browser tests use real browser storage.

## Visual and interaction evidence

- Compare [the previous manor](screenshots/before.jpg) and [the same imported save](screenshots/matched.jpg) at 1280 × 800. Both use the saved time, camera settings, dimensions, seeds and colours. The new camera targets a slightly lower point. Look at the courses under the ridge, the gable windows, canopy edges, ground and reflection. [The new starting world](screenshots/day.jpg) is a separate design choice.
- [Previous recording](recordings/before.mp4) and [revised recording](recordings/final.mp4) follow the same tool sequence. The old run uses sliders. The revised run uses [projected handles](screenshots/handles.jpg). The resulting proportions differ. The recordings use browser video and a separate Web Audio capture muxed with approximate alignment. Frame sampling and audio review included both runs.
- In the revised clip, see placement and repeated width, storey and roof changes around 2–8 seconds, then sculpting, relocation, connecting a tower, a curved fence, flowers and pond, undo and redo, orbit and focus. The roof tracks the walls during the drag. Crossing a storey threshold still inserts or removes a row. After the camera settles, the timer, grass and sheep continue moving. The first audio mix made the repeated impacts too prominent. A second pass softened the initial noise and spaced the quieter drag samples further apart.
- [Meadow](screenshots/meadow.jpg), [garden](screenshots/garden.jpg), [hillside](screenshots/hill.jpg), [elevated gate](screenshots/gate.jpg), [dense settlement](screenshots/town.jpg) and [close view](screenshots/close.jpg) cover ground transitions, roofs, towers and support geometry. An early gate cut sliced adjoining towers to the ground. The corrected cut ends at the raised deck.
- [Morning](screenshots/dawn.jpg), [dusk](screenshots/sunset.jpg), [night](screenshots/night.jpg), [portrait](screenshots/phone.jpg), [focus](screenshots/focus.jpg) and [camera transition](screenshots/track.jpg) show lighting, reflections and framing. Foliage can still cover part of a facade during transitions.

## Performance

Chromium on Metal, 1440 × 900 CSS pixels, device scale 2, balanced pixel ratio cap 1.3. The old build was 58be878. The new production measurements preceded the final synchronous handle placement and arcade cut fixes. Repeated the affected regression tests and gate inspection after those fixes. The benchmark used the same original exported manor for both runs and added 25 volumes to that save for the larger scene.

Counted time between default-framebuffer colour clears, including work between frames. Static samples lasted five seconds after a settling period. Focus ran for 12 seconds before and 90 seconds afterward. Low power capped pixel ratio at 0.8. Active samples include edits and releases. The sculpt sample includes 500 ms after release. Average FPS can hide long frames.

Draws and triangles are medians across WebGL submissions between clears, including shadow work. Intermittent reflection passes may fall outside the median. Buffers are live WebGL buffer counts at sample end. Heap is JS MiB after forced collection. These counts cannot establish total GPU memory or multi-hour thermal stability.

| Scenario | Old FPS | New FPS | New frame median / p95 ms | Draws | Triangles | Buffers | Heap MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Opening scene | 60 | 60 | 16.7 / 17.7 | 415 | 1,007,787 | 1,307 | 9 |
| Same imported manor | 60 | 60 | 16.7 / 18.4 | 546 | 1,427,298 | 1,619 | 10 |
| Width, 5 gestures | 59.5 | 59.9 | 16.7 / 20 | 439 | 980,836 | 1,354 | 11 |
| Move, 3 gestures | 60 | 60 | 16.6 / 17.8 | 438 | 978,588 | 1,372 | 11 |
| Raise stroke | 57.1 | 59.4 | 16.3 / 40.6 | 447 | 970,743 | 1,388 | 11 |
| Place and delete 10 towers | 56.4 | 59.6 | 16.6 / 37.7 | 447 | 1,032,808 | 1,392 | 11 |
| Switch worlds 6 times | 16.4 | 18.1 | 16.7 / 241.7 | 443 | 1,022,895 | 1,587 | 12 |
| 30 buildings | 60 | 60 | 16.6 / 18.3 | 661 | 3,286,026 | 2,008 | 13 |
| Moving focus | 60 | 60 | 16.7 / 18.3 | 440 | 1,227,670 | 2,000 | 12 |
| Low power | 30 | 30 | 33.1 / 36.3 | 363 | 1,138,974 | 2,000 | 12 |

### Interactive cost

All timings are in milliseconds. The input proxy starts at the last captured input event before a main framebuffer clear. It includes handling and CPU scene preparation. It does not measure hardware input latency, GPU completion or time to display. Regeneration is the elapsed duration of scene sync including field indexing, affected batch construction and disposal. Only the new code records it.

| Action | Old input median / p95 | New input median / p95 | New regeneration median / p95 |
| --- | ---: | ---: | ---: |
| Width, 5 gestures | 5.1 / 6.7 | 4.9 / 6.2 | 3.8 / 4.7 |
| Move, 3 gestures | 1.3 / 2.9 | 4.9 / 5.6 | 3.7 / 4.4 |
| Raise stroke | 1.5 / 2.1 | 17.3 / 30.8 | 17.4 / 22 |
| Place and delete 10 towers | 44.1 / 56.4 | 33.8 / 53.3 | 28.3 / 43.1 |
| Switch worlds 6 times | 227.4 / 384.3 | 210.3 / 244.3 | 216.6 / 217.1 |

Movement and sculpting now perform geometry work during the gesture. The previous version deferred much of that work until release. The first live sculpt trial took 20.5 ms median to regenerate. Reusing an apron of terrain samples for normals and splitting central tiles reduced that to 17.4 ms. Long strokes and world switching remain the largest stalls. Ten construction/deletion cycles added four live buffers and no measurable whole MiB of collected heap compared with the preceding sample. Results describe this device and these scenes. Physical mobile devices, other GPUs and hours-long sessions remain unverified.

## Trade-offs

The local overlay of convex cuts accommodates common junctions without requiring a general Boolean engine. Deeply interleaved roofs and extreme terrain can still show seams or steep approaches. Edited batches are rebuilt locally. Compatible ranges follow their previous displayed positions. Incompatible topology swaps directly. The shader and shadow budget favours filtered directional shadows, contact tint, four local lights and a 448 × 288 reflection for the nearest pond height. Low graphics uses a sky approximation. The renderer omits full-screen occlusion and optical blur.
