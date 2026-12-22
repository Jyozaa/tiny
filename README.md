# Briar Glen

Build a miniature countryside and watch it during a Pomodoro session. A new profile opens directly into an empty meadow. Existing profiles return to their saved world. The game uses WebGL 2 and runs locally with no account or remote asset requests.

Open **Worlds → Landscape** to choose Open Meadow, Woodland, Snowy Forest, Castle Grounds, Hillside, Village Outskirts, Lakeside, Autumn Grove or Sand Hills. Choose **New meadow** or **Create world**. **Cottage example** and **New village** add separate furnished examples.

[Watch a roof join, a gate carving and the colour wheel](docs/joinery/play.mp4) · [Import the Sand Hills gatehouse](docs/joinery/worlds/dunes.json) · [Try the connected cottages](docs/joinery/worlds/seam.json)

![A gatehouse between a belfry and a round keep in Sand Hills](docs/joinery/after/dunes.jpg)

[Cottage comparison and current review](docs/visual-quality-review.md) · [Development handoff](docs/implementation-progress.md)

[See the workshop review, comparisons, saves and recording](docs/workshop.md)

[Watch a cottage take shape](docs/cottage/study/play.mp4) · [Import this lane through Worlds](docs/cottage/study/worlds/lane.json)

![Three cottages around a meadow lane](docs/cottage/study/after/lane.jpg)

## Run locally

Use a recent Node.js release (22.12+ or 24+ recommended) and npm. Development and verification used Node 26.8.1.

```sh
git clone --branch codex/cottage-workshop https://github.com/Jyozaa/tiny.git
cd tiny
npm ci
npm run dev -- --host 127.0.0.1
```

Open the local URL Vite prints. Use a consistent hostname and port to keep the same browser storage. For the optimized version, run these commands and open the preview URL.

```sh
npm run build
npm run preview -- --host 127.0.0.1
```

The self-contained production site is generated in `dist/`. Serve its contents at the root of an HTTP origin. Use localhost or HTTPS for browser APIs. Dependencies and generated output are ignored by Git.

## Build and explore

| Action | Controls |
| --- | --- |
| Inspect or move | Choose the pointer. Click a structure or landscape object to inspect it. Drag it across the land. |
| Choose a cottage | Select **Cottage** and hover over the meadow to preview a house. **Mix** starts with Orchard and varies later placements. Pick Orchard, Rose, Slate, Mill, Hazel or Clay to stay with a style. Each is editable after placement. |
| Place | Choose a cottage or tower. Click for a preset or drag between opposite corners to draw a live footprint. Use **Repeat** for a row of buildings. Select a cottage and choose **+ Wing** to attach a lower roof on the side facing the pointer. |
| Join roofs | Drag a cottage up to another. Matching gable ends share a ridge. Side slopes can share a gutter. Use Q for a quarter turn and bring a lower gable into the long side of another to form a valley. Look for the join label during the drag. Hold Shift after starting the move to bypass the catch. |
| Shape a shared ridge | Select one section and choose **Roof**. Rise, bow and overhang apply to the continuous run by default. Clear **Shape shared ridge** to change one section. Drag a house away to separate it. |
| Carve | On a house near ground level choose **Carve**. Click the desired centre on any wall or drag out for width and up for height. In **Details** adjust the arch or enable **Recessed gate** and set **Gate depth** and **Opposite face**. Choose **Carve through → None** to fill it back in. |
| Place a window | Choose **Windows**. Click a bare bay or drag a fitting across its wall and up or down within its storey. Shift aligns it with nearby openings. **Done** returns to building controls. |
| Choose colours and wear | Select **Paint**, then wall, roof, shutters, door, frames, timber or trim. Drag on the wheel and adjust brightness or pick an exact colour. **Details → Weathering** controls worn surfaces, exposed stones and chips around the base. |
| Build a tower | Choose **Tower** and select Spire, Battlement, Watchtower or Belfry. Change the top of an existing tower in **Details → Roof**. The crenellated top is called Parapet there. |
| Group | After selecting one item, Cmd/Ctrl-click others to toggle membership. Drag a member, use R to turn around the active item or change compatible finishes. Duplicate a group, then click the destination. Esc cancels placement. Delete removes the selected group, including linked descendants. |
| Link | Move, resize or rotate the parent to carry its new wings. Move or turn a wing directly to release it, or use **Details → Detach wing**. Deleting a parent leaves its wings in place. |
| Shape a building | Hold Alt for finer handle movement. Click a wall, roof or foundation, or choose **Shape**, **Roof** or **Base**. Drag a handle or focus it with Tab and use the arrows. Shape moves individual sides, height and rotation. Towers use diameter. Roof controls rise, bow and overhang. Base controls elevation and rotation. R turns by 15 degrees. |
| Structure | In cottage Details choose House, Porch, Terrace or Ruin. A terrace has timber rails and stairs. A ruin has an open centre. |
| Change the roof | Double-click the roof to toggle a parapet. **Details → Roof** offers gable, hip, offset and lean-to profiles for cottages. Details also controls surface and colours. |
| Make a passage | Choose **Details → Archway** on a cottage to lift it onto an open vault. For a boundary gate, draw a path across a stone wall at least 2.15 units high. Low walls leave an open gap. |
| Dress the facade | Double-click a bay to cycle its details or use **Details → Openings**. Each label identifies the side, storey and bay from the ground up. Choose a window, door at ground level, lantern, blank or automatic treatment. Obscured bays are suppressed. |
| Fit a detail | Alt-click a facade or double-click to cycle and open its fitting controls. Drag along a cottage wall. Hold Shift during a drag to align. Drag the arrows beside the opening or focus one and press arrow keys to resize. Choose a window lattice or door arch, or restore automatic treatment. Door thresholds stay on the ground floor. |
| Landscape | Choose Raise, Lower, Level, Smooth or Restore. Set strength, radius and falloff. Hold to build up the stroke. Smooth samples the starting neighbourhood. Restore blends toward the original landscape. Pond carves a water basin. |
| Erase | Under Tree choose Erase, then Plants, Flowers, Grass, Paths or Boundaries. Only Grass leaves a clearing mask. Restore or paint flowers over cleared ground. |
| Plant | The tree tool offers green and flowering trees, rose bushes, wildflowers, rocks and a clearing brush. Drag to paint or erase vegetation. |
| Draw | Drag a path or fence. Choose dirt, stone, rails or wall. Drag the handles for height and thickness on a boundary. Select a stroke to adjust its material, drag it to move, or drag a marked control point to reshape a line. |
| Edit a line | Click a point or select its number. Boundary controls are in Details. Insert, remove, split, shorten or extend from that point. Join connects the chosen end to a matching line within two units. |
| Cross a gap | The path palette offers Auto, Ground, Bridge and Stairs. Draw across both banks. For manual construction, edit End rise after placing. Stone stairs have masonry supports. A clear path approach can redirect an automatic entrance. |
| Orbit, pan and zoom | Drag open ground or right-drag to orbit. Shift-drag, middle-drag or use two fingers to pan. Scroll over the intended terrain point, pinch or press + / − to zoom. The help menu also offers zoom and reset. |
| Cancel | Right-click or press Esc. Use the pointer to leave a tool. |
| Duplicate or delete | Inspector buttons. Delete and Backspace also remove the selected item. |
| Undo and redo | Bottom-left arrows or Cmd/Ctrl + Z and Shift + Cmd/Ctrl + Z. Each committed gesture counts once. History holds 60 edits and clears when switching worlds or reloading. |
| Change light and sound | The sun button opens seven presets, a continuous Time slider and the Day cycle switch. Choosing a preset or dragging Time stops the cycle. Speaker controls master, ambience, construction, timer and mute. Audio starts with a pointer gesture. |
| Manage worlds | Click the world name to rename, create, switch, delete, export or import JSON. This menu also has graphics quality and camera reset. The last world cannot be deleted. |

Worlds autosave in IndexedDB. The current selection of world, audio, graphics and timer preferences use local storage. Export a JSON backup before clearing browser data, changing origins or moving devices. Import validates version 1 and creates a new world. Landscape, seed, colours, fitting adjustments, crossing type, structure, brush parameters, roof profile, passage and wing support are optional. Earlier saves have independent buildings. The editor never guesses attachments from a shared wall. Older elevated cottages keep their stairs. Older files receive a default roof bow of 0.14 and boundary thickness of 1. Incognito mode and storage restrictions can affect retention.

## Light and atmosphere

Choose **Daylight** to see Morning (07:00), Midday (12:00), Afternoon (15:00), Golden hour (17:00), Sunset (18:00), Blue hour (19:00) and Night (23:00). A full automatic cycle takes about six minutes of active rendering at normal speed. Your world retains the time and cycle setting. [Compare all seven views and download the original save](docs/lighting.md).

Warm sunlight, blue sky fill and reflected ground light change together. Split limestone, limewash, oak and fired clay have separate surface treatments. The same facade can gain leaded windows, shutters, window boxes and climbing plants as its proportions change. Light passes through leaf edges and grass tips, and ripples bend reflections of the tree line and windows. A shared breeze moves the grass, branches, smoke, water and flags.

## Birds and seasons

Swallows alternate between wingbeats and glides. They land on unobstructed roof ridges, fence posts and walls. Editing a perch changes the route. Only birds spawn. Winter adds flurries and snow on exposed upward-facing surfaces. Autumn brings ochre crowns and drifting leaves. Lakeside has a curved bank and a quieter water layer in the sound mix.

## Focus

**Focus** hides the tools and starts the camera. The first moving view favours the last structure you edited. Press play to start the timer. Default intervals are 25 minutes of work, 5 minutes of rest and a 15-minute break every four completed focus intervals.

- Session settings change durations, interval count, automatic starts, completion chime and low power. Changing the current phase duration resets that phase.
- Pause, resume, reset or skip. Skipping work gives no completion credit. Automatic progression is off by default.
- The camera pauses between views of the settlement, cottage, lane, pond, trees and gardens. Use **Camera → Stationary** to hold a view or **Next view** to reframe. The eye hides the timer. The hourglass restores it.
- **Build** restores the editor camera. A running timer continues until paused or reset. After sleep or reload the clock catches up from the saved deadline. Browsers may defer the chime until the page is active and audio has permission.

On Balanced and High, Focus gently increases exposure, softens objects outside the focal plane and adds a small glow to bright windows. **Session → Low power** uses a lower pixel ratio, skips the lens and pond camera, and caps rendering near 30 FPS on a 60 Hz display.

[Watch construction and Focus mode](docs/workshop/build.mp4)

## Architecture

The TypeScript app uses Vite, Three.js and a small DOM interface. It has no component framework or backend.

| Module in `src/` | Responsibility |
| --- | --- |
| world, storage, landscape | Zod schema, stable identities, seeded details, starting scenes, immutable item history and IndexedDB |
| actions, context, crossing | Group transforms, local stroke edits, entrance and fitting constraints, bridges and stairs |
| editor, grips, spatial, ui, icons | Pointer capture, terrain ray intersection, projected handles, transient world edits, committed edits and accessible HTML controls |
| field | Spatial bins, sampled Catmull-Rom curves, heights, path coverage, shorelines, building foundations and reserved stair approaches |
| design, architecture, facade, arch, roof, join, mesh | Footprints, linked wing transforms, facade bays, vaults, masonry courses, beams, overlapping tile courses, curved sections and convex volume cuts assembled into indexed vertex-colour batches |
| garden, trees, flower, shape | Terrain tiles, boundaries, rounded crowns, seeded branching, wildflowers and swept cross sections |
| weather, light, reflection | Shared wind, material shaders and a mirrored pond camera |
| daylight, atmosphere | Linear-light interpolation, sky dome, hemisphere fill, sun shadows and four local lights |
| lens | Combined screen-space contact shading, depth of field, bloom and final tone mapping |
| scene, assembly, life | Geometry invalidation and disposal, construction motion, instanced particles, bird updates, smoke and window glow |
| fauna, wildlife, flight, habitat, rig | Swallow geometry, local flight clearance, perching and articulated mesh updates |
| director, clock, sound | Camera path scoring and holds, timestamp reconciliation and synthesized Web Audio |

The renderer caches objects and land tiles using their inputs. On removal it releases GPU buffers. Two bounded caches keep CPU arrays for recently used terrain and settled buildings. Cut vertices follow their original edges during assembly and disassembly. Entrances are generated before foliage and fences. Local edits replace affected batches, while drawn boundaries query nearby bins along their routes. The graphics presets cap pixel ratio. Far land has less geometry, hidden tabs suspend drawing and low power limits focus rendering to approximately 30 FPS on a 60 Hz display.

## Verification

```sh
npx playwright install chromium firefox webkit
npm run check
npm run lint
npm test
npm run build
npm run e2e
node scripts/save-roundtrip.mjs
ART_DIR=/tmp/briar-review node scripts/construction.mjs --art
ART_DIR=/tmp/briar-review node scripts/gameplay.mjs --workshop
ART_DIR=/tmp/glen-review node scripts/gameplay.mjs --joins
ART_DIR=/tmp/glen-scenes node scripts/construction.mjs --construct seam valley corner portico arcade crowns dunes
ART_DIR=/tmp/briar-review/sites node scripts/landscapes.mjs --study
ART_DIR=/tmp/briar-review/cottage node scripts/gameplay.mjs --cottage
ART_DIR=/tmp/briar-review/fixtures node scripts/construction.mjs --construct wings terraces bower ford limits
```

Historical performance commands are kept separately. The current gameplay pass skips these.

```sh
node scripts/benchmark.mjs
node scripts/benchmark.mjs --workloads
node scripts/benchmark.mjs --scenes
node scripts/benchmark.mjs --dense
node scripts/benchmark.mjs --sites
node scripts/lens.mjs
node scripts/resources.mjs
node scripts/endurance.mjs
```

The recording script uses ffmpeg. The browser suite starts a preview of the existing build on port 4318. Hardware-accelerated WebGL 2 is recommended. The benchmark launches a separate local preview and measures the editor, night, Focus and Low power in Chromium. The workloads option adds continuous editing, world switching, a 30-building fixture and stationary Focus. The endurance script runs a real 25-minute Pomodoro. Keep the computer awake.

See the [current cottage review](docs/visual-quality-review.md) and [performance measurements](docs/performance-baseline.md). Historical reports include the [workshop review](docs/workshop.md), [architectural art review with 24 matched comparisons, saves and video](docs/art.md), [construction review, seven playable worlds and gameplay recording](docs/architecture.md), [environmental review, comparisons, recordings and measurements](docs/environment.md), [lighting study](docs/lighting.md), [earlier verification](docs/verification.md), [asset origins and licences](docs/assets.md), [research](docs/research.md) and [iteration checklist](docs/iteration.md).

## Limits

The editing area is bounded. Free placements keep their relative position on a cottage wall. Tower fittings still use bays. Joins follow local rules. Crossings work best with enough run for the change in height and a gentle curve. Walls and roofs use exterior shells with local convex cuts. Highly intersecting curved roofs, identical coplanar surfaces and extreme slopes can still produce imperfect joins. Moving a building updates its structure and nearby obstacles live. Ground cover and contact colour settle at release. Up to two pond elevations get reduced-resolution reflections. Other elevations and low quality use a sky approximation. The camera samples its path and checks clearance each frame. Dense or unusual scenes can still obscure a subject. Very large scenes, long strokes and world changes can take longer than a frame.
