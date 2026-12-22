# Production measurements

Apple M2 Pro, 16 GB, Chromium ANGLE Metal, Balanced, 1440 × 900 at device scale 2, initial 1872 × 1170 buffer. Frame submission intervals, including mirror and shadow work. No display latency measurement. Run npm run build then node scripts/benchmark.mjs --dense and repeat with --workloads, then node scripts/lens.mjs. Keep other GPU workloads idle.

Recovered bcc1ad8 measured 59.8 fps during town width editing, 265 intervals, 16.6 ms median, 22.1 p95, 24.7 p99, two over 25 ms, regeneration p95 6.8 ms, 719 draws and 2,254,635 triangles. The workshop recorded 33 ms p95 before the uncommitted changes. Initial workload and lens samples overlapped browser testing and are excluded from comparisons.
Isolated lens medians for day, night and moving Focus were 9.351, 9.511 and 9.590 ms. These GPU queries include the full final draw. The earlier workshop reported about 6 ms.

The isolated recovered workloads measured 17.7 ms garden p95, 18.0 ms in the 30-building settlement (641 draws, 3,061,046 triangles), 81.6 ms over eight world changes, 14 MiB heap after collection on both sides of that exercise, 18.0 ms ordinary resize and move, 33.0 ms sculpt, 17.8 ms moving and 17.6 ms stationary Focus. The short sculpt sample is particularly sensitive to a few intervals.

First revised build (index-Bs_qmjSz.js) measured 18.0 ms p95 dense resize, 23.7 ms p99, 2 of 254 over 25 ms, 6 ms regeneration p95, 719 draws, 2,381,359 triangles. More geometry, unchanged draw count. A real-time 25-minute production session began on that build before the subsequent picker fix. Other browser verification runs overlap that session.

The width and height handles project existing cut positions. They add DOM buttons only while editing, with no extra WebGL draw. The recording includes capture and encoding overhead and is not a timing benchmark.

The development resource probe on the junction build plateaued at 2,297 live GL buffers and 528 geometries after the first camera sweep. Two more sweeps allocated no new buffers. Twelve insert, modify and remove cycles returned to those counts and zero retiring groups, allocating and freeing 4,812 buffers. Stable counts still involve substantial allocation churn.

## Stable roof and fitting build

Measured index-1r3LbRhy.js on AC after closing the endurance browser. Balanced, same hardware and canvas. All figures below are p95 intervals in milliseconds. The recovery column is the first isolated run. The build adds about 4.1% submitted triangles to the static settlement at the same 641 draws. Differences of a millisecond or two in a single run should be treated cautiously.

| Activity | Recovered | Revised |
| --- | ---: | ---: |
| Garden | 17.7 | 19.2 |
| 30 buildings | 18.0 | 19.6 |
| Dense width | 22.1 | 18.9 |
| Ordinary width | 18.0 | 19.0 |
| Move | 18.0 | 17.6 |
| Sculpt | 33.0 | 33.6 |
| Eight world changes | 81.6 | 72.8 |
| Moving Focus | 17.8 | 18.2 |
| Stationary Focus | 17.6 | 18.7 |

Dense resize measured 59.8 fps, 259 intervals, 16.6 median, 23.0 p99 and two over 25 ms. Regeneration p95 was 5.9 ms. 719 draws, 2,387,059 triangles during dense resize. The static settlement submitted 3,187,668. Collected heap stayed at 14 MiB through the switch test. The 54-interval sculpt sample had four intervals over 25 ms. It misses the goal.

The AC lens query reported 5.975, 5.898 and 5.542 ms. During the long session on battery, a temporary control with only a texture read and tone mapping still reported 9.332, 9.472 and 9.150 ms. An alternative split loop was also around 9 ms. These control runs overlapped the long session. The query is sensitive to conditions and cannot isolate a shader regression here. No optical quality was removed or shader optimization claimed.

## Real-time Pomodoro

On index-Bs_qmjSz.js, 79,747 intervals, 53.16 wall fps, 16.8 ms median, 33.6 p95, 35 p99, 73.8 maximum, one over 50. The Short break UI appeared after 1,500,067 ms, 67 ms past the intended transition. No errors, hidden periods or context loss. The day cycle and moving camera ran throughout. Other tests shared the GPU for parts of the session. This was an endurance test, not a clean speed comparison.

[Per-minute observations](cottage/focus/session.csv) show p95 between 17.7 and 20 ms through minute 17. A 30 fps limit appeared during minute 18. On battery below 20%, a separate blank Chromium page also delivered 30.00 animation frames/s. AC power was connected by the end. Minute 25 returned to 60 fps and 19.7 ms p95. No system power settings were changed. The 25 minute samples show 13–28 MiB JS heap and 111 MiB backing storage. Textures stayed at ten. Geometries rose from 446 to 506 and live buffers from 1,952 to 2,203 as more of the world came into view. The repeated camera and edit probe plateaued again on the revised build. These tests cannot rule out slow leaks.

## Scope of the cottage style checkpoint

Performance testing stopped at the user's request. The last AC control, collected before that change in scope, used the recovered bcc1ad8 build (index-CamT3eUf.js). Dense editing, sculpting and world changes measured 18.1, 33.7 and 73.3 ms p95 respectively, compared with 18.9, 33.6 and 72.8 ms on 84bf65e. These samples show similar results and do not establish a speedup. Both builds predate the new cottage palette, materials and garden edges. There are no timing claims for the style checkpoint.

The roof, arch and paint checkpoint was checked with gameplay cases only. No new performance runs were requested or made.

Tower, terrain, lighting and weathering work has gameplay and visual evidence only. The historical timing comparisons do not cover these changes.

Shared ridge editing and the recessed gate were verified with construction gestures, geometry checks, captures and save round trips. Performance testing remains paused by request.
