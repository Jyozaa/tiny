# Production measurements

Apple M2 Pro, 16 GB, Chromium ANGLE Metal, Balanced, 1440 × 900 at device scale 2, initial 1872 × 1170 buffer. Frame submission intervals, including mirror and shadow work. No display latency measurement. Run npm run build then node scripts/benchmark.mjs --dense and repeat with --workloads, then node scripts/lens.mjs. Keep other GPU workloads idle.

Recovered bcc1ad8 measured 59.8 fps during town width editing, 265 intervals, 16.6 ms median, 22.1 p95, 24.7 p99, two over 25 ms, regeneration p95 6.8 ms, 719 draws and 2,254,635 triangles. The workshop recorded 33 ms p95 before the uncommitted changes. Initial workload and lens samples overlapped browser testing and are excluded from comparisons.
Isolated lens medians for day, night and moving Focus were 9.351, 9.511 and 9.590 ms. These GPU queries include the full final draw. The earlier workshop reported about 6 ms.

The isolated recovered workloads measured 17.7 ms garden p95, 18.0 ms in the 30-building settlement (641 draws, 3,061,046 triangles), 81.6 ms over eight world changes, 14 MiB heap after collection on both sides of that exercise, 18.0 ms ordinary resize and move, 33.0 ms sculpt, 17.8 ms moving and 17.6 ms stationary Focus. The short sculpt sample is particularly sensitive to a few intervals.

First revised build (index-Bs_qmjSz.js) measured 18.0 ms p95 dense resize, 23.7 ms p99, 2 of 254 over 25 ms, 6 ms regeneration p95, 719 draws, 2,381,359 triangles. More geometry, unchanged draw count. A real-time 25-minute production session began on that build before the subsequent picker fix. Other browser verification runs overlap that session.

The width and height handles project existing cut positions. They add DOM buttons only while editing, with no extra WebGL draw. The recording includes capture and encoding overhead and is not a timing benchmark.

The development resource probe on the junction build plateaued at 2,297 live GL buffers and 528 geometries after the first camera sweep. Two more sweeps allocated no new buffers. Twelve insert, modify and remove cycles returned to those counts and zero retiring groups, allocating and freeing 4,812 buffers. Stable counts still involve substantial allocation churn.
