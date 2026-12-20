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
  float falloff=smoothstep(.128,z<focal?.51:.43,abs(z/focal-1.));
  float radius=z>planes.y*.99?0.:falloff*mix(2.05,4.33,cinema);
  vec3 rgb=texture2D(colour,coord).rgb;
  float weight=1.;
  vec2 dir=vec2(.0,1.);
  vec3 bloom=vec3(0.);
  for(int i=0;i<12;i++){
    vec2 tap=texel*dir*sqrt((float(i)+.5)/12.);
    if(radius>.08){
      vec2 uv=coord+tap*radius;
      float w=smoothstep(-1.38,-.2,eyeZ(uv)-z);
      rgb+=texture2D(colour,uv).rgb*w;
      weight+=w;
    }
    if(lamps>.32){
      vec3 hot=texture2D(colour,coord+tap*mix(8.,13.,cinema)).rgb;
      bloom+=max(hot-vec3(.96,.4,.11),vec3(0.))*smoothstep(1.,1.85,hot.r);
    }
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  rgb/=weight;
  rgb*=1.-.109*contact*(1.-falloff*.8);
  rgb+=bloom*(lamps*mix(.1,.17,cinema)/12.);
  gl_FragColor=vec4(rgb,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
export class Lens {
  private target?: T.WebGLRenderTarget
  private screen = new T.Scene()
  private ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private uniforms = {
    colour: { value: null as T.Texture | null },
    zBuffer: { value: null as T.DepthTexture | null },
    texel: { value: new T.Vector2() },
    planes: { value: new T.Vector2() },
    focal: range,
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
    u.cinema.value += ((focus ? 1 : 0) - u.cinema.value) * (1 - Math.exp(-dt * 3))
    renderer.toneMappingExposure *= 1 + 0.043 * u.cinema.value
    renderer.setRenderTarget(this.target)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    renderer.render(this.screen, this.ortho)
  }
}
