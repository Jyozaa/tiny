# Briar Glen handoff

Start at bf78833d8b972a881eb2e8b6a71ffcdf9b7b1db1 on origin/main. Fetch found no newer commits. The initial checkout included 836 additions and 179 deletions across 27 files. bcc1ad8 preserves that exact working state. Use it for comparisons. No changes to the tree generator since its restoration in 9c0d77a.

## Milestone 0 · recovery

Reviewed [workshop](workshop.md), prior history and images and ran the recovered build. It already has jetties, a shed dormer, hand-cut stone, continuous fitting offsets, improved adjacency, bridge warnings, two reflection slots, seasonal shelter tests and camera scoring. These are inherited and only partially verified. The editor still reassigns a dragged opening to another bay. A solid box and uncut courses fill the space behind the glass. Dormer cheeks stop short of the sloped cap.

Check, lint, build and 58 tests passed. Browser baseline 24/27. All three failures came from a strict selector for the invalid import message also matching a hidden crossing hint. Targeted visible output and reran all three successfully. See [performance](performance-baseline.md), [visual notes](visual-quality-review.md) and [decisions](architecture-decisions.md).

Next implement recessed cottage openings and matched course cuts, then stabilize dragging and close the dormer. After the cottage gate, prioritize connected roof seams, crossings and terrain, rendering, eight-site and bird review, Focus and interaction polish, then endurance and dense editing. Keep version 1 exports, birds only, world selection, timer and shortcuts intact.

## Milestone 1 · first verified cottage

Recesses, stable course joints, closed dormer cheeks, roof verges, timber knees, glazing, projected same-wall dragging, Shift alignment and manual priority landed together. The first fast Escape test could pick an object at its old transform before the next frame. Updated world matrices on insertion and retested twice per browser. Check, lint, build, 63 unit tests including geometric raycasts and all 20 JSON files, and 30 production tests across Chromium, Firefox and WebKit passed. Matched captures and costs are linked above. No new dependencies. Known gaps include discrete automatic bay transitions and incomplete connected roof handling. Next add direct world-space opening size controls, test their history and recheck the dense workload.

## Milestone 1 · second verified pass

Added direct window and door resizing, keyboard adjustment and collision-aware entrance movement. Confirmed both independent edits in the exported joinery save. Repeated the three relevant production scenarios on all engines (9/9), including snow and grouped copying. TypeScript, lint, build and 64 unit tests passed. The earlier recording exposed a door jumping to a different bay during a moderate adjustment. The second recording and regression test confirm the fix. Next reproduce the right lean-to cap poking through the main gable in the wings capture and resolve its wall junction. The long Focus run continues on the first cottage build.

## Cottage extension checkpoint

Roof seat verified on all four sides of a rotated host, including the flush corner from the two-wing build. Production suite passed 33/33 on three engines. Check, lint, build, 65 unit tests and resource probe passed. Reviewed first builds across all eight sites, a three-pond export and a four-house Hillside build. Next check an edit that crosses the shutter-clearance threshold, because removing a shutter can change the random sequence used for a flower box. Also isolate the recovered optical pass cost. The full timer is still running.

## Cottage benchmark · stable details

Reproduced a planter changing as shutters lost clearance, an oversized fitting displacing a manual neighbour and a course shifting across a resize. All three regressions now have passing tests. Gables, offset roofs and sheds keep the field tiles registered. Replayed the two-wing, stress and cottage studies and reviewed 15 scenarios and all eight first placements. The handoff recording in git is from the fitting checkpoint before the roof junction fix. A fresh 26.48-second run on index-1r3LbRhy.js reproduced the same exported fitting values.

Check, lint, 68 tests, build, all 33 production browser cases and the resource probe passed. Chromium also imported, reloaded and exported all 27 saves including 18 from the starting revision. The script compares item fields, order and count, version, name and any environment and seed. A new world UUID is intentional. Camera and running time can advance. The full Pomodoro completed on the initial cottage build. See [timing details](performance-baseline.md). Next measure whether a fitting edit with unchanged stairs invalidates terrain. Keep manual door movement and stair clearance correct.
