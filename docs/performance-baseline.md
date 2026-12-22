# Production measurements

Apple M2 Pro, 16 GB, Chromium ANGLE Metal, Balanced, 1440 × 900 at device scale 2, initial 1872 × 1170 buffer. Frame submission intervals, including mirror and shadow work. No display latency measurement. Run npm run build then node scripts/benchmark.mjs --dense and repeat with --workloads, then node scripts/lens.mjs. Keep other GPU workloads idle.

Recovered bcc1ad8 measured 59.8 fps during town width editing, 265 intervals, 16.6 ms median, 22.1 p95, 24.7 p99, two over 25 ms, regeneration p95 6.8 ms, 719 draws and 2,254,635 triangles. The workshop recorded 33 ms p95 before the uncommitted changes. Initial workload and lens samples overlapped browser testing and are excluded from comparisons.
Isolated lens medians for day, night and moving Focus were 9.351, 9.511 and 9.590 ms. These GPU queries include the full final draw. The earlier workshop reported about 6 ms.
