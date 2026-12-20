import { Vector4 } from 'three'
export const wakes = { value: [new Vector4(0, 0, 0, 0), new Vector4(0, 0, 0, 0)] }
// The same travelling fronts drive the vertex shader, smoke and sound.
export function breeze(x: number, z: number, t: number) {
  return (
    0.55 + 0.26 * Math.sin(x * 0.37 + z * 0.24 - t * 1.19) + 0.19 * Math.sin(z * 0.67 - x * 0.17 - t * 0.73)
  )
}
export const windField = `
 float breeze(vec2 p,float t){
   return .55+.26*sin(p.x*.37+p.y*.24-t*1.19)+.19*sin(p.y*.67-p.x*.17-t*.73);
 }
`
