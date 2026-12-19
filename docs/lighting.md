# Briar Glen lighting comparison

The left column shows [the baseline](https://github.com/Jyozaa/tiny/commit/b40a6e8b908e1fa13e99eeaf1bb9c81d00c114e1). The right column shows [the revised renderer](https://github.com/Jyozaa/tiny/commit/a8af06e). Click either image for the full 1280 × 800 capture.

Both runs used Chromium, Balanced graphics, device scale 1 and reduced motion. The first run saved the [178-item starter world](lighting/briar-glen.json) before any renderer changes. The second imported that file through **Worlds → Import**. The building geometry, layout, plant positions and camera are shared. The camera targets X 0 and Z 0.72 with yaw 0.35, tilt 0.389 and distance 25.8. With cycling off, set Time, close the panel and allow about three seconds for the light to settle. Reduced motion keeps the sheep, smoke and wind in place.

| Before | After |
| --- | --- |
| **07:00 · Morning** ![Previous morning](lighting/before/morning.jpg) | **07:00 · Morning** ![New morning](lighting/after/morning.jpg) |
| **12:00 · Midday** ![Previous midday](lighting/before/midday.jpg) | **12:00 · Midday** ![New midday](lighting/after/midday.jpg) |
| **15:00 · Afternoon** ![Previous afternoon](lighting/before/afternoon.jpg) | **15:00 · Afternoon** ![New afternoon](lighting/after/afternoon.jpg) |
| **17:00 · Golden hour** ![Previous golden hour](lighting/before/golden.jpg) | **17:00 · Golden hour** ![New golden hour](lighting/after/golden.jpg) |
| **18:00 · Sunset** ![Previous sunset](lighting/before/sunset.jpg) | **18:00 · Sunset** ![New sunset](lighting/after/sunset.jpg) |
| **19:00 · Blue hour** ![Previous blue hour](lighting/before/blue.jpg) | **19:00 · Blue hour** ![New blue hour](lighting/after/blue.jpg) |
| **23:00 · Night** ![Previous night](lighting/before/night.jpg) | **23:00 · Night** ![New night](lighting/after/night.jpg) |

## What to look for

- **Morning and midday** — At 07:00 the roof catches the sun, while the plaster stays cool and the trees fade into mist. At noon, compare the chimney courses, the shade beneath the eaves and the meadow behind the fence.
- **Afternoon through sunset** — Watch the shadow travel across the front path and the warm light retreat to the crown edges. The pond picks up the warm horizon. At 18:00 the window lights come on against a rose sky.
- **Blue hour and night** — Blue hour has a lavender background. Later the blue of the moon separates the overlapping roof courses from the tree silhouettes. The porch lamp lights the stone arch and the lower windows reflect in the pond.

Full-resolution review exposed streaks in early foliage shading and timber grain on the gable infill. Three-dimensional noise and separate material tags fixed those. Comparison at a lower angle led to a reduction in distant light scatter. I also checked intermediate images at 17:30, 18:30, 23:54 and 00:06 for abrupt changes around sunset and midnight.

[Golden hour in Focus](lighting/focus.jpg) · [Night in Focus](lighting/moon.jpg) · [Low power](lighting/low.jpg) · [Phone controls](lighting/phone.jpg)

## How the renderer works

- The sky, reflected sky, directional light, hemisphere fill, atmospheric scatter, lamps and exposure interpolate together in linear light. The sun shadow camera follows the view on a texel grid. Vegetation uses a wider PCF filter than architecture.
- Opaque buildings retain Three.js standard shading. A one-byte vertex tag lets stone, tile and timber vary roughness and relief within a draw. Clipped vertices inherit the original surface. Local ground colour and an approximation of reflected meadow light ground the buildings.
- Diffuse foliage remains inexpensive. World-space leaf variation, grazing-angle cutouts, light transmission and brighter blade tips break up the crown and grass. The pond combines a clipped mirrored camera with sky colour, a wave normal and angle-dependent reflection.
- On supported Balanced and High settings, the scene renders to a multisampled half-float buffer. A single fullscreen draw samples depth for local occlusion and selective blur, gathers bright warm highlights, then applies neutral tone mapping and display conversion. Focus increases the maximum blur radius from 2.1 to 4.7 buffer pixels and lifts exposure by up to 4.3%. UI text stays sharp.

## Verification and performance

Strict TypeScript, ESLint, 26 Vitest tests and the Vite production build passed. All 15 Playwright cases passed in 56.9 seconds across Chromium, Firefox and WebKit. The immediate reload case also passed three successive Chromium runs after the IndexedDB commit fix. The main JS bundle is 701.12 kB minified, 193.86 kB gzip. Vite warns about the 500 kB chunk threshold.

Run the [README commands](../README.md#verification) including `node scripts/benchmark.mjs`. The benchmark uses a fresh starter scene, motion enabled, the production build, a 1440 × 900 viewport and device scale 2. Chromium reported Apple M2 Pro through ANGLE Metal. Balanced used a 1872 × 1170 drawing buffer, Low power 1152 × 720. Each sample follows 1.55 seconds of settling. FPS measures time between default-framebuffer colour clears, including work between frames. It measures submissions rather than display scanout.

| Mode | Seconds | Before FPS | After FPS | Median ms | p95 ms | p99 ms | Median draws |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Editor at 14:00 | 5 | 60 | 60 | 16.6 | 18.7 | 20.2 | 438 |
| Night editor | 5 | 60 | 60 | 16.7 | 18.8 | 20.3 | 433 |
| Moving Focus at night | 30 | 60 | 60 | 16.6 | 19.6 | 21.5 | 389 |
| Low power in Focus | 5 | 30 | 30 | 33.4 | 35.4 | 36.0 | 455 |

The earlier Focus sample ran for 12 seconds. The later run covered 1,799 intervals with none above 25 ms. Draw counts vary with camera position, world seeds and mirror refreshes. These short samples do not measure battery life, sustained thermal behaviour or the cost of editing a large village.

A separate GPU experiment bracketed the final screen clear and draw with WebGL timer queries. A control run replaced the effect shader with a plain texture read and the same tone mapping. Across 179 valid samples per mode, median timings with effects versus control were 5.17 vs 4.82 ms in the editor, 5.35 vs 4.87 ms at night and 5.29 vs 4.74 ms in Focus. The observed difference was about 0.34–0.55 ms. Driver scheduling can include earlier work in a timer interval. The comparison keeps the offscreen target and MSAA resolve in both runs, so it estimates the incremental shader cost only.

## Limits

Screen-space occlusion cannot account for hidden geometry. Depth blur can soften thin silhouettes and the water reads depth from the bed below. Local lamp illumination is limited to four nearby emitters. Shadowed trees still use grouped crowns and fine leaves can shimmer in motion. Only the nearest pond height receives a 448 × 288 mirrored view, refreshed at most about ten times per second. Low graphics and Low power use sky reflections and skip the lens pass. Browsers lacking floating-point colour attachments also skip the lens pass. See [earlier verification](verification.md) for construction limits and [reference notes](research.md#lighting-study) for the visual study.
