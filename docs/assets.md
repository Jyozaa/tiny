# Asset manifest

| Shipped material | Origin and terms |
| --- | --- |
| Buildings, split stone, beams, shingles, leaded casements, shutters, climbing plants, doors, lanterns, flags, paving, walls and rocks | Original parameterized mesh generators in `src/context.ts`, `src/crossing.ts`, `src/design.ts`, `src/arch.ts`, `src/architecture.ts`, `src/roof.ts`, `src/garden.ts` and `src/mesh.ts`. |
| Roots, branches, leaves, flowers and grass | Original rounded crowns from d2befae, petal geometry, stems and terrain batches in `src/shape.ts`, `src/trees.ts`, `src/flower.ts` and `src/garden.ts`. |
| Swallows | Original indexed geometry, rigging, route checks and animation in `src/fauna.ts`, `src/flight.ts`, `src/habitat.ts`, `src/wildlife.ts` and `src/rig.ts`. |
| Landscapes, seasonal effects, terrain, foliage shading, surface variation, glass, smoke, sky, water and lens effects | Original TypeScript and GLSL in `src/landscape.ts`, `src/field.ts`, `src/light.ts`, `src/daylight.ts`, `src/atmosphere.ts`, `src/lens.ts`, `src/reflection.ts` and `src/life.ts`. |
| Ambience, birds, material sounds and chime | Original Web Audio synthesis in `src/sound.ts`. Wind, leaves and pond noise use varying filters. Bird phrases come from perched birds. Impact samples and chimes are generated locally. No external recordings or sample licences. |
| Controls | Original SVG paths in `src/icons.ts` and `src/grips.ts`. The seven transparent tool renders in `public/tools.png` come from the mesh generators. Regenerate with `node scripts/render-tools.mjs` after installing Playwright Chromium. |
| Screenshots and videos | The [workshop review](workshop.md) uses original Briar Glen saves, browser captures and locally synthesized audio. Older reports retain historical scenes, including species since removed. The [architectural art study](art.md) uses only original saves, game renders and generated sound from the production builds. The [construction review](architecture.md) includes exports, paired production captures and normal-speed browser video with synthesized audio. The [comparison world](lighting/briar-glen.json) is an exported starter scene. The [load fixture](environment/settlement.json) extends an earlier village save. The editor and Focus recordings include generated Web Audio. The wildlife reel uses a scripted camera and is silent. |
| Lora semibold and Nunito bold Latin | Bundled locally via Fontsource under SIL OFL 1.1. See [Lora](../public/licenses/lora.txt) and [Nunito](../public/licenses/nunito.txt). |
| Three.js and Zod | MIT, with [Three.js](../public/licenses/three.txt) and [Zod](../public/licenses/zod.txt) notices in the built app. |

No separate third-party licence applies to the project-authored assets. Their reuse follows the repository owner's terms. No reference game art, interface, audio or code ships with the project.
