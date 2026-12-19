# Asset manifest

| Shipped material | Origin and terms |
| --- | --- |
| Buildings, beams, shingles, frames, doors, lanterns, flags, paving, walls, trees, herbs, rocks, birds and sheep | Original parameterized mesh generators in `src/architecture.ts`, `src/garden.ts`, `src/life.ts` and `src/mesh.ts`. No external models or game data. |
| Terrain, foliage shading, surface variation, glass, smoke, sky, water and lens effects | Original TypeScript and GLSL in `src/field.ts`, `src/light.ts`, `src/daylight.ts`, `src/atmosphere.ts`, `src/lens.ts`, `src/reflection.ts` and `src/life.ts`. |
| Ambience, material sounds and chime | Original generated impact samples, filtered ambience and a melodic Web Audio chime in `src/sound.ts`. No external recordings. |
| Controls | Original SVG paths in `src/icons.ts` and `src/grips.ts`. The seven transparent tool renders in `public/tools.png` come from the mesh generators. Regenerate with `node scripts/render-tools.mjs` after installing Playwright Chromium. |
| Screenshots and videos | Browser captures from this game. The [comparison world](lighting/briar-glen.json) was exported from the original starter scene. Gameplay recordings include its generated Web Audio. |
| Lora semibold and Nunito bold Latin | Bundled locally via Fontsource under SIL OFL 1.1. See [Lora](../public/licenses/lora.txt) and [Nunito](../public/licenses/nunito.txt). |
| Three.js and Zod | MIT, with [Three.js](../public/licenses/three.txt) and [Zod](../public/licenses/zod.txt) notices in the built app. |

No separate third-party licence applies to the project-authored assets. Their reuse follows the repository owner's terms. No reference game art, interface, audio or code ships with the project.
