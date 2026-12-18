import { hub, register } from '../core/hub.js';
import { PI, abs, cos, floor, hypot, min, sin } from '../core/network.js';
import { low } from '../core/graphics.js';
import { surfaces } from './photography.js';
import { T, box, camera, cylinder, grain, mesh, pick, quad, rand, renderer, scene, sky } from './world.js';
import { horizon, partitionScenery } from './panorama.js';
import { localFrame } from './landmarks.js';
register({ get portFinish() { return portFinish }, get harbour() { return harbour }, get settleBerth() { return settleBerth }, set settleBerth(v) { settleBerth = v }, get girder() { return girder }, set girder(v) { girder = v }, get shipCrane() { return shipCrane }, set shipCrane(v) { shipCrane = v }, get freightColours() { return freightColours }, get cargoRow() { return cargoRow }, set cargoRow(v) { cargoRow = v }, get freightTerminal() { return freightTerminal }, set freightTerminal(v) { freightTerminal = v }, get hull() { return hull }, set hull(v) { hull = v }, get containership() { return containership }, set containership(v) { containership = v }, get ferry() { return ferry }, set ferry(v) { ferry = v }, get marina() { return marina }, set marina(v) { marina = v }, get oldSeed() { return oldSeed }, get mirrorCamera() { return mirrorCamera }, get reflectionVP() { return reflectionVP }, get reflectedDir() { return reflectedDir }, get lastBayEye() { return lastBayEye }, get bayTarget() { return bayTarget }, set bayTarget(v) { bayTarget = v }, get lastBayYaw() { return lastBayYaw }, set lastBayYaw(v) { lastBayYaw = v }, get lastBayAspect() { return lastBayAspect }, set lastBayAspect(v) { lastBayAspect = v }, get lastBayFov() { return lastBayFov }, set lastBayFov(v) { lastBayFov = v }, get seaUniforms() { return seaUniforms }, get waterGrid() { return waterGrid }, get ocean() { return ocean }, get lastBayPitch() { return lastBayPitch }, set lastBayPitch(v) { lastBayPitch = v }, get updateBay() { return updateBay }, set updateBay(v) { updateBay = v } });

// Quays are visible from most of the waterfront, well beyond the building
// streaming radius. Batch whole berths into a small number of static meshes.
const portFinish = new T.ShaderMaterial({
  vertexColors:true,
  side:T.DoubleSide,
  vertexShader:`
    varying vec3 pigment,w;
    void main(){
      w=position;
      pigment=color;
      vec3 rel=w-cameraPosition;
      rel.y-=dot(rel.xz,rel.xz)/14300000.;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
    }`,
  fragmentShader:`
    varying vec3 pigment,w;
    void main(){
      vec3 n=normalize(cross(dFdx(w),dFdy(w)));
      float d=distance(w,cameraPosition);
      vec3 sky=vec3(.73,.82,.89);
      float sun=max(0.,dot(n,normalize(vec3(.82,1.,.48))));
      vec3 rgb=sqrt(pigment*(.49+.72*sun));
      float air=1.-exp(-d*.000193);
      gl_FragColor=vec4(mix(rgb,sky,air),1.);
    }`
});
const harbour = new T.Group();
function settleBerth() {
  const part=mesh(portFinish);
  partitionScenery(part,part.geometry,310);
  part.layers.enable(1);
  harbour.add(part)
}

// A rectangular steel member between any two points in a vertical plane.
function girder(x,y,z,X,Y,Z,r,c) {
  const h=hypot(X-x,Z-z);
  if (h<.001) {
    box(x,min(y,Y),z,2*r,abs(y-Y),2*r,c);
    return
  }
  const u=(X-x)/h,v=(Z-z)/h;
  const L=hypot(h,Y-y);
  const c1=r*(Y-y)/L, c2=r*h/L;
  const vertices=[];
  for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
    const p=[a*v*r+b*c1*u,-b*c2,-a*u*r+b*c1*v];
    vertices.push([[x+p[0],y+p[1],z+p[2]],[X+p[0],Y+p[1],Z+p[2]]])
  }
  for (let i=0;i<4;i++) {
    const [a,b]=vertices[i], [d,e]=vertices[(i+1)%4];
    quad(a,b,e,d,c,1-.075*i)
  }
}

function shipCrane(x,z,a,raised,k) {
  localFrame(x,z,a,()=>{
    const steel=k%5===1 ? 0x4288a2 : 0x579ab5;
    const dark=0x345d72, frost=0xe6e5d9;
    const lift=raised?1.066:0;
    for (const t of [-1,1]) {
      for (const s of [-1,1]) {
        box(15*s,2.4,11*t,3.8,3.1,10.7,dark);
        girder(15*s,4.7,11*t,12*s,53,8*t,1.22,steel);
        girder(15*s,11.8,11*t,12*s,45,-8*t,.36,steel);
        girder(15*s,11.8,11*t,0,45,8*t,.49,steel)
      }
      box(0,12,11*t,32,1.78,1.55,steel);
      box(-12,46,8*t,92,3.52,2.34,steel);
      girder(-10,48,8*t,6,83,4.15*t,1.11,steel);
      girder(13,48,8*t,6,83,4.15*t,.95,steel);
      box(6,82,4.15*t,2.5,2.8,2.3,0xba5645);
      const end=80*cos(lift)+13, top=80*sin(lift)+48;
      girder(13,48,8*t,end,top,5.6*t,1.37,steel);
      for (const [X,Y] of [[-57,49],[-38,49],[end,top],[.57*end,48+(top-48)*.57]])
        girder(6,83,4.15*t,X,Y,7*t,.174,dark);
      girder(13,49,8*t,end,top+1.6,5.6*t,.17,frost);
      box(end,top,5.6*t,1.8,1.6,1.97,0xcd6143)
    }
    for (let i=0; i<10; i++) box(-50+i*7,46.94,0,.81,.94,16,steel);
    box(-31,49,0,22.26,7.3,15.95,frost);
    box(-30,56.35,0,23,.42,16.23,dark);
    box(-31,49,8,18,1.79,.16,0x45829f);
    box(6,82,0,2.9,1.7,10.6,steel);
    box(12,42.7,0,5.52,3.4,4.56,0xe9ece7);
    box(12,43.3,0,5.69,1.75,4.73,0x345462);
    const trolley=raised?4:22+16*(k%3);
    const load=raised ? 38 : 17+3.1*(k%6);
    for(const dir of [-1,1]) girder(trolley,load,dir*4.4,trolley,46,dir*4.4,.15,dark);
    box(trolley,load,0,3.3,1.44,11.3,0xd18c2d)
  })
}

const freightColours=[0x944230,0x326b83,0x4c9589,0xc3b89f,0x773f3b,0xbb7243,0xe1dfd3,0x818993,0x496780,0x579fae];
function cargoRow(x,z,a,n,levels,base=3.1) {
  // Corrugated sides, corner castings and deep gaps read as horizontal
  // stripes at street distance. Use a single block for a stack of one colour.
  localFrame(x,z,a,()=>{
    for (let j=0;j<n;j++) {
      const t=12.36*j;
      const count=1+floor(rand()*levels);
      for (let k=0;k<count;k++) {
        const c=pick(freightColours);
        box(0,base+2.64*k,t,2.51,2.57,12.08,c);
        box(-1.28,base+2.64*k+.25,t-4.81,.06,1.92,.91,0xdee0d8)
      }
    }
  })
}

function freightTerminal() {
  // Two rails offset by 30 m on Muelle Juan Carlos I and the north quay.
  for (const [i,z] of [-1960,-1883,-1816,-1645,-1568,-1382,-1310,-1198,-1063,-962,-859,-744,-638].entries())
    shipCrane(327.1-(z+556)*.0375,z,.0375,i%6===1 || i%6===0,i);
  for (let j=0; j<4; j++) shipCrane(8+95*j,-2031+j*3.65,-PI*.5+.039,j===2,j);
  settleBerth();
  for (let j=0; j<2; j++) shipCrane(202+j*72,-469-j*53,.93,j===1,j);
  for (let j=0; j<3; j++) shipCrane(1095+j*134,-297+4.1*j,-PI*.5+.03,j===2,j);
  for (let j=0; j<5; j++) shipCrane(1520+4.31*j,-191+133*j,-.03,j<2,j);
  settleBerth();

  // Western apron and view along the lines of stacked containers.
  localFrame(-85,-1260,.0375,()=>{
    box(0,-1.7,0,11,5,1310,0x8c897e);
    box(2,3.21,0,6,.41,1310,0xa9a594)
  });
  for (let i=0; i<10; i++) {
    const z=-1864+128*i;
    const x=-51-(z+1760)*.0375;
    for (let j=0; j<2; j++) cargoRow(x+46*j,z,.0375,9,j?5:3);
    box(x+15,3.42,z+75,.68,29,.68,0x546269);
    box(x+15,32.43,z+75,3.42,.84,3.45,0xd9d8d1)
  }
  for (let i=0;i<4;i++) cargoRow(72+68*i,-1934,.0375,106,4);
  for (let i=0;i<5;i++) cargoRow(1086+88*i,-245,-.03,39,4);
  settleBerth()
}

// Ships are static scenery in the water. Their hulls taper towards the bows
// and have a dark boot stripe, cabin windows, deck equipment and a funnel.
function hull(L,beam,base,height,color) {
  let prev;
  for (const [v,r,h] of [[-.5,.04,.94],[-.44,.68,.78],[-.35,.96,.58],[-.24,1,.56],[.34,1,.58],[.48,.93,.6],[.5,.76,.62]]) {
    const z=L*v, w=beam*r*.5;
    const row=[[-w,base+height,z],[-.96*w,base+height*h,z],[-.84*w,base-.5,z],[.84*w,base-.5,z],[.96*w,base+height*h,z],[w,base+height,z]];
    if(prev) {
      for(let j=0;j<5;j++) quad(prev[j],row[j],row[j+1],prev[j+1],j===2?0x9b4838:color,.75+.05*j);
      quad(prev[0],prev[5],row[5],row[0],0x758087)
    } else quad(row[0],row[2],row[3],row[5],color);
    prev=row
  }
  quad(prev[0],prev[5],prev[3],prev[2],color)
}

function containership(x,z,a) {
  localFrame(x,z,a,()=>{
    hull(324,43,0,14.4,0x25445e);
    for (let i=-3;i<=3;i++) cargoRow(i*5.26,-119,0,15,5,14.4);
    for (let j=0;j<6;j++) {
      box(0,14.4+3.1*j,87,28,2.82,19,0xeaddc9);
      box(0,16.2+3.1*j,87,28.28,.91,19.1,0x344c56)
    }
    box(0,33,87,43,4,19,0xe3e6e2);
    box(0,35,87,43.31,1.27,19.22,0x263e48);
    box(0,33,106,7.55,10,7.2,0xce5834);
    box(0,43,106,7.59,2,7.34,0x252731);
    cylinder(2,84,37,.365,11,0xe5e2ce,6)
  })
}

function ferry(x,z,a,colour) {
  localFrame(x,z,a,()=>{
    hull(131,24,0,8.35,0xe7e5df);
    box(0,8.36,1.6,22.4,1.32,107,colour);
    for (let i=0;i<4;i++) {
      const h=9.68+i*3.1;
      box(0,h,2,22-i*.51,3.19,102-i*4,0xe7e6df);
      for (const s of [-1,1]) {
        const x=s*(11.11-i*.255);
        box(x,h+1.33,1,.086,1.13,90-i*3.9,0x203742);
        for (let k=-10; k<=10; k++) box(x+s*.053,h+1.28,k*3.54,.088,1.29,.35,0xd4d8d3);
        if (i===2) for(const t of [8,19,30]) box(s*11.54,h,t,2.17,2.2,8.7,0xdb823a)
      }
    }
    box(0,21.98,-31,24,2.98,12.5,0xf2eee6);
    box(0,22.88,-31,24.25,1.34,12.88,0x24414b);
    box(0,22,18,8.15,8.7,11.47,colour);
    box(0,30.68,18,8.3,1.48,11.6,0x293741);
    for (const t of [-24,30]) {
      cylinder(0,t,22,.29,10.4,0xe6e8df,7);
      box(0,30,t,6.52,.38,.48,0xbec5bf)
    }
  })
}

function marina() {
  for (const [i,x] of [-104,-70,-42,-12,28,78,115].entries()) {
    const z = i < 4 ? 1065 : 1291;
    const a = i<4 ? .02 : -.04;
    localFrame(x,z,a,()=>{
      box(0,0,0,2,.64,111,0xa48d6e);
      for (let j=-6;j<=6;j++) for(const side of [-1,1]) {
        if (rand()<.31) continue;
        localFrame(side*7.7,j*7,PI*.5,()=>{
          hull(8+rand()*2.2,3.14,0,1.25,0xf4f3ec);
          box(0,1.25,0,2.38,.67,3.64,0xdde1da);
          box(0,1.68,0,2.47,.52,3.13,0x384e61);
          box(0,2.21,0,2.56,.096,3.72,0xf2f1e9);
          if (rand()>.42) box(0,1.8,0,.095,6+rand()*7,.1,0xcfd4d9)
        })
      }
    })
  }
  settleBerth()
}

const oldSeed=hub.seed;
hub.seed=5719;
freightTerminal();
containership(421,-1805,.0375);
containership(1685,234,-.025);
ferry(90,178,PI-.08,0x256492);
ferry(278,-117,-.1,0xb84d35);
settleBerth();
marina();
hub.seed=oldSeed;
scene.add(harbour);

// Draw a small reflected view of just the skyline, watercraft and port.
// The low setting uses the sky map and never allocates a reflection target.
const mirrorCamera = new T.PerspectiveCamera();
mirrorCamera.layers.set(1);
sky.layers.enable(1);
horizon.layers.enable(1);
const reflectionVP = new T.Matrix4(), reflectedDir = new T.Vector3();
const lastBayEye = new T.Vector3(Infinity,Infinity,Infinity);
let bayTarget, lastBayYaw=Infinity, lastBayAspect=0, lastBayFov=0;
const seaUniforms = {
  clouds: {value:surfaces.skyMap},grain: {value:grain},
  mirror: {value:null},mirrorVP:{value:reflectionVP},
  useMirror:{value:false},swell:{value:0}
};
// Concentrate geometry near the viewer. Distant sea level needs the same
// curvature as the terrain so the water does not cover the port from a hill.
const waterGrid = new T.PlaneGeometry(2,2,56,56);
for(let i=0;i<waterGrid.attributes.position.count;i++) {
  const p=waterGrid.attributes.position;
  p.setXY(i,80000*p.getX(i)**3,80000*p.getY(i)**3)
}
const ocean = new T.Mesh(waterGrid,new T.ShaderMaterial({
  uniforms:seaUniforms,
  vertexShader:`
    varying vec3 w;
    varying vec4 reflected;
    uniform mat4 mirrorVP;
    void main(){
      w=(modelMatrix*vec4(position,1.)).xyz;
      reflected=mirrorVP*vec4(w,1.);
      vec3 rel=w-cameraPosition;
      rel.y-=dot(rel.xz,rel.xz)/14300000.;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);
    }`,
  fragmentShader:`
    varying vec3 w;
    varying vec4 reflected;
    uniform sampler2D clouds,grain,mirror;
    uniform bool useMirror;
    uniform float swell;
    void main(){
      vec3 ray=w-cameraPosition;
      float d=length(ray);
      vec3 V=ray/d;
      vec2 uv=w.xz;
      // The two inland bores at La Menacha dip below the bay plane.
      if(all(lessThan(abs(uv-vec2(-1768.,-3466.)),vec2(58.,48.)))) discard;
      float a=texture2D(grain,uv*vec2(.022,.003)+swell*vec2(.0003,.0012)).r-.5;
      float b=texture2D(grain,mat2(.041,.032,-.032,.041)*uv+vec2(.003,.002)*swell).r-.5;
      float c=texture2D(grain,uv*vec2(.0053,.0013)+vec2(.0001,.00052)*swell).r-.5;
      float wash=texture2D(grain,uv*.000139+vec2(.0001)*swell).r;
      vec2 wave=vec2(.62*a+.27*c+.18*b,.38*b+.17*a+.23*c);
      vec3 n=normalize(vec3(wave.x*.195,1.,wave.y*.25));
      vec3 R=reflect(V,n);
      float fresnel=pow(1.-clamp(-dot(V,n),0.,1.),4.);
      vec2 skyUV=vec2(atan(R.z,R.x)*.15915494+.5,acos(max(R.y,0.))*.63661977);
      vec3 env=texture2D(clouds,skyUV).rgb;
      vec3 blue=mix(vec3(.073,.283,.339),vec3(.195,.37,.474),smoothstep(.15,.83,wash));
      float offshore=smoothstep(200.,5900.,d);
      blue=mix(blue,vec3(.159,.321,.442),offshore);
      vec3 water=mix(blue,env*vec3(.72,.875,.986),.088+.395*fresnel);
      if (useMirror && reflected.w>0.){
        vec2 face=.5+.5*reflected.xy/reflected.w;
        float mask=min(min(face.x,1.-face.x),min(face.y,1.-face.y));
        vec2 shift=vec2(wave.y*.034,wave.x*.065);
        vec3 port=texture2D(mirror,face+shift).rgb;
        float blend=smoothstep(.01,.08,mask)*(.08+.36*fresnel)*(1.-.7*offshore);
        water=mix(water,port*vec3(.73,.82,.92),blend);
      }
      float glitter=pow(max(0.,dot(R,normalize(vec3(.82,1.,.48)))),310.);
      water+=vec3(.92,.85,.67)*glitter+(a*.11+b*.096+c*.072);
      vec3 haze=mix(vec3(.438,.592,.707),vec3(.757,.835,.89),smoothstep(6000.,33000.,d));
      gl_FragColor=vec4(mix(water,haze,1.-exp(-d*.000112)),1.);
    }`
}));
ocean.rotation.x=-PI/2;
ocean.renderOrder=3;
scene.add(ocean);

let lastBayPitch = Infinity;
function updateBay(eyeX=hub.x, eyeZ=hub.z, yaw=hub.camAngle) {
  ocean.position.set(eyeX,0,eyeZ);
  seaUniforms.swell.value=performance.now()*.001;
  const active=!low && eyeX>-1950 && (sin(yaw)>-.65 || eyeX>-450 || eyeZ>4850);
  seaUniforms.useMirror.value=active;
  if (!active) {
    if (low && bayTarget) {
      bayTarget.dispose();
      bayTarget=null;
      seaUniforms.mirror.value=null;
      lastBayYaw=Infinity
    }
    return
  }
  if (camera.position.distanceToSquared(lastBayEye)<1.17 && abs(yaw-lastBayYaw)<.022 &&
      abs(camera.rotation.x-lastBayPitch)<.022 &&
      camera.aspect===lastBayAspect && camera.fov===lastBayFov) return;
  if (!bayTarget) {
    bayTarget=new T.WebGLRenderTarget(456,248,{depthBuffer:true});
    seaUniforms.mirror.value=bayTarget.texture
  }
  lastBayEye.copy(camera.position);
  lastBayYaw=yaw;
  lastBayPitch=camera.rotation.x;
  lastBayAspect=camera.aspect;
  lastBayFov=camera.fov;
  const m=mirrorCamera;
  m.fov=camera.fov+8;
  m.aspect=camera.aspect;
  m.near=.85;
  m.far=camera.far;
  m.updateProjectionMatrix();
  m.position.copy(camera.position);
  m.position.y*=-1;
  camera.getWorldDirection(reflectedDir);
  reflectedDir.y*=-1;
  m.lookAt(reflectedDir.add(m.position));
  m.updateMatrixWorld();
  reflectionVP.multiplyMatrices(m.projectionMatrix,m.matrixWorldInverse);
  const target=renderer.getRenderTarget();
  renderer.setRenderTarget(bayTarget);
  renderer.render(scene,m);
  renderer.setRenderTarget(target)
}

export { portFinish, harbour, settleBerth, girder, shipCrane, freightColours, cargoRow, freightTerminal, hull, containership, ferry, marina, oldSeed, mirrorCamera, reflectionVP, reflectedDir, lastBayEye, bayTarget, lastBayYaw, lastBayAspect, lastBayFov, seaUniforms, waterGrid, ocean, lastBayPitch, updateBay };
