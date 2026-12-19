import { mirror, project, level } from './reflection'
import * as T from 'three'
import { air, atmosphere } from './atmosphere'
export { Lighting, time, night, range } from './atmosphere'

const common = `
 varying vec3 vPlace;
 varying float treeVisibility;
`
// Reuse Three's PCF result for transmission and glints. Only the sun is
// shadowed. Lamp irradiance is evaluated separately by the standard chunks.
function sunLighting(soft: boolean) {
  return (
    'float sunlight=1.;\n' +
    T.ShaderChunk.lights_fragment_begin
      .replace(
        'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap',
        'sunlight = ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap',
      )
      .replace(
        'directionalLightShadow.shadowRadius,',
        soft ? 'directionalLightShadow.shadowRadius * 1.85,' : 'directionalLightShadow.shadowRadius,',
      )
      .replace(
        'vDirectionalShadowCoord[ i ] ) : 1.0;',
        'vDirectionalShadowCoord[ i ] ) : 1.0; directLight.color *= sunlight;',
      )
  )
}

const volume = `
 float mottling(vec3 v){
   float y=floor(v.y);
   vec2 base=v.xz+y*vec2(7.,23.);
   return mix(noise(base),noise(base+vec2(7.,23.)),smoothstep(0.,1.,fract(v.y)));
 }
`
const surfaceColor: Record<string, string> = {
  solid: `
 float timber=step(.5,vFinish)*(1.-step(1.5,vFinish));
 float tile=step(1.5,vFinish);
 float grit=mottling(vPlace*27.);
 float patina=mottling(vPlace*3.6);
 float fibre=mottling(vPlace*vec3(32.,3.5,32.)+patina*1.4);
 diffuseColor.rgb*=.84+.19*patina+.11*grit;
 diffuseColor.rgb*=mix(vec3(1.),vec3(1.03,.96,.91)*(.86+.27*fibre),timber);
 diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.71,.82,.86),vec3(1.12,1.06,.94),patina),tile);
 `,
  canopy: `
 float leaf=mottling(vPlace*8.2)+.58*mottling(vPlace*18.);
 float fleck=smoothstep(.82,1.04,leaf);
 // Break up the outer contour without moving tree anchors or leaf cards.
 float grazing=abs(dot(normalize(vNormal),normalize(vViewPosition)));
 if(leaf<.535-.94*grazing) discard;
 diffuseColor.rgb*=.67+.31*leaf+.34*fleck;
 `,
  ground: `
 float meadow=noise(p*1.7);
 diffuseColor.rgb*=.76+.32*meadow+.13*noise(p*18.);
 `,
  wind: `diffuseColor.rgb*=.89+.26*noise(p*1.7);`,
}
const pond = `
 vec2 w=vPlace.xz;
 float swell=noise(w*vec2(1.1,4.9)+clock*vec2(.18,.32));
 float ripple=noise(w*vec2(3.,14.)+vec2(-.39,.61)*clock+1.7*swell);
 vec4 screen=poolProjection*vec4(vPlace,1.);
 vec2 uv=screen.xy/max(.01,screen.w)*.5+.5;
 vec3 wave=normalize(vec3(.09*(swell-.5),1.,.16*(ripple-.5)));
 vec3 reflectedRay=reflect(ray,wave);
 vec3 reflected=skyAt(reflectedRay);
 if(abs(poolLevel-vPlace.y)<.03){
   uv+=vec2(.007*(swell-.5),.017*(ripple+swell-1.));
   float edge=max(abs(uv.x-.5),abs(uv.y-.5));
   reflected=mix(texture2D(pool,uv).rgb,reflected,smoothstep(.46,.5,edge));
 }
 float fresnel=.025+.975*pow(1.-clamp(dot(-ray,wave),0.,1.),5.);
 outgoingLight=mix(outgoingLight*.72,reflected,.29+.7*fresnel);
 outgoingLight+=radiance*sunlight*(1.6*pow(max(0.,dot(reflectedRay,sunAxis)),180.)
      +.08*smoothstep(.81,1.,ripple+.12*swell));
`
const response: Record<string, string> = {
  water: pond,
  glass: `
 float warmth=.48+.65*mottling(vPlace*.61)+.18*fract(vPlace.y*.52);
 outgoingLight=mix(outgoingLight+skyTint*.036,vec3(2.71,1.15,.24)*warmth,pow(dark,2.2));
 `,
  solid: `
 // Diffuse ground return, strongest on vertical faces near the meadow.
 outgoingLight+=diffuseColor.rgb*vec3(.11,.12,.06)*skyTint*(1.-dark)
   *(1.-abs(worldN.y))*exp(-max(0.,vPlace.y)*.6);
 `,
  canopy: `
 float rim=pow(1.-abs(dot(ray,worldN)),2.);
 float back=pow(max(0.,dot(ray,sunAxis)),2.);
 float wrap=smoothstep(-.64,.65,dot(worldN,sunAxis));
 float transmission=(.08+.39*rim+.55*back)*(.45+.55*wrap);
 outgoingLight*=mix(vec3(.72,.87,1.15),vec3(1.),sunlight*wrap);
 outgoingLight+=diffuseColor.rgb*radiance*vec3(1.34,1.06,.74)
    *transmission*(.08+.92*sunlight)*(.36+fleck*.37);
 `,
  wind: `
 float blade=1.-abs(dot(worldN,sunAxis));
 outgoingLight+=diffuseColor.rgb*radiance*sunlight*(.036+.086*blade)*vec3(1.27,1.,.58);
 `,
}
// A shallow mist layer gathers beyond the focal plane. World-space distance
// keeps the material at the cursor clear at both ends of the zoom range.
const perspective = `
 float depth=max(0.,vViewPosition.z-distanceToTarget+1.5);
 float veil=1.-exp(-haze*(.017*depth+.0013*depth*depth));
 vec3 airLight=mix(skyTint,horizonTint,.66);
 float forwardScatter=pow(max(0.,dot(ray,sunAxis)),3.);
 airLight+=radiance*(.034+.255*forwardScatter)*haze;
 // When facing low sunlight, lit air is visible even in front of the focal plane.
 float lowSun=(1.-smoothstep(.22,.56,sunAxis.y))*(1.-dark);
 outgoingLight+=radiance*lowSun*forwardScatter*.036*clamp(vViewPosition.z/27.,0.,1.);
 airLight=mix(airLight,skyAt(ray),smoothstep(21.,42.,depth));
 outgoingLight=mix(outgoingLight,airLight,veil);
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
  m.name = kind
  m.customProgramCacheKey = () => kind
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, air)
    if (kind === 'water')
      Object.assign(s.uniforms, { pool: mirror, poolProjection: project, poolLevel: level })

    s.vertexShader =
      common +
      'uniform float distanceToTarget,clock;' +
      (kind === 'solid' ? 'attribute float finish; varying float vFinish;' : '') +
      '\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
 #include <begin_vertex>
 ${kind === 'solid' ? 'vFinish=finish;' : ''}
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
    const vegetation = kind === 'canopy' || kind === 'wind'
    s.fragmentShader =
      common +
      atmosphere +
      volume +
      (kind === 'water'
        ? 'uniform sampler2D pool;uniform mat4 poolProjection;uniform float poolLevel;'
        : kind === 'solid'
          ? 'varying float vFinish;'
          : '') +
      '\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
 #include <color_fragment>
 vec2 p=vPlace.xz+vPlace.y*vec2(.74,.95);
 ${kind === 'canopy' || kind === 'trunk' ? 'if(treeVisibility<hash(gl_FragCoord.xy))discard;' : ''}
 ${surfaceColor[kind] ?? ''}
 // Reduced chroma sensitivity under moonlight, before warm local lighting.
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.29,.57,.14))),smoothstep(.49,1.,dark)*.84);
 `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
 ${kind === 'solid' ? 'roughnessFactor=clamp(.96-.14*timber-.22*tile+.08*(grit-.5),.62,1.);' : ''}`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
 ${kind === 'wind' ? 'normal*=faceDirection;' : ''}
 ${
   kind === 'solid'
     ? `float relief=.00072*grit+.0018*patina+.00066*timber*fibre;
 vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);
 vec3 tilt=dx*(dFdx(relief)/max(dot(dx,dx),.00001))+dy*(dFdy(relief)/max(dot(dy,dy),.00001));
 normal=normalize(normal+tilt);`
     : ''
 }
 vec3 worldN=inverseTransformDirection(normal,viewMatrix);
 vec3 ray=normalize(vPlace-cameraPosition);
 `,
        )
        .replace('#include <lights_fragment_begin>', sunLighting(vegetation || kind === 'ground'))
        .replace(
          '#include <opaque_fragment>',
          `
 ${response[kind] ?? ''}
 ${
   kind === 'ground' || kind === 'wind'
     ? `
 float dapple=smoothstep(.61,.96,noise(p*3.3)+.28*noise(p*9.3));
 outgoingLight+=diffuseColor.rgb*radiance*dapple*.051*(1.-sunlight);
 `
     : ''
 }
 ${perspective}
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
