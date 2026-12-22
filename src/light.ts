import { windField } from './weather'
import { mirror, project, level, second } from './reflection'
import * as T from 'three'
import { air, atmosphere } from './atmosphere'
export { Lighting, time, night, range } from './atmosphere'

const common = `
 varying vec3 vPlace;
 varying vec3 vSurface;
 ${windField}
 varying float treeVisibility;
 varying float vSheltered;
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
 float lime=step(2.5,vFinish);
 float tile=step(1.5,vFinish)-lime;
 float age=vWeather.x;
 float grit=mottling(vSurface*14.);
 float patina=mottling(vSurface*3.6);
 float fibre=mottling(vSurface*vec3(32.,3.5,32.)+patina*1.4);
 diffuseColor.rgb*=mix(.871+.186*patina+.071*grit,.96+.08*patina,lime);
 diffuseColor.rgb*=mix(vec3(1.),vec3(.99,1.,1.04)*(.84+.31*fibre),timber);
 diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.89,.89,.95),vec3(1.09,1.08,1.02),patina),tile);
 // Break up the broad paint on sheltered slopes. Let water streaks run
 // vertically and collect below the roof plate, retaining the local seed.
 float runoff=mottling(vSurface*vec3(5.7,.68,5.7)+.17*patina);
 float chips=smoothstep(.566,.62,patina*.54+grit*.22+runoff*.24);
 float splash=1.-smoothstep(.12,1.19,vSurface.y+.71*(runoff-.5));
 diffuseColor.rgb*=1.-age*vec3(.19,.25,.31)*chips*(.61+splash);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.205,.218,.103),age*tile*.64*smoothstep(.61,.81,runoff*.43+patina*.4+grit*.17));
 float wash=mottling(vSurface*1.42+patina*.26);
 diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.79,.69,.55),vec3(1.114,1.116,1.094),wash)
   *(.71+.29*smoothstep(.28,1.13,vSurface.y+wash*.33)),lime);
 // Layer a chalkier second coat over the warmer render. The chipped
 // margins follow the same wall-space patches through a rotation.
 float plaster=wash*.69+patina*.24+grit*.07;
 float flakes=smoothstep(.39,.414,plaster)-smoothstep(.418,.44,plaster);
 diffuseColor.rgb*=mix(vec3(1.),vec3(1.-(.046+.145*age)*flakes)
   *mix(vec3(.92,.91,.89),vec3(1.),smoothstep(.415,.436,plaster)),lime);
 `,
  canopy: `
 float leaf=mottling(vPlace*8.2)+.58*mottling(vPlace*18.);
 float fleck=smoothstep(.82,1.04,leaf);
 // Break up the outer contour without moving tree anchors or leaf cards.
 float grazing=abs(dot(normalize(vNormal),normalize(vViewPosition)));
 if(leaf<.535-.94*grazing) discard;
 diffuseColor.rgb*=.803+.193*leaf+.146*fleck;
 `,
  ground: `
 if(season < -1.5){
   float ripple=sin(vPlace.x*9.-vPlace.z*12.+4.*noise(vPlace.xz*1.1));
   diffuseColor.rgb*=1.+.072*ripple*smoothstep(.2,.71,noise(vPlace.xz*.51));
 }
 float meadow=noise(p*1.7);
 diffuseColor.rgb*=.82+.28*meadow+.075*noise(p*18.);
 `,
  wind: `diffuseColor.rgb*=.89+.26*noise(p*1.7);`,
}
const pond = `
 vec2 w=vPlace.xz;
 float gust=breeze(w,clock);
 float swell=noise(w*vec2(1.1,4.9)+clock*vec2(.18,.32))+ .13*sin(dot(w,vec2(6.,3.))-clock*1.23);
 float ripple=noise(w*vec2(3.,14.)+vec2(-.39,.61)*clock+1.7*swell);
 bool other=abs(poolLevel2-vPlace.y)<.018;
 vec4 screen=(other?poolProjection2:poolProjection)*vec4(vPlace,1.);
 vec2 uv=screen.xy/max(.01,screen.w)*.5+.5;
 vec3 wave=normalize(vec3(.072*(swell-.5),1.,(.07+.08*gust)*(ripple-.5)));
 vec3 reflectedRay=reflect(ray,wave);
 vec3 reflected=skyAt(reflectedRay);
 if(other||abs(poolLevel-vPlace.y)<.018){
   uv+=wave.xz*.106;
   float edge=max(abs(uv.x-.5),abs(uv.y-.5));
   reflected=mix(other?texture2D(pool2,uv).rgb:texture2D(pool,uv).rgb,reflected,smoothstep(.46,.5,edge));
 }
 float fresnel=.025+.975*pow(1.-clamp(dot(-ray,wave),0.,1.),5.);
 outgoingLight=mix(outgoingLight*.8,reflected,.205+.741*fresnel);
 outgoingLight+=radiance*sunlight*(1.6*pow(max(0.,dot(reflectedRay,sunAxis)),180.)
      +.026*smoothstep(.82,1.,ripple+.13*swell));
`
const response: Record<string, string> = {
  water: pond,
  plumage: `
 float velvet=pow(1.-abs(dot(ray,worldN)),2.);
 outgoingLight+=diffuseColor.rgb*(.067*skyTint+.046*radiance*sunlight*velvet);`,
  glass: `
 float warmth=(.26+.67*mottling(vSurface*.64)+.17*fract(vSurface.y*.52))*smoothstep(.02,.096,diffuseColor.g);
 float glint=pow(1.-abs(dot(worldN,ray)),3.);
 vec3 reflected=reflect(ray,worldN);
 float horizon=smoothstep(-.36,.28,reflected.y+.21*(mottling(vSurface*2.)-.5));
 vec3 scenery=mix(vec3(.091,.116,.106)*skyTint,skyAt(reflected)*.22,horizon);
 outgoingLight=outgoingLight*.52+scenery*vec3(1.19,.81,.84)*(.67+glint+.59*mottling(vSurface*4.))*(1.-dark);
 outgoingLight=mix(outgoingLight,mix(vec3(.043,.045,.059),vec3(2.06,1.28,.45),warmth),pow(dark,2.2));
 `,
  solid: `
 outgoingLight+=diffuseColor.rgb*skyTint*vec3(.274,.291,.343)*(.43+.57*(1.-sunlight))*(1.-.72*dark);
 // Diffuse ground return, strongest on vertical faces near the meadow.
 outgoingLight+=diffuseColor.rgb*vec3(.27,.25,.151)*skyTint*(1.-dark)
   *(1.-abs(worldN.y))*exp(-max(0.,vSurface.y)*.6);
 // Soft occlusion beneath the eaves and warm bounce from the ground.
 float plate=vWeather.y-vSurface.y;
 float overhang=step(.01,vWeather.y)*smoothstep(-.06,.06,plate)*(1.-smoothstep(.04,.72,plate));
 float contact=step(.01,vWeather.y)*(1.-smoothstep(-.17,.53,vSurface.y));
 outgoingLight*=1.-(overhang*.24+contact*.25)*(1.-.76*sunlight);
 outgoingLight+=diffuseColor.rgb*skyTint*vec3(.139,.082,.042)*(1.-dark)*(1.-abs(worldN.y))*(1.-sunlight);

 `,
  canopy: `
 float rim=pow(1.-abs(dot(ray,worldN)),2.);
 float back=pow(max(0.,dot(ray,sunAxis)),2.);
 float wrap=smoothstep(-.64,.65,dot(worldN,sunAxis));
 float transmission=(.08+.39*rim+.55*back)*(.45+.55*wrap);
 outgoingLight*=mix(vec3(.72,.87,1.15),vec3(1.),sunlight*wrap);
 outgoingLight+=diffuseColor.rgb*radiance*vec3(1.19,1.02,.81)
    *transmission*(.08+.92*sunlight)*(.36+fleck*.37);
 `,
  wind: `
 float blade=1.-abs(dot(worldN,sunAxis));
 outgoingLight+=diffuseColor.rgb*radiance*sunlight*(.019+.048*blade)*vec3(1.08,1.,.83);
 `,
}
// A shallow mist layer gathers beyond the focal plane. World-space distance
// keeps the material at the cursor clear at both ends of the zoom range.
const perspective = `
 float depth=max(0.,vViewPosition.z-distanceToTarget+1.5);
 float veil=1.-exp(-haze*(.022*depth+.00126*depth*depth));
 vec3 airLight=mix(skyTint,horizonTint,.55);
 float forwardScatter=pow(max(0.,dot(ray,sunAxis)),3.);
 airLight+=radiance*(.024+.195*forwardScatter)*haze;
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
    m.depthWrite = true
  }
  m.name = kind
  m.customProgramCacheKey = () => kind
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, air)
    if (kind === 'water')
      Object.assign(s.uniforms, {
        pool: mirror,
        poolProjection: project,
        poolLevel: level,
        pool2: second.mirror,
        poolProjection2: second.project,
        poolLevel2: second.level,
      })

    s.vertexShader =
      common +
      'uniform float distanceToTarget,clock;' +
      (kind === 'wind' ? 'attribute float flex;' : '') +
      (kind === 'solid'
        ? 'attribute float finish; attribute vec2 shelter; varying vec2 vWeather; varying float vFinish;'
        : '') +
      '\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
 #include <begin_vertex>
 ${kind === 'solid' ? 'vWeather=shelter/vec2(255.,20.);vFinish=mod(finish,4.);vSheltered=step(4.,finish);' : ''}
 treeVisibility=smoothstep(.645,.755,length((modelViewMatrix*vec4(0.,0.,0.,1.)).xyz)/distanceToTarget);
 vSurface=position;
 ${kind === 'solid' ? '' : 'vSheltered=0.;'}
 vPlace=(modelMatrix*vec4(position,1.)).xyz;
 ${
   ['wind', 'canopy', 'trunk', 'flag'].includes(kind)
     ? `
 float weather=breeze(vPlace.xz,clock);
 float force=weather*(.56+.44*sin(clock*1.73+vPlace.z*.84));
 ${
   kind === 'wind'
     ? `
 float farFade=smoothstep(18.,44.,length(cameraPosition-vPlace));
 transformed.x+=flex*force*.27;
 transformed.z+=flex*.065*sin(clock*1.79+vPlace.x);
 transformed.y-=flex*farFade*.66;`
     : kind === 'flag'
       ? `
 transformed.z+=.097*position.x*(sin(clock*2.9+vPlace.x*5.)+weather);
 `
       : `
 transformed.x+=force*.007*max(0.,position.y-.45)*max(0.,position.y-.45);
 ${
   kind === 'canopy'
     ? `
 float flutter=sin(clock*4.3+position.x*8.+position.z*7.);
 transformed.x+=weather*(.052+.021*flutter);
 transformed.y+=.012*flutter*weather;
 `
     : ''
 }
 `
 }`
     : ''
 }`,
      )
    const vegetation = kind === 'canopy' || kind === 'wind'
    s.fragmentShader =
      common +
      atmosphere +
      volume +
      (kind === 'water'
        ? 'uniform sampler2D pool;uniform mat4 poolProjection;uniform float poolLevel;uniform sampler2D pool2;uniform mat4 poolProjection2;uniform float poolLevel2;'
        : kind === 'solid'
          ? 'varying vec2 vWeather; varying float vFinish;'
          : '') +
      '\n' +
      s.fragmentShader
        // A fixed symmetric five-tap kernel on masonry avoids screen-space
        // interleaved noise on large oblique receivers. Keep foliage soft.
        .replace(
          '#include <shadowmap_pars_fragment>',
          vegetation
            ? '#include <shadowmap_pars_fragment>'
            : T.ShaderChunk.shadowmap_pars_fragment.replace(
                /vogelDiskSample\( (\d), 5, phi \)/g,
                (_, i) =>
                  ['vec2(0.)', 'vec2(.52,.22)', 'vec2(-.52,-.22)', 'vec2(-.22,.52)', 'vec2(.22,-.52)'][+i],
              ),
        )
        .replace(
          '#include <color_fragment>',
          `
 #include <color_fragment>
 vec2 p=vPlace.xz+vPlace.y*vec2(.74,.95);
 ${kind === 'canopy' || kind === 'trunk' ? 'if(treeVisibility<1. && treeVisibility<hash(gl_FragCoord.xy))discard;' : ''}
 ${surfaceColor[kind] ?? ''}
 ${
   kind === 'solid' || kind === 'canopy' || kind === 'wind'
     ? `
 if(season>.5){
  float upward=inverseTransformDirection(normalize(vNormal),viewMatrix).y;
  float cover=${kind === 'wind' ? '0.78' : kind === 'canopy' ? 'smoothstep(-.12,.47,upward+.29*(noise(p*3.)-.5))' : 'smoothstep(.26,.69,upward+.34*(patina-.5))'};
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.895,.94),cover*(1.-vSheltered)*(.69+.3*noise(p*2.6)));
 }else if(season<-.5 && season> -1.5){
  float value=dot(diffuseColor.rgb,vec3(.24,.67,.09));
  ${kind === 'canopy' ? 'diffuseColor.rgb=value*mix(vec3(1.43,.28,.09),vec3(2.36,1.23,.21),smoothstep(.29,.79,.54*noise(p*.103)+.46*noise(p*.32)+.067*leaf));' : kind === 'wind' ? 'diffuseColor.rgb=mix(diffuseColor.rgb,value*vec3(1.43,.89,.29),.57);' : ''}
 }`
     : ''
 }
 // Reduced chroma sensitivity under moonlight, before warm local lighting.
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.29,.57,.14))),smoothstep(.49,1.,dark)*.39);
 `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
 ${kind === 'solid' ? 'roughnessFactor=clamp(.949-.071*timber-.097*tile+.054*(grit-.5)+lime*.076*(wash-.5),.62,1.);' : ''}`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
 ${vegetation ? 'normal*=faceDirection;' : ''}
 ${
   kind === 'solid'
     ? `float relief=(.00064*grit+.00196*patina)*(1.-.86*lime)+.00092*timber*fibre+.0043*lime*wash+.0013*lime*flakes + age*(.0047*chips+.0028*grit+.0022*lime*flakes);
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
 // Slow moving sun breaks in the same world space as the wind.
 float cloud=noise(vPlace.xz*.056-clock*vec2(.014,.008));
 outgoingLight*=1.-.196*(1.-dark)*sunlight*smoothstep(.41,.85,cloud);
 ${perspective}
 #include <opaque_fragment>`,
        )
  }
  return m
}
export const plumage = surface('plumage')
export const canopy = surface('canopy'),
  trunkMaterial = surface('trunk')
export const solid = surface(),
  ground = surface('ground'),
  wind = surface('wind'),
  glass = surface('glass'),
  water = surface('water'),
  flag = surface('flag')
