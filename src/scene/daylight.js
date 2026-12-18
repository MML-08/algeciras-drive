import { hub, register } from '../core/hub.js';
import { cos, hypot, min, sin } from '../core/network.js';
import { lite, low } from '../core/graphics.js';
import { T, hills, material, renderer, scene, sky } from './world.js';
import { cityOutline, horizon } from './panorama.js';
import { foliage } from './vegetation.js';
import { facadeMaterial } from './facades.js';
import { ocean } from './harbour.js';
register({ get sunDir() { return sunDir }, get sunlight() { return sunlight }, get depthOnly() { return depthOnly }, get lightMatrix() { return lightMatrix }, get sunUniforms() { return sunUniforms }, get shadowTarget() { return shadowTarget }, set shadowTarget(v) { shadowTarget = v }, get lastSunX() { return lastSunX }, set lastSunX(v) { lastSunX = v }, get lastSunZ() { return lastSunZ }, set lastSunZ(v) { lastSunZ = v }, get updateLight() { return updateLight }, set updateLight(v) { updateLight = v }, get lightGLSL() { return lightGLSL }, get lightMaterial() { return lightMaterial }, set lightMaterial(v) { lightMaterial = v } });

// An orthographic depth cache follows the car in steps. Only static scenery
// contributes to the map. Movement within a block reuses the same shadows.
const sunDir = new T.Vector3(.734, .884, .978).normalize();
const sunlight = new T.OrthographicCamera(-84, 84, 84, -84, 1, 390);
const depthOnly = new T.MeshDepthMaterial({
  side: T.DoubleSide
});
depthOnly.colorWrite = false;
// Skip the thin railing cutouts in the cached depth pass. Their spacing is
// close to the texel size, which would otherwise cause flickering stripes.
depthOnly.onBeforeCompile = shader => {
  shader.uniforms.leafMask = { value: foliage.map };
  shader.fragmentShader = 'uniform sampler2D leafMask; varying vec2 maskUV;\n' + shader.fragmentShader.replace(
    '#include <clipping_planes_fragment>', `
    #include <clipping_planes_fragment>
    if(maskUV.x<0. && texture2D(leafMask,vec2(-maskUV.x,maskUV.y)).a<.34) discard;
  `);
  shader.vertexShader = 'varying vec2 maskUV;\n' + shader.vertexShader.replace('#include <project_vertex>', `
    maskUV=uv;
    #include <project_vertex>
    if (floor(uv.x/128.)==64.) gl_Position=vec4(2.,2.,2.,1.);
  `)
};
depthOnly.defaultAttributeValues = { uv: [0,0] };
const lightMatrix = new T.Matrix4();
const sunUniforms = {
  sunDepth: {
    value: null
  },
  sunMatrix: {
    value: lightMatrix
  },
  shadowStep: {
    value: 1 / 1536
  },
  sunVector: {
    value: sunDir
  },
  carOrigin: {
    value: new T.Vector3()
  },
  pedestrian: {value:new T.Vector3()},
  tailGlow: {value:0},
  carHeading: {
    value: new T.Vector2()
  },
  eco: {
    value: false
  }
};
let shadowTarget, lastSunX = Infinity,
  lastSunZ = Infinity;

function updateLight(x, z, h) {
  sunUniforms.tailGlow.value=hub.flameStrength*min(1,hub.flameTime*12);
  sunUniforms.pedestrian.value.set(x,z,hub.driver?.visible ? 1 : 0);
  sunUniforms.carOrigin.value.copy(hub.car.position);
  sunUniforms.carHeading.value.set(sin(hub.angle), cos(hub.angle));
  sunUniforms.eco.value = low;
  if (lite) {
    if (shadowTarget) shadowTarget.dispose();
    shadowTarget = null;
    sunUniforms.sunDepth.value = null;
    sunUniforms.shadowStep.value = 0;
    return
  }
  const res = low ? 768 : 2048;
  if (!shadowTarget || shadowTarget.width !== res) {
    if (shadowTarget) shadowTarget.dispose();
    shadowTarget = new T.WebGLRenderTarget(res, res, {
      depthTexture: new T.DepthTexture(res, res, T.UnsignedIntType),
      minFilter: T.NearestFilter,
      magFilter: T.NearestFilter
    });
    sunUniforms.sunDepth.value = shadowTarget.depthTexture;
    sunUniforms.shadowStep.value = 1 / res;
    lastSunX = Infinity
  }
  if (hypot(x - lastSunX, z - lastSunZ) < 26) return;
  lastSunX = x;
  lastSunZ = z;
  sunlight.position.set(x, h, z).addScaledVector(sunDir, 184);
  sunlight.lookAt(x, h, z);
  sunlight.updateMatrixWorld();
  lightMatrix.multiplyMatrices(sunlight.projectionMatrix, sunlight.matrixWorldInverse);
  const omit = [hub.car, hub.driver, sky, horizon, ocean, cityOutline, hills].filter(item=>item?.visible);
  for (const item of omit) item.visible = false;
  scene.overrideMaterial = depthOnly;
  renderer.setRenderTarget(shadowTarget);
  renderer.render(scene, sunlight);
  renderer.setRenderTarget(null);
  scene.overrideMaterial = null;
  for (const item of omit) item.visible = true
}
const lightGLSL = `
  uniform sampler2D sunDepth;
  uniform mat4 sunMatrix;
  uniform float shadowStep;
  uniform float tailGlow;
  uniform vec3 sunVector,carOrigin,pedestrian;
  uniform vec2 carHeading;
  uniform bool eco;
  varying vec3 vStreetPos;
  float shelter(vec3 pos,vec3 n){
    if(shadowStep==0.)return 0.;
    vec3 uvw=(sunMatrix*vec4(pos+n*(shadowStep*142.),1.)).xyz*.5+.5;
    float edge=max(abs(uvw.x-.5),abs(uvw.y-.5));
    if(edge>.497)return 0.;
    float depth=uvw.z-shadowStep*.43;
    vec2 g=uvw.xy/shadowStep-.5;
    vec2 f=fract(g);
    vec2 p=(floor(g)+.5)*shadowStep;
    vec2 offset=vec2(shadowStep,0.);
    float a=step(texture2D(sunDepth,p).x,depth);
    float b=step(texture2D(sunDepth,p+offset.xy).x,depth);
    float c=step(texture2D(sunDepth,p+offset.yx).x,depth);
    float d=step(texture2D(sunDepth,p+offset.xx).x,depth);
    float visibility=mix(mix(a,b,f.x),mix(c,d,f.x),f.y);
    return visibility*(1.-smoothstep(.38,.495,edge));
  }
`;

function lightMaterial(mat, kind) {
  const modify = mat.onBeforeCompile;
  const id = mat.customProgramCacheKey();
  mat.customProgramCacheKey = () => id + '-sun-' + kind;
  mat.onBeforeCompile = function(shader, renderer) {
    modify.call(this, shader, renderer);
    Object.assign(shader.uniforms, sunUniforms);
    shader.vertexShader = 'varying vec3 vStreetPos;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n vStreetPos=(modelMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader = lightGLSL + shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 normalW=normalize(cross(dFdx(vStreetPos),dFdy(vStreetPos)));
      float sunlight=max(0.,dot(normalW,sunVector));
      float shade=shelter(vStreetPos,normalW);
      vec3 ambient=vec3(.325,.399,.51)*(.85+.15*normalW.y);
      vec3 direct=vec3(1.237,1.116,.904)*sunlight;
      ${kind==='foliage'?`
        // Leaves transmit some light from behind and scatter it through the crown.
        float backlit=max(0.,dot(-normalW,sunVector));
        direct+=vec3(.41,.44,.207)*backlit;
        ambient+=vec3(.061,.074,.037);
      `:''}
      outgoingLight*=ambient+direct*(1.-shade);
      ${kind==='ground'?`
        vec3 delta=vStreetPos-carOrigin;
        vec2 local=vec2(dot(delta.xz,carHeading.yx),dot(delta.xz,vec2(-carHeading.x,carHeading.y)));
        float ao=length(max(abs(local)-vec2(.73,1.56),vec2(0.)));
        vec2 castDir=sunVector.xz/sunVector.y;
        if(pedestrian.z>0.){
          vec2 offset=vStreetPos.xz-pedestrian.xy;
          float t=clamp(-dot(offset,castDir)/dot(castDir,castDir),0.,1.61);
          float width=.133+.118*smoothstep(.55,1.04,t)-.1*smoothstep(1.37,1.6,t);
          float shadow=1.-smoothstep(width-.055,width+.082,length(offset+castDir*t));
          outgoingLight*=1.-.56*shadow*(1.-shade);
          outgoingLight*=.45+.55*smoothstep(.06,.43,length(offset));
        }
        vec2 shift=vec2(dot(castDir,carHeading.yx),dot(castDir,vec2(-carHeading.x,carHeading.y)));
        float shell=length(max(abs(local+shift*.65)-vec2(.93,1.962),vec2(0.)));
        float top=length(max(abs(local+shift*1.22)-vec2(.72,1.12),vec2(0.)));
        float projected=min(shell,top);
        float wheel=length(max(abs(abs(local)-vec2(.89,1.355))-vec2(.105,.146),vec2(0.)));
        outgoingLight*=1.-.65*(1.-smoothstep(.04,.221,projected))*(1.-shade);
        outgoingLight*=(.19+.81*smoothstep(.05,.69,ao))*(.23+.77*smoothstep(0.,.26,wheel));
        if(tailGlow>0.){
          vec2 offset=(vec2(abs(local.x),local.y)-vec2(.672,2.76))*vec2(1.7,1.08);
          outgoingLight+=vec3(.52,.127,.013)*tailGlow*max(0.,1.-length(offset));
        }
        vec3 viewRay=normalize(vStreetPos-cameraPosition);
        float sparkle=max(0.,dot(reflect(viewRay,normalW),sunVector));
        float glint=clamp(diffuseColor.r*6.,.24,1.);
        outgoingLight+=vec3(.104,.09,.078)*pow(sparkle,13.)*glint*(1.-shade);
        float horizonFade=smoothstep(38.,540.,length(cameraPosition-vStreetPos));
        outgoingLight=mix(outgoingLight,vec3(.232,.309,.371),.27*horizonFade);
      `:''}
      #include <opaque_fragment>
    `)
  };
  return mat
}
lightMaterial(material, 'objects');
lightMaterial(facadeMaterial, 'architecture');
lightMaterial(foliage, 'foliage');

export { sunDir, sunlight, depthOnly, lightMatrix, sunUniforms, shadowTarget, lastSunX, lastSunZ, updateLight, lightGLSL, lightMaterial };
