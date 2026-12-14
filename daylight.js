'use strict';
// An orthographic depth cache follows the car in steps. Only static scenery
// contributes to the map. Movement within a block reuses the same shadows.
const sunDir = new T.Vector3(.82, 1, .48).normalize();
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
    if(maskUV.x<0. && texture2D(leafMask,vec2(-maskUV.x,maskUV.y)).a<.39) discard;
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
  sunUniforms.carOrigin.value.set(x, h, z);
  sunUniforms.carHeading.value.set(sin(angle), cos(angle));
  sunUniforms.eco.value = low;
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
  const omit = [car, sky, horizon, ocean, cityOutline];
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
  uniform vec3 sunVector,carOrigin;
  uniform vec2 carHeading;
  uniform bool eco;
  varying vec3 vStreetPos;
  float shelter(vec3 pos,vec3 n){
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
      vec3 ambient=vec3(.46,.52,.62)*(.87+.13*normalW.y);
      vec3 direct=vec3(.96,.865,.71)*sunlight;
      outgoingLight*=ambient+direct*(1.-shade);
      ${kind==='ground'?`
        vec3 delta=vStreetPos-carOrigin;
        vec2 local=vec2(dot(delta.xz,carHeading.yx),dot(delta.xz,vec2(-carHeading.x,carHeading.y)));
        float ao=length(max(abs(local)-vec2(.73,1.56),vec2(0.)));
        vec2 projected=local+vec2(dot(vec2(.55,.32),carHeading.yx),dot(vec2(.55,.32),vec2(-carHeading.x,carHeading.y)));
        float body=length(max(abs(projected)-vec2(.85,1.85),vec2(0.)));
        outgoingLight*=1.-.53*(1.-smoothstep(.12,.28,body))*(1.-shade);
        outgoingLight*=.28+.72*smoothstep(.04,.67,ao);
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
