import { mirror, project, level } from './reflection'
import * as T from 'three'
import { clamp, tau } from './world'
import { V } from './mesh'
export const time = { value: 0 },
  night = { value: 0 }
export const range = { value: 32 }
const common = `
 varying vec3 vPlace;
 uniform float clock;
 uniform float dark;
 uniform float distanceToTarget;
 varying float treeVisibility;
`
const grain = `
 float hash(vec2 v){
 vec3 p=fract(v.xyx*.1031);
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
 }
 float noise(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
`
function surface(kind = 'solid') {
  const base = { vertexColors: true, side: T.DoubleSide }
  const m =
    kind === 'solid' || kind === 'ground' || kind === 'glass'
      ? new T.MeshStandardMaterial({ ...base, roughness: kind === 'glass' ? 0.37 : 0.91 })
      : new T.MeshLambertMaterial(base)
  if (kind === 'water') {
    m.transparent = true
    m.opacity = 0.94
    m.depthWrite = false
  }
  m.customProgramCacheKey = () => kind
  m.onBeforeCompile = (s) => {
    s.uniforms.clock = time
    if (kind === 'water')
      Object.assign(s.uniforms, { pool: mirror, poolProjection: project, poolLevel: level })
    s.uniforms.dark = night
    s.uniforms.distanceToTarget = range
    s.vertexShader =
      common +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
 #include <begin_vertex>
 treeVisibility=smoothstep(.645,.755,length((modelViewMatrix*vec4(0.,0.,0.,1.)).xyz)/distanceToTarget);
 vPlace=(modelMatrix*vec4(position,1.)).xyz;
 ${
   kind === 'wind' || kind === 'canopy' || kind === 'flag'
     ? `float gust=sin(vPlace.x*.92+vPlace.z*.56+clock*1.42)+.42*sin(vPlace.z*1.26+clock*.85);
 transformed.x+=gust*${kind === 'canopy' ? '.013*max(0.,position.y-.54)' : '.016'};
 ${kind === 'flag' ? 'transformed.z+=.081*sin(clock*2.9+vPlace.x*5.);' : ''}`
     : ''
 }`,
      )
    s.fragmentShader =
      common +
      (kind === 'water'
        ? 'uniform sampler2D pool;uniform mat4 poolProjection;uniform float poolLevel;'
        : '') +
      grain +
      s.fragmentShader
        .replace(
          '#include <normal_fragment_begin>',
          '#include <normal_fragment_begin>\n' + (kind === 'wind' ? 'normal *= faceDirection;' : ''),
        )
        .replace(
          '#include <color_fragment>',
          `
 #include <color_fragment>
 vec2 p=vPlace.xz+vPlace.y*vec2(.74,.95);
 ${kind === 'canopy' || kind === 'trunk' ? 'if(treeVisibility<hash(gl_FragCoord.xy))discard;' : ''}
 ${
   kind === 'canopy'
     ? `float leaf=noise(p*5.6)+.45*noise(p*13.5);
   diffuseColor.rgb*=.74+.31*leaf+.16*smoothstep(.93,1.2,leaf);`
     : ''
 }
 ${kind === 'solid' ? `diffuseColor.rgb*=.864+.167*noise(p*4.2)+.114*noise(p*41.);` : ''}
 ${kind === 'ground' ? `diffuseColor.rgb*=.85+.19*noise(p*2.)+.12*noise(p*17.);` : ''}
 `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
 ${kind === 'glass' ? 'outgoingLight=mix(outgoingLight,vec3(1.62,.69,.196),dark);' : ''}
 ${
   kind === 'water'
     ? `
 vec2 w=vPlace.xz;
 float swell=noise(w*vec2(1.1,3.9)+clock*vec2(.18,.32));
 float ripple=noise(w*vec2(3.,14.)+vec2(-.39,.61)*clock+1.7*swell);
 vec4 screen=poolProjection*vec4(vPlace,1.);
 vec2 uv=screen.xy/max(.01,screen.w)*.5+.5;
 vec3 sky=vec3(.72,.86,.96)*(1.-.91*dark);
 vec3 reflected=sky;
 if(abs(poolLevel-vPlace.y)<.03){
   reflected=texture2D(pool,clamp(uv+vec2(.006*(swell-.5),.021*(ripple+swell-1.)),.002,.998)).rgb;
 }
 float angle=abs(normalize(cameraPosition-vPlace).y);
 float fresnel=pow(1.-angle,3.);
 outgoingLight=mix(outgoingLight,reflected,.34+.55*fresnel);
 outgoingLight+=sky*.31*smoothstep(.83,1.04,ripple+.13*(swell-.5));
 `
     : ''
 }
 #include <opaque_fragment>`,
        )
  }
  return m
}
export const canopy = surface('canopy'),
  trunkMaterial = surface('trunk')
export const solid = surface(),
  ground = surface('ground'),
  wind = surface('wind'),
  glass = surface('glass'),
  water = surface('water'),
  flag = surface('flag')
export class Lighting {
  lamps = Array.from({ length: 4 }, () => new T.PointLight(0xffae58, 0, 2.23, 1.6))
  sun = new T.DirectionalLight()
  sky = new T.HemisphereLight()
  fog = new T.Fog(0xfff5d8, 32, 71)
  hour = 14
  constructor(scene: T.Scene) {
    scene.fog = this.fog
    scene.background = this.fog.color
    const l = this.sun
    l.castShadow = true
    l.shadow.mapSize.set(2048, 2048)
    Object.assign(l.shadow.camera, { left: -21, right: 21, top: 21, bottom: -21, near: 1, far: 100 })
    l.shadow.normalBias = 0.019
    l.shadow.bias = -0.00012
    l.shadow.radius = 2.55
    scene.add(this.sky, l, l.target, ...this.lamps)
  }
  update(hour: number, dt: number, center: T.Vector3) {
    this.hour += (((hour - this.hour + 36) % 24) - 12) * (1 - Math.exp(-dt * 3))
    const a = ((this.hour - 6) * tau) / 24,
      s = Math.sin(a)
    const day = clamp((s + 0.18) * 3),
      warm = day * clamp(1.4 - s * 1.8)
    night.value = clamp(1 - day + warm * 0.48)
    for (const lamp of this.lamps) lamp.intensity = night.value * 1.19
    this.fog.color.set(0x394b71).lerp(new T.Color(0xd8e7df), day).lerp(new T.Color(0xf6bf97), warm)
    this.sky.color.set(0x9fbbff).lerp(new T.Color(0xd9ecff), day)
    this.sky.groundColor.set(0x746491).lerp(new T.Color(0xffdfbf), day)
    this.sky.intensity = 1.07 + day * 0.83 - warm * 0.6
    const span = clamp(Math.ceil(range.value * 0.53), 9, 29)
    const l = this.sun,
      cam = l.shadow.camera
    if (span !== cam.right) {
      Object.assign(cam, { left: -span, right: span, top: span, bottom: -span })
      cam.updateProjectionMatrix()
    }
    const dir = new V(-0.54 + Math.cos(a) * 0.83, Math.max(0.27, s), 0.48).normalize()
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
    this.sun.color.set(0xa4beff).lerp(new T.Color(0xfff2db), day).lerp(new T.Color(0xff9d66), warm)
    this.sun.intensity = 0.73 + day * 2.07
  }
}
