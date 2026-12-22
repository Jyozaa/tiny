import * as T from 'three'
import { night, range } from './atmosphere'

// One resolve for local occlusion, focus falloff and warm highlights. Depth
// is sampled in camera space so zoom and safe camera lifts move focus together.
const fragmentShader = `
uniform sampler2D colour, zBuffer;
uniform vec2 texel, planes;
uniform float focal, cinema, lamps;
varying vec2 coord;
float eyeZ(vec2 uv){
  float z=texture2D(zBuffer,uv).x;
  return planes.x*planes.y/mix(planes.y,planes.x,z);
}
float occlusion(vec2 offset,float z){
  // Opposite samples cancel a continuous slope. Ignore distant silhouettes.
  float a=z-eyeZ(coord+offset), b=z-eyeZ(coord-offset);
  return smoothstep(.013,.12,a+b)*(1.-smoothstep(.26,.83,max(abs(a),abs(b))));
}
void main(){
  float z=eyeZ(coord);
  vec2 unit=texel*clamp(100./z,2.,9.);
  float contact=occlusion(unit*vec2(1.,0.),z)+occlusion(unit*vec2(0.,1.),z)
    +occlusion(unit*vec2(1.22,1.22),z)+occlusion(unit*vec2(1.22,-1.22),z);
  // Defocus follows the difference in reciprocal eye distance. Hold a
  // broader in-focus region for editing and for very close views.
  float nearField=1.-smoothstep(7.,20.,focal);
  float coc=abs(1.-focal/max(.1,z));
  float falloff=smoothstep(mix(.118,.091,cinema)+nearField*.055,z<focal?.61:.33,coc);
  if(z>planes.y*.99)falloff=0.;
  float radius=z>planes.y*.99?0.:falloff*mix(3.65,6.2,cinema)*clamp(.00124/texel.y,.76,1.55);
  vec3 rgb=texture2D(colour,coord).rgb;
  float weight=1.;
  vec2 dir=vec2(.0,1.);
  vec3 bloom=vec3(0.);
  float taps=radius>3.4?12.:radius>1.45?8.:4.;
  for(int i=0;i<12;i++){
    if(float(i)>=taps && (lamps<=.32||i>=6))break;
    vec2 tap=texel*dir*sqrt((float(i)+.5)/taps);
    if(radius>.36 && float(i)<taps){
      vec2 uv=coord+tap*radius;
      float delta=eyeZ(uv)-z;
      float w=smoothstep(-1.14,-.11,delta)*(1.-.88*smoothstep(.6,2.,delta));
      rgb+=texture2D(colour,uv).rgb*w;
      weight+=w;
    }
    if(lamps>.32&&i<6){
      vec3 hot=texture2D(colour,coord+texel*dir*sqrt((float(i)+.5)/6.)*mix(7.,12.,cinema)).rgb;
      bloom+=max(hot-vec3(.96,.4,.11),vec3(0.))*smoothstep(1.,1.85,hot.r);
    }
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  rgb/=weight;
  rgb*=1.-.095*contact*(1.-falloff*.92);
  rgb+=bloom*(lamps*mix(.094,.143,cinema)/6.);
  gl_FragColor=vec4(rgb,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
export class Lens {
  subject?: T.Vector3
  private target?: T.WebGLRenderTarget
  private screen = new T.Scene()
  private ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private uniforms = {
    colour: { value: null as T.Texture | null },
    zBuffer: { value: null as T.DepthTexture | null },
    texel: { value: new T.Vector2() },
    planes: { value: new T.Vector2() },
    focal: { value: 0 },
    lamps: night,
    cinema: { value: 0 },
  }
  constructor() {
    const shader = new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: this.uniforms,
      vertexShader: `varying vec2 coord;
    void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader,
    })
    this.screen.add(new T.Mesh(new T.PlaneGeometry(2, 2), shader))
  }
  draw(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    camera: T.PerspectiveCamera,
    low: boolean,
    focus: boolean,
    dt: number,
  ) {
    if (low || !renderer.extensions.has('EXT_color_buffer_float')) {
      this.target?.dispose()
      this.target = undefined
      this.uniforms.colour.value = null
      this.uniforms.zBuffer.value = null
      renderer.render(scene, camera)
      return
    }
    const u = this.uniforms
    const { width, height } = renderer.domElement
    if (!this.target) {
      this.target = new T.WebGLRenderTarget(width, height, {
        type: T.HalfFloatType,
        samples: 4,
        depthTexture: new T.DepthTexture(width, height),
      })
      u.colour.value = this.target.texture
      u.zBuffer.value = this.target.depthTexture
    }
    this.target.setSize(width, height)
    u.texel.value.set(1 / width, 1 / height)
    u.planes.value.set(camera.near, camera.far)
    // Bias editing focus toward the selected facade without moving the
    // atmosphere or the camera. A bounded rack avoids focus jumps on hover.
    const distance = range.value
    const target = this.subject
      ? T.MathUtils.clamp(
          -this.subject.clone().applyMatrix4(camera.matrixWorldInverse).z - 1,
          distance * 0.68,
          distance * 1.23,
        )
      : distance
    u.focal.value += (target - u.focal.value) * (u.focal.value ? 1 - Math.exp(-dt * (focus ? 3.5 : 8)) : 1)
    u.cinema.value += ((focus ? 1 : 0) - u.cinema.value) * (1 - Math.exp(-dt * 3))
    renderer.toneMappingExposure *= 1 + 0.043 * u.cinema.value
    renderer.setRenderTarget(this.target)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    renderer.render(this.screen, this.ortho)
  }
}
