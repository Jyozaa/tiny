# Briar Glen

A free-form medieval diorama editor with a cinematic Pomodoro mode. Start at a pond-side cottage with room to build. Choose **Worlds → New meadow** for open land or **New village** for a connected manor. The game runs locally in a WebGL 2 browser. It needs no account, server-side data, keys or external asset requests.

![Briar Glen construction view](docs/art/after/meadow.jpg)

## Run locally

Use a recent Node.js release (22.12+ or 24+ recommended) and npm. Development and verification used Node 26.8.1.

```sh
git clone https://github.com/Jyozaa/tiny.git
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
| Place | Choose a cottage or tower. Click for a preset or drag between opposite corners to draw a live footprint. Use **Repeat** for a row of buildings. Select a cottage and choose **+ Wing** to attach a lower roof on the side facing the pointer. |
| Move a group | Move, resize or rotate the parent to carry its new wings. Move or turn a wing directly to release it, or use **Details → Detach wing**. Deleting a parent leaves its wings in place. |
| Shape a building | Click a wall, roof or foundation, or choose **Shape**, **Roof** or **Base**. Drag a handle or focus it with Tab and use the arrows. Shape moves individual sides, height and rotation. Towers use diameter. Roof controls rise, bow and overhang. Base controls elevation and rotation. R turns by 15 degrees. |
| Change the roof | Double-click the roof to toggle a parapet. **Details → Roof** offers gable, hip, offset and lean-to profiles for cottages. Details also controls surface and colours. |
| Make a passage | Choose **Details → Archway** on a cottage to lift it onto an open vault. For a boundary gate, draw a path across a stone wall at least 2.15 units high. Low walls leave an open gap. |
| Dress the facade | Double-click a bay to cycle its details or use **Details → Openings**. Each label identifies the side, storey and bay from the ground up. Choose a window, door at ground level, lantern, blank or automatic treatment. Obscured bays are suppressed. |
| Landscape | Drag with the hill tool to raise, lower or level. Use the water tool to carve a pond. Repeat strokes to build up a hill. |
| Plant | The tree tool offers green and flowering trees, rose bushes, wildflowers, rocks and a clearing brush. Drag to paint or erase vegetation. |
| Draw | Drag a path or fence. Choose dirt, stone, rails or wall. Drag the handles for height and thickness on a boundary. Select a stroke to adjust its material, drag it to move, or drag a marked control point to reshape a line. |
| Orbit, pan and zoom | Drag open ground or right-drag to orbit. Shift-drag, middle-drag or use two fingers to pan. Scroll, pinch or press + / − to zoom. The help menu also offers zoom and reset. |
| Cancel | Right-click or press Esc. Use the pointer to leave a tool. |
| Duplicate or delete | Inspector buttons. Delete and Backspace also remove the selected item. |
| Undo and redo | Bottom-left arrows or Cmd/Ctrl + Z and Shift + Cmd/Ctrl + Z. Each committed gesture counts once. History holds 60 edits and clears when switching worlds or reloading. |
| Change light and sound | The sun button opens seven presets, a continuous Time slider and the Day cycle switch. Choosing a preset or dragging Time stops the cycle. Speaker controls master, ambience, construction, timer and mute. Audio starts with a pointer gesture. |
| Manage worlds | Click the world name to rename, create, switch, delete, export or import JSON. This menu also has graphics quality and camera reset. The last world cannot be deleted. |

Worlds autosave in IndexedDB. The current selection of world, audio, graphics and timer preferences use local storage. Export a JSON backup before clearing browser data, changing origins or moving devices. Import validates version 1 and creates a new world. Roof profile, passage and wing support are optional. Earlier saves have independent buildings. The editor never guesses attachments from a shared wall. Older elevated cottages keep their stairs. Older files receive a default roof bow of 0.14 and boundary thickness of 1. Incognito mode and storage restrictions can affect retention.

## Light and atmosphere

Choose **Daylight** to see Morning (07:00), Midday (12:00), Afternoon (15:00), Golden hour (17:00), Sunset (18:00), Blue hour (19:00) and Night (23:00). A full automatic cycle takes about six minutes of active rendering at normal speed. Your world retains the time and cycle setting. [Compare all seven views and download the original save](docs/lighting.md).

Warm sunlight, blue sky fill and reflected ground light change together. Split limestone, limewash, oak and fired clay have separate surface treatments. The same facade can gain leaded windows, shutters, window boxes and climbing plants as its proportions change. Light passes through leaf edges and grass tips, and ripples bend reflections of the tree line and windows. A shared breeze moves the grass, branches, smoke, water and flags.

## Wildlife

Zoom in beside the pasture to follow the flock. Sheep graze, walk, look around and settle down to sleep. Leave a stretch of open water for mallards, plant flowers for butterflies and keep some undisturbed cover on the outskirts for a rabbit. Swallows look for clear landing spots on fence posts, stone walls and roof ridges. The landscape determines which animals appear. Their poses and locations reset when you reload a world.

![Mallards on the pond](docs/environment/detail/duck.jpg)

## Focus

**Focus** hides the tools and starts the camera. The first moving view favours the last structure you edited. Press play to start the timer. Default intervals are 25 minutes of work, 5 minutes of rest and a 15-minute break every four completed focus intervals.

- Session settings change durations, interval count, automatic starts, completion chime and low power. Changing the current phase duration resets that phase.
- Pause, resume, reset or skip. Skipping work gives no completion credit. Automatic progression is off by default.
- The camera pauses between views of the settlement, cottage, lane, pond, trees and flock. Use **Camera → Stationary** to hold a view or **Next view** to reframe. The eye hides the timer. The hourglass restores it.
- **Build** restores the editor camera. A running timer continues until paused or reset. After sleep or reload the clock catches up from the saved deadline. Browsers may defer the chime until the page is active and audio has permission.

On Balanced and High, Focus gently increases exposure, softens objects outside the focal plane and adds a small glow to bright windows. **Session → Low power** uses a lower pixel ratio, skips the lens and pond camera, and caps rendering near 30 FPS on a 60 Hz display.

![Low-angle Focus view at golden hour](docs/environment/after/focus.jpg)

## Architecture

The TypeScript app uses Vite, Three.js and a small DOM interface. It has no component framework or backend.

| Module in `src/` | Responsibility |
| --- | --- |
| world, storage | Zod schema, stable identities, seeded details, starting scenes, immutable item history and IndexedDB |
| editor, grips, spatial, ui, icons | Pointer capture, terrain ray intersection, projected handles, transient world edits, committed edits and accessible HTML controls |
| field | Spatial bins, sampled Catmull-Rom curves, heights, path coverage, shorelines, building foundations and reserved stair approaches |
| design, architecture, arch, roof, join, mesh | Footprints, linked wing transforms, facade bays, vaults, masonry courses, beams, overlapping tile courses, curved sections and convex volume cuts assembled into indexed vertex-colour batches |
| garden, trees, flower, shape | Terrain tiles, boundaries, rounded crowns, seeded branching, wildflowers and swept cross sections |
| weather, light, reflection | Shared wind and wakes, material shaders and a mirrored pond camera |
| daylight, atmosphere | Linear-light interpolation, sky dome, hemisphere fill, sun shadows and four local lights |
| lens | Combined screen-space contact shading, depth of field, bloom and final tone mapping |
| scene, assembly, life | Geometry invalidation and disposal, construction motion, instanced particles, wildlife updates, smoke and window glow |
| sheep, habitat, rig | Flock decisions, planted feet, local clearance queries and a reusable indexed mesh per animal |
| fauna, wildlife, flight | Swallow, mallard, rabbit and butterfly models, movement, habitat and perching |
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
node scripts/benchmark.mjs
node scripts/benchmark.mjs --workloads
node scripts/benchmark.mjs --scenes
node scripts/resources.mjs
node scripts/endurance.mjs
```

The browser suite starts a preview of the existing build on port 4318. Hardware-accelerated WebGL 2 is recommended. The benchmark launches a separate local preview and measures the editor, night, Focus and Low power in Chromium. The workloads option adds continuous editing, world switching, a 30-building fixture and stationary Focus. The endurance script runs a real 25-minute Pomodoro. Keep the computer awake.

See the [architectural art review with 24 matched comparisons, saves and video](docs/art.md), [construction review, seven playable worlds and gameplay recording](docs/architecture.md), [environmental review, comparisons, recordings and measurements](docs/environment.md), [lighting study](docs/lighting.md), [earlier verification](docs/verification.md), [asset origins and licences](docs/assets.md), [research](docs/research.md) and [iteration checklist](docs/iteration.md).

## Limits

The editing area is bounded. Walls and roofs use exterior shells with local convex cuts. Highly intersecting curved roofs, identical coplanar surfaces and extreme slopes can still produce imperfect joins. Moving a building updates its structure and nearby obstacles live. Ground cover and contact colour settle at release. The closest pond elevation gets a reduced-resolution reflection. Other elevations and low quality use a sky approximation. The camera samples its path and checks clearance each frame. Dense or unusual scenes can still obscure a subject. Very large scenes, long strokes and world changes can take longer than a frame.
