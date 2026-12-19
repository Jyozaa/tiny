# Second pass checklist

- [x] Review revision, reference footage, record baseline and isolate interaction costs
- [x] Replace duplicate previews with live geometry, contextual handles and reversible gestures
- [x] Stable facade parts, bevels, roof courses and junctions
- [x] Retarget component motion without whole-object scaling
- [x] Inspect daylight, night bounce, contact and shadow filtering
- [x] Reshape trees, ground cover and shorelines, integrate reflections
- [x] Refine wildlife, wind, smoke and sampled construction audio
- [x] Match toolbar to meshes and remove mandatory inspector workflow
- [x] Check complete camera paths, quiet holds and timer behaviour
- [x] Record production gestures, profile, validate old saves and run all checks

See [measurements, recordings and side-by-side evidence](verification.md). The initial Chromium cancellation test revealed a one-frame delay positioning handles after closing Details. Synchronous projection fixed it. The gate inspection led to a lower clipping plane for elevated structures. Both issues have regression coverage.
