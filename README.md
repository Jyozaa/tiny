# Briar Glen

A free-form medieval diorama editor with a cinematic Pomodoro mode. Open the game to edit a connected manor, or choose **Worlds → New meadow** for open land. The game runs locally in a WebGL 2 browser. It needs no account, server-side data, keys or external asset requests.

![Briar Glen construction view](docs/screenshots/day.jpg)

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
| Place | Choose the cottage or tower, position the preview, then click or tap. Overlap wings to connect them. |
| Shape a building | Select it to adjust rotation, width, depth, height, elevation, surface, roof profile, rise, overhang and colours. A tower uses diameter. R rotates by 15 degrees. |
| Dress the facade | Expand **Openings**. Each label identifies the side, storey and bay from the ground up. Choose a window, door at ground level, lantern, blank or automatic treatment. Obscured bays are suppressed. |
| Landscape | Drag with the hill tool to raise, lower or level. Use the water tool to carve a pond. Repeat strokes to build up a hill. |
| Plant | The tree tool offers green and flowering trees, rose bushes, wildflowers, rocks and a clearing brush. Drag to paint or erase vegetation. |
| Draw | Drag a path or fence. Choose dirt, stone, rails or wall. Select a stroke to adjust its dimensions or material, drag it to move, or drag a marked control point to reshape a line. |
| Orbit, pan and zoom | Drag open ground or right-drag to orbit. Shift-drag, middle-drag or use two fingers to pan. Scroll, pinch or press + / − to zoom. The help menu also offers zoom and reset. |
| Cancel | Right-click or press Esc. Use the pointer to leave a tool. |
| Duplicate or delete | Inspector buttons. Delete and Backspace also remove the selected item. |
| Undo and redo | Bottom-left arrows or Cmd/Ctrl + Z and Shift + Cmd/Ctrl + Z. Each committed gesture counts once. History holds 60 edits and clears when switching worlds or reloading. |
| Change light and sound | Sun opens dawn, day, dusk, night, continuous time and automatic cycling. Speaker controls master, ambience, construction, timer and mute. Audio starts with a pointer gesture. |
| Manage worlds | Click the world name to rename, create, switch, delete, export or import JSON. This menu also has graphics quality and camera reset. The last world cannot be deleted. |

Worlds autosave in IndexedDB. The current selection of world, audio, graphics and timer preferences use local storage. Export a JSON backup before clearing browser data, changing origins or moving devices. Import validates version 1 and creates a new world. Incognito mode and storage restrictions can affect retention.

## Focus

**Focus** hides the tools and starts the camera. Press play to start the timer. Default intervals are 25 minutes of work, 5 minutes of rest and a 15-minute break every four completed focus intervals.

- Session settings change durations, interval count, automatic starts, completion chime and low power. Changing the current phase duration resets that phase.
- Pause, resume, reset or skip. Skipping work gives no completion credit. Automatic progression is off by default.
- Camera settings freeze a composition, resume movement, change speed or choose the next view. The eye hides the timer. The hourglass restores it.
- **Build** restores the editor camera. A running timer continues until paused or reset. After sleep or reload the clock catches up from the saved deadline. Browsers may defer the chime until the page is active and audio has permission.

![Focus mode](docs/screenshots/focus.jpg)

## Architecture

The TypeScript app uses Vite, Three.js and a small DOM interface. It has no component framework or backend.

| Module in `src/` | Responsibility |
| --- | --- |
| world, storage | Zod schema, stable identities, seeded details, starting scenes, immutable item history and IndexedDB |
| editor, ui, icons | Pointer capture, terrain ray intersection, world-space previews, committed edits and accessible HTML controls |
| field | Spatial bins, sampled Catmull-Rom curves, heights, path coverage, shorelines, building foundations and reserved stair approaches |
| architecture, mesh | Facade bays, masonry courses, beams, individual tiles and roof profiles assembled into indexed vertex-colour batches |
| garden, light | Terrain tiles, plants, boundaries, procedural GLSL surfaces, sun, atmospheric depth and shadows |
| scene, life | Geometry invalidation and disposal, time-based assembly, instanced particles, grazing sheep, birds, smoke and window glow |
| director, clock, sound | Scene-based shot selection, timestamp reconciliation and synthesized Web Audio |

The renderer caches objects and land tiles using their inputs. Entrances are generated before foliage and fences. Local edits replace affected batches, while long boundaries conservatively account for changes across the world. The graphics presets cap pixel ratio. Far land has less geometry, hidden tabs suspend drawing and low power limits focus rendering to approximately 30 FPS on a 60 Hz display.

## Verification

```sh
npx playwright install chromium firefox webkit
npm run check
npm run lint
npm test
npm run build
npm run e2e
```

The browser suite starts a preview of the existing build on port 4318. Hardware-accelerated WebGL 2 is recommended. See [test results, performance and screenshots](docs/verification.md), [asset origins and licences](docs/assets.md), [research](docs/research.md) and [implementation checklist](docs/checklist.md).

## Limits

The landscape has a bounded editing area. Architecture uses exterior shells and procedural bay slots. Neighbour tests and clearance masks handle common joins. They do not perform solid Boolean unions or guarantee every possible roof junction, extreme slope or imported arrangement. Water uses local basins with simulated sky reflections. Lighting uses shadow maps, hemisphere fill, contact tint and haze. There is no fluid simulation, ray tracing or optical depth-of-field pass. Performance on other hardware and in very large scenes will vary.
