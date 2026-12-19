# Asset manifest

| Shipped material | Origin and terms |
| --- | --- |
| Buildings, beams, shingles, frames, doors, lanterns, flags, paving, walls, trees, herbs, rocks, birds and sheep | Original parameterized mesh generators in `src/architecture.ts`, `src/garden.ts`, `src/life.ts` and `src/mesh.ts`. No external models or game data. |
| Terrain, foliage shading, surface variation, glass, smoke and water | Original TypeScript and GLSL in `src/field.ts`, `src/light.ts` and `src/life.ts`. |
| Ambience, material sounds and chime | Original Web Audio synthesis in `src/sound.ts`. No sampled recordings. |
| Controls | Original SVG paths in `src/icons.ts`. The transparent illustrated tool atlas in `public/tools.png` was generated with OpenAI ImageGen for this project from an original concept. Its eight cells depict a cottage, tower, fence, path, hill, tree, water and rose. The source PNG is bundled locally. |
| Screenshots | Captured from this game in Chromium. |
| Lora semibold and Nunito bold Latin | Bundled locally via Fontsource under SIL OFL 1.1. See [Lora](../public/licenses/lora.txt) and [Nunito](../public/licenses/nunito.txt). |
| Three.js and Zod | MIT, with [Three.js](../public/licenses/three.txt) and [Zod](../public/licenses/zod.txt) notices in the built app. |

No separate third-party licence applies to the project-authored assets. Their reuse follows the repository owner's terms. No reference game art, interface, audio or code ships with the project.
