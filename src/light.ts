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
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  m.customProgramCacheKey = () => kind
  m.onBeforeCompile = (s) => {
    s.uniforms.clock = time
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
     ? `transformed.x+=.035*sin(clock*1.8+vPlace.x*1.25+vPlace.z*.7)*sin(vPlace.y*3.);
 ${kind === 'flag' ? 'transformed.z+=.12*sin(clock*3.7+vPlace.x*5.);' : ''}`
     : ''
 }`,
      )
    s.fragmentShader =
      common +
      grain +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
 #include <color_fragment>
 vec2 p=vPlace.xz+vPlace.y*vec2(.74,.95);
 ${kind === 'canopy' || kind === 'trunk' ? 'if(treeVisibility<hash(gl_FragCoord.xy))discard;' : ''}
 ${
   kind === 'wind' || kind === 'canopy'
     ? `float brush=noise(p*14.5)+.4*noise(p*33.);
 diffuseColor.rgb*=.58+.54*brush+.24*smoothstep(.69,.88,brush);
 if(brush<.32)discard;`
     : ''
 }
 ${kind === 'solid' ? `diffuseColor.rgb*=.83+.2*noise(p*5.)+.14*noise(p*38.);` : ''}
 ${kind === 'ground' ? `diffuseColor.rgb*=.73+.25*noise(p*2.)+.22*noise(p*14.)+.1*noise(p*65.);` : ''}
 `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
 ${kind === 'glass' ? 'outgoingLight=mix(outgoingLight,vec3(1.75,.71,.19),dark);' : ''}
 ${
   kind === 'water'
     ? `
 vec2 w=vPlace.xz;
 float ripple=noise(w*vec2(3.,11.)+vec2(.45,.65)*clock+noise(w*3.+clock*.27)*1.8);
 float sky=noise(w*vec2(.42,1.)+ripple*.55);
 outgoingLight=mix(outgoingLight,vec3(.76,.93,1.)*(1.-dark*.85),.24*smoothstep(.38,.9,sky)+.47*smoothstep(.8,.96,ripple));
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
    l.shadow.normalBias = 0.027
    l.shadow.bias = -0.00018
    l.shadow.radius = 2
    scene.add(this.sky, l, l.target)
  }
  update(hour: number, dt: number, center: T.Vector3) {
    this.hour += (((hour - this.hour + 36) % 24) - 12) * (1 - Math.exp(-dt * 3))
    const a = ((this.hour - 6) * tau) / 24,
      s = Math.sin(a)
    const day = clamp((s + 0.18) * 3),
      warm = day * clamp(1.4 - s * 1.8)
    night.value = clamp(1 - day + warm * 0.48)
    this.fog.color.set(0x334974).lerp(new T.Color(0xc5e0ed), day).lerp(new T.Color(0xffb580), warm)
    this.sky.color.set(0x9fbbff).lerp(new T.Color(0xd9ecff), day)
    this.sky.groundColor.set(0x746491).lerp(new T.Color(0xffdfbf), day)
    this.sky.intensity = 0.83 + day * 0.85 - warm * 0.53
    this.sun.position
      .copy(center)
      .add(new V(-0.65 + Math.cos(a) * 0.58, Math.max(0.29, s), 0.52).normalize().multiplyScalar(51))
    this.sun.target.position.copy(center)
    this.sun.color.set(0xa4beff).lerp(new T.Color(0xfff3d6), day).lerp(new T.Color(0xff9150), warm)
    this.sun.intensity = 0.79 + day * 1.9
  }
}
