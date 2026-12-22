import * as T from 'three'
import { sampleLight, mixLight } from './daylight'
import { clamp, type Landscape } from './world'
import { V } from './mesh'

export const time = { value: 0 },
  night = { value: 0 },
  range = { value: 32 }
export const air = {
  clock: time,
  dark: night,
  distanceToTarget: range,
  sunAxis: { value: new V() },
  radiance: { value: new T.Color() },
  skyTint: { value: new T.Color() },
  horizonTint: { value: new T.Color() },
  haze: { value: 0 },
  season: { value: 0 },
}
export const atmosphere = `
 uniform vec3 sunAxis, radiance, skyTint, horizonTint;
 uniform float season,haze, clock, dark, distanceToTarget;
 float hash(vec2 v){
 vec3 p=fract(v.xyx*.1031);
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
 }
 float noise(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 vec3 skyAt(vec3 ray){
   float toward=max(0.,dot(ray,sunAxis));
   return mix(horizonTint,skyTint,smoothstep(-.04,.315,ray.y))
     + radiance*(.14*pow(toward,6.)+.72*pow(toward,64.));
 }
`
// Camera-relative sky at the far plane, also visible to the pond camera.
function dome() {
  const material = new T.ShaderMaterial({
    uniforms: air,
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `
  varying vec3 ray;
  void main(){
   ray=position;
   gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
  }`,
    fragmentShader:
      atmosphere +
      `
  varying vec3 ray;
  void main(){
   vec3 d=normalize(ray);
   vec3 light=skyAt(d);
   vec2 p=d.xz/max(.07,d.y+.23);
   float bank=noise(p*2.)+.32*noise(p*6.);
   light=mix(light,horizonTint*1.16,.38*(1.-dark)*smoothstep(.64,.94,bank));
   vec2 stars=vec2(atan(d.x,d.z),d.y)*178.;
   float spark=hash(floor(stars));
   light+=pow(dark,4.)*step(.981,spark)*(1.-smoothstep(.0,.2,length(fract(stars)-.5)));
   gl_FragColor=vec4(light,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`,
  })
  const sky = new T.Mesh(new T.SphereGeometry(1, 24, 12), material)
  sky.frustumCulled = false
  sky.renderOrder = 2
  return sky
}
export class Lighting {
  environment?: Landscape
  lamps = Array.from({ length: 4 }, () => new T.PointLight(0xffae58, 0, 2.17, 1.6))
  sun = new T.DirectionalLight()
  sky = new T.HemisphereLight()
  state: ReturnType<typeof sampleLight>
  private target: ReturnType<typeof sampleLight>
  constructor(scene: T.Scene, hour = 14) {
    this.state = sampleLight(hour)
    this.target = sampleLight(hour)
    const l = this.sun
    l.castShadow = true
    l.shadow.mapSize.set(2048, 2048)
    Object.assign(l.shadow.camera, { left: -21, right: 21, top: 21, bottom: -21, near: 1, far: 100 })
    l.shadow.normalBias = 0.019
    l.shadow.bias = -0.00012
    scene.add(dome(), this.sky, l, l.target, ...this.lamps)
  }
  update(hour: number, dt: number, center: T.Vector3) {
    if (this.target.hour !== hour % 24) this.target = sampleLight(hour)
    const s = mixLight(this.state, this.state, this.target, 1 - Math.exp(-dt * 4.5))
    night.value = s.lamps
    for (const lamp of this.lamps) lamp.intensity = s.lamps * 1.77
    this.sky.color.copy(s.sky)
    this.sky.groundColor.copy(s.earth)
    this.sky.intensity = s.fill
    air.sunAxis.value.copy(s.direction)
    air.radiance.value.copy(s.beam).multiplyScalar(s.energy)
    air.horizonTint.value.copy(s.horizon)
    air.skyTint.value.copy(s.sky).multiplyScalar(0.92 - 0.55 * s.lamps)
    air.haze.value =
      s.mist * (this.environment === 'Woodland' ? 1.07 : this.environment === 'Lakeside' ? 0.99 : 0.9)
    const span = clamp(Math.ceil(range.value * 0.6), 11, 32)
    const l = this.sun,
      cam = l.shadow.camera
    if (span !== cam.right) {
      Object.assign(cam, { left: -span, right: span, top: span, bottom: -span })
      cam.updateProjectionMatrix()
    }
    const dir = s.direction
    const right = new V().crossVectors(l.up, dir).normalize(),
      up = new V().crossVectors(dir, right)
    const step = (span * 2) / l.shadow.mapSize.x
    const anchor = center.clone()
    for (const axis of [right, up]) {
      const u = center.dot(axis)
      anchor.addScaledVector(axis, Math.round(u / step) * step - u)
    }
    l.position.copy(anchor).addScaledVector(dir, 51)
    l.target.position.copy(anchor)
    l.color.copy(s.beam)
    const winter = this.environment === 'Snowy Forest',
      autumn = this.environment === 'Autumn Grove'
    air.season.value = winter ? 1 : autumn ? -1 : 0
    if (this.environment === 'Sand Hills') {
      const light = 1 - s.lamps
      this.sky.groundColor.lerp(new T.Color('#e9b083'), 0.58 * light)
      air.horizonTint.value.lerp(new T.Color('#ffe5bd'), 0.43 * light)
      air.haze.value *= 1.24
      air.season.value = -2
    }
    if (winter) {
      this.sky.color.lerp(new T.Color('#cadbea'), 0.21 * (1 - s.lamps))
      this.sky.groundColor.lerp(new T.Color('#aabad1'), 0.34 * (1 - s.lamps))
      air.horizonTint.value.lerp(new T.Color('#e2ebef'), 0.25 * (1 - s.lamps))
      air.haze.value *= 1.24
    } else if (autumn) l.color.lerp(new T.Color('#ffc07d'), 0.15 * (1 - s.lamps))
    l.intensity = s.energy * (winter ? 0.79 : 1)
    l.shadow.radius = 3.48 + 2.68 * (1 - dir.y)
  }
}
