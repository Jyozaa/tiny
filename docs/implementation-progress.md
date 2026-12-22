# Briar Glen handoff

Start at bf78833d8b972a881eb2e8b6a71ffcdf9b7b1db1 on origin/main. Fetch found no newer commits. The initial checkout included 836 additions and 179 deletions across 27 files. bcc1ad8 preserves that exact working state. Use it for comparisons. No changes to the tree generator since its restoration in 9c0d77a.

## Current checkpoint · shared ridges and recessed gates

The construction pass began at d08420ba718dde3d73dfe14a4574fcb85822de2c. Continue on [codex/cottage-workshop](https://github.com/Jyozaa/tiny/tree/codex/cottage-workshop) using the [fresh account instructions](#resume-in-a-different-account). Use the branch tip for this checkpoint. The older notes below describe intermediate builds. [View comparisons and the current rubric](visual-quality-review.md) or [watch the recorded gestures](joinery/play.mp4).

1. In **Worlds → Import**, open [seam](joinery/worlds/seam.json). Separate the cottages and drag them back until **Shared ridge** appears. Drag the roof rise. Undo the change, clear **Shape shared ridge** and try again. Two independent buildings share the first edit. Only one responds to the second.
2. Try **Windows** on a blank bay. Drag the pane, then draw a cut with **Carve**. On [portico](joinery/worlds/portico.json) vary Gate depth and Opposite face. Switch off Recessed gate for a passage. The lamp lights the stone at night. Narrow automatic windows fit where space permits. One cut per house, with fixed gate leaves.
3. Open [Sand Hills](joinery/worlds/dunes.json) for the new terrain, open bell chamber, battlements and carved entrance. Use **Paint** to change one finish and **Details → Weathering** for the broken plaster and debris. All seven new examples are ordinary version 1 world exports.

Type checking, lint, all 81 unit cases and the production build passed. Vite warned about a large JavaScript chunk. All 54 browser cases passed, with 18 each on Chromium, Firefox and WebKit. These included shared roof editing, undo, separating a section, direct window dragging, carving, colour changes, persistent Focus and reloading the new terrain and towers. Chromium imported, reloaded and exported all 42 saved worlds. A separate Chromium interaction filled a blank front bay with a window and verified the [portrait layout](joinery/portrait.jpg) at 390 × 844. The uninterrupted recording uses the shipping controls and Web Audio mix. The full Pomodoro run is historical. No performance testing in this pass.

**Next priorities**

1. Import [valley](joinery/worlds/valley.json) and switch the larger roof to Hip. Trace the end of the smaller gable against each intersecting hip plane in `src/docking.ts`. Test the flashing from above and below, then drag apart and undo. Oblique intersections and steep height differences can still expose trim.
2. Keep a close subject in frame in Focus and clear of the editing panels. Compare the [lane](cottage/study/worlds/lane.json) from both ends. Recheck the close camera during a roof adjustment.
3. Extend single arch cuts to multiple independent openings and revisit sloped entrance steps. Preserve pinned window positions and old saves.

## Towers and direct carving · after e63f746

Carve a wall directly from its centre, change its dimensions in Details and adjust the Weathering slider. Try a Watchtower and Belfry in Sand Hills. See [the recording and matched captures](visual-quality-review.md). The first arch implementation concealed its stone edge. The carved wall now forgoes its projecting upper storey. The first tower test clicked the canvas before the reloaded interface was ready in two engines. The test now waits for the right world name and an actionable canvas. Check, lint, build, 78 unit cases and all 51 gameplay cases across three browsers passed on the revised build. Chromium round-tripped all 41 world files. No performance tests. Next address arch lighting, the disappearance of facade detail around a cut, and coherent roof adjustments across a continuous ridge.

## Connected construction · after d08420b

Matching ridges, perpendicular valleys, shared gutters, a through-arch, Windows and Paint are playable. See [the new captures](visual-quality-review.md) and [geometry decisions](architecture-decisions.md). Type checking, lint, the build, 75 unit cases and nine new browser cases passed. On Chromium, Firefox and WebKit the tests separated and rejoined the same pair, reversed that move, reloaded it, dragged a pane without Alt, carved a gate and undid a wheel gesture. The arch is limited to one axis per ordinary cottage. Newer priorities supersede the stairs backlog below. Next build the tower and sand studies and compare worn wall finishes and light.

## Earlier checkpoint · playable cottage styles

Continue on [codex/cottage-workshop](https://github.com/Jyozaa/tiny/tree/codex/cottage-workshop). Milestone 0 is complete. Milestone 1 has a playable cottage benchmark. The [visual review](visual-quality-review.md) scores the sampled build 3.60/5. The wider art and construction targets remain open. Focus on gameplay and art. Performance tests are paused at the user's request.

- Choose Cottage, preview a style on the meadow, then click or drag out a footprint. Try changing a window, undoing it and extending a wing. [Watch the build](cottage/study/play.mp4) or use Worlds → Import with [the workshop](cottage/study/worlds/workshop.json) and [the lane](cottage/study/worlds/lane.json).
- Six editable starting styles join the earlier work on real recesses, stable opening edits, attached roofs and registered tile courses. [Design decisions](architecture-decisions.md) explain the unchanged save format. Older Timber houses now show less framing. Garden borders catch up at the end of a drag. Automatic bays can still jump and the camera can still crop a close subject.
- Check, lint, 69 unit tests and the production build passed. Vite warned about the size of the main bundle. The browser run passed 35 of 36 cases. WebKit timed out clicking Cottage after New meadow. All 12 WebKit tests passed on a clean rerun of the same build, including the affected footprint and gate case. Chromium and Firefox passed all 12 cases each. The timeout remains unexplained.
- Chromium imported, reloaded and exported all 35 saves, including 18 inherited files. The earlier 15-scenario review and 25-minute Pomodoro are historical evidence. The new recording covers the transition into Focus. The full timer was last exercised on the earlier cottage build.

### Resume in a different account

From a fresh directory with GitHub access and Node 26, run the following. For an existing checkout, inspect git status first, preserve local work, fetch origin and switch to the branch. No previous chat or browser storage is required.

```sh
git clone --branch codex/cottage-workshop https://github.com/Jyozaa/tiny.git
cd tiny
git log -1
npm ci
npm run dev -- --host 127.0.0.1
```

For gameplay verification, use a second shell in the repository. Keep generated evidence outside the source tree. The earlier --cottage recording names its export joinery.json. The reviewed copy is named workshop.json to distinguish it from the older matched joinery save.

```sh
npx playwright install chromium firefox webkit
npm run check
npm run lint
npm test
npm run build
npm run e2e
node scripts/save-roundtrip.mjs
ART_DIR=/tmp/glen-review node scripts/gameplay.mjs --joins
ART_DIR=/tmp/glen-scenes node scripts/construction.mjs --construct seam valley corner portico arcade crowns dunes
ART_DIR=/tmp/briar-study node scripts/cottage-study.mjs
ART_DIR=/tmp/briar-study node scripts/construction.mjs --construct lane
ART_DIR=/tmp/briar-study node scripts/gameplay.mjs --cottage
```

**Earlier entrance backlog** — Import [terraces](cottage/worlds/terraces.json) and [bower](cottage/worlds/bower.json). Draw a curved dirt path to a lifted entrance, move the door along its wall, then undo and reload. In src/architecture.ts give the steps a consistent rise and sample terrain at the landing. Keep the path approach and Field step reservation aligned with the edited door. Verify that no grass grows through the landing and that undo restores the old route. Then tackle crossing gables and tower junctions, shaded wall depth, repeated window details and close Focus framing before expanding the environment.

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
