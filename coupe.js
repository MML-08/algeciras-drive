'use strict';
// Local axes: +Z is the rear bumper, +Y is up. Body and glazing share
// longitudinal sections to keep the pillars flush with the glass.
const car = new T.Group();
scene.add(car);
const reflectionTarget = new T.WebGLCubeRenderTarget(128, {
  minFilter: T.LinearFilter
});
const probe = new T.CubeCamera(.35, 3500, reflectionTarget);
const carPaint = { value: new T.Color(0xf5a608) };
const lampStrength = {value:0};
const finish = new T.ShaderMaterial({
  uniforms: {
    ...sunUniforms,
    localView: {value:reflectionTarget.texture},
    clouds: {value:surfaces.skyMap},
    lacquer: carPaint,
    braking: lampStrength
  },
  side: T.DoubleSide,
  vertexColors: true,
  vertexShader: `
    varying vec3 vStreetPos,vN,vPaint,vCar;
    void main(){
      vN=mat3(modelMatrix)*normal;
      vPaint=color;
      vCar=position;
      vStreetPos=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(vStreetPos,1.);
    }`,
  fragmentShader: lightGLSL + `
    varying vec3 vN,vPaint,vCar;
    uniform samplerCube localView;
    uniform sampler2D clouds;
    uniform vec3 lacquer;
    uniform float braking;
    void main(){
      vec3 N=normalize(vN),V=normalize(cameraPosition-vStreetPos);
      if(dot(N,V)<0.)N=-N;
      vec3 R=reflect(-V,N);
      vec2 uv=vec2(atan(R.z,R.x)*.15915494+.5,acos(clamp(R.y,0.,1.))*.63661977);
      vec3 sky=texture2D(clouds,uv).rgb;
      vec3 env=eco?mix(vec3(.083,.093,.11),sky*sky,smoothstep(-.21,.34,R.y)):textureCube(localView,R).rgb;
      float sun=1.-shelter(vStreetPos,N);
      float facing=clamp(dot(N,V),0.,1.);
      float fresnel=pow(1.-facing,3.8);
      float glint=max(0.,dot(R,sunVector));
      float exposure=max(0.,dot(N,sunVector))*sun;
      bool body=vPaint.r>.984 && vPaint.b<.014 && vPaint.g>.26;
      bool glass=vPaint.r<.009 && vPaint.b>.034 && vPaint.g<.031;
      bool led=vPaint.r>.63 && vPaint.g<.023 && vPaint.b<.016;
      bool rubber=max(max(vPaint.b,vPaint.r),vPaint.g)<.024;
      float level=smoothstep(.04,1.18,vCar.y);
      vec3 ambient=vec3(.31,.36,.46)*(.51+.44*level+.21*N.y);
      vec3 direct=vec3(1.11,1.01,.825)*exposure;
      vec3 color=body?lacquer:vPaint;
      vec3 result=color*(ambient+direct);
      if(body){
        // The base coat has a wider, coloured lobe beneath a clear gloss.
        result+=lacquer*(.14+.26*pow(glint,17.))*sun;
        result*=.78+.22*smoothstep(.21,.89,level);
        result+=env*(.129+.54*fresnel)*(.54+.46*level);
        result+=vec3(1.,.94,.76)*(.55*pow(glint,58.)+1.6*pow(glint,314.))*sun;
      }else if(glass){
        float shade=smoothstep(.83,1.47,vCar.y);
        vec2 seats=vec2(abs(vCar.x)-.425,vCar.y-1.144);
        float headrest=1.-smoothstep(.0,.051,length(max(abs(seats)-vec2(.123,.097),vec2(0.))));
        float mirror=.119+.512*fresnel+.073*shade;
        result=vec3(.008,.015,.022)+env*mirror;
        result*=.86+.14*shade-.36*headrest;
        if(vCar.z>.7){
          float heater=abs(fract(vCar.z*23.)-.5);
          result+=vec3(.033,.023,.011)*(1.-smoothstep(.01,.079,heater));
        }
        result+=vec3(1.,.95,.79)*pow(glint,298.)*sun;
      }else if(led){
        result=vec3(.85,.024,.012)*(.43+1.87*braking)+env*.067;
      }else{
        float spec=rubber?.022:.178;
        result+=env*spec*(.56+.44*fresnel);
        result+=vec3(1.,.95,.8)*spec*pow(glint,94.)*sun;
      }
      gl_FragColor=vec4(result,1.);
      #include <colorspace_fragment>
    }`
});
let probeX = Infinity,
  probeZ = Infinity,
  face = 6;

function reflectSurroundings() {
  if (low) {
    probeX = Infinity;
    districtProbe.value = null;
    districtReflect.value = false;
    return
  }
  const {
    x,
    y,
    z
  } = car.position;
  const delta = hypot(probeX - x, probeZ - z);
  if (delta < 4 && face === 6) return;
  car.visible = false;
  // The storefronts share this cube. Never sample the current render target.
  districtProbe.value = null;
  districtReflect.value = false;
  if (delta > 35) {
    probe.position.set(x, y + 1.12, z);
    probe.update(renderer, scene);
    face = 6;
    probeX = x;
    probeZ = z
  } else {
    // One mirrored direction per frame avoids a six-view spike while driving.
    if (face === 6) {
      face = 0;
      probeX = x;
      probeZ = z
    }
    probe.position.set(x, y + 1.12, z);
    probe.updateMatrixWorld(true);
    renderer.setRenderTarget(reflectionTarget, face);
    renderer.render(scene, probe.children[face++]);
    renderer.setRenderTarget(null)
  }
  districtProbe.value = reflectionTarget.texture;
  districtReflect.value = true;
  car.visible = true
}
// The coupe is built from curved panels in local metres. Group all the panels
// by visibility (exterior, cabin glass) and preserve the sharp seams between them.
const gold=0xffb707, carbon=0x141619, glazing=0x11283a;
const bright=0xd4d7d4, alloy=0x8c949d, ivoryLamp=0xeaf5fa, ledRed=0xf51a12;
const slices=(n,fn)=>Array.from({length:n+1},(_,j)=>fn(j/n,j));
const shells={p:[],c:[],i:[]};
function panelGrid(rows,pigment) {
  const count=rows[0].length, tint=col(pigment);
  for(let i=0;i<rows.length;i++)for(let j=0;j<count;j++){
    const v=shells.p.length/3;
    shells.p.push(...rows[i][j]);
    shells.c.push(tint.r,tint.g,tint.b);
    if(i && j)shells.i.push(v-count-1,v-count,v,v-count-1,v,v-1)
  }
}
function carPanels(parent) {
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(shells.p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(shells.c,3));
  g.setIndex(shells.i.slice());
  g.computeVertexNormals();
  const part=new T.Mesh(g,finish);
  parent.add(part);
  shells.p.length=shells.c.length=shells.i.length=0;
  return part
}
function section(points,z) {
  for(let i=1;i<points.length;i++){
    const [a,A]=points[i-1],[b,B]=points[i];
    if(z<=b)return A+(B-A)*(z-a)/(b-a)
  }
  return points.at(-1)[1]
}
const stations=[
  [-2.235,.747],[-2.15,.84],[-1.95,.927],[-1.65,.967],[-1.38,.979],
  [-1.17,.964],[-.7,.931],[.08,.919],[.67,.941],[1.08,.993],
  [1.32,1.005],[1.58,.994],[1.83,.966],[2.04,.908],[2.145,.84],[2.216,.758]
];
const deck=[
  [-2.235,.574],[-2.13,.685],[-1.88,.75],[-1.47,.833],[-1.16,.878],
  [-.82,.913],[.44,.95],[1.17,.988],[1.56,1.012],[1.765,1.006],
  [1.945,.984],[2.11,.969],[2.216,.915]
];
const body=[];
function wingSection(z) {
  const w=section(stations,z),h=section(deck,z);
  const gap=abs(abs(z)-1.355);
  const arch=gap<.409?.363+Math.sqrt(.409**2-gap**2):.145;
  const flare=Math.exp(-gap*gap*4.8);
  const edge=h-.082+.125*flare;
  const d=max(0,edge-arch);
  const row=[
    [0,h,z],[w*.402,h-.011,z],[w*.583,h-.024,z],
    [w*.662,h-.019+.022*flare,z],[w*.742,h-.012+.071*flare,z],
    [w*.825,h-.012+.096*flare,z],[w*.912,h-.029+.113*flare,z],
    [w*.976,h-.055+.121*flare,z],[w,edge,z],
    [w*.998,edge-.038,z],[w*.989,arch+.71*d,z],
    [w*.977,arch+.43*d,z],[w*.968,arch+.266*d,z],
    [w*.965,arch+.114*d,z],[w*.95,arch,z],[w*.78,arch-.018,z]
  ];
  return [...row.slice(1).reverse().map(([x,y,z])=>[-x,y,z]),...row]
}
for(let i=0;i<=105;i++)body.push(wingSection(-2.235+4.451*i/105));
for(const row of body)for(const p of row){
  const u=abs(p[0])/.943,z=p[2];
  const weight=max(0,(abs(z)-1.712)/.526);
  p[2]-=Math.sign(z)*weight*(.107+.44*u**5);
  p[1]-=.086*weight
}
panelGrid(body,gold);
for(const s of [-1,1]){
  const at=(a,t)=>[s*(section(stations,t)*.975+.004),a,t];
  // Lower side sill, crease, side intake, door shut lines and inset handle.
  panelGrid(slices(22,u=>{
    const z=-.978+1.965*u, x=s*section(stations,z);
    return [[x*.96,.166,z],[x*.985,.193,z],[x*.974,.213+.036*u*u,z]]
  }),carbon);
  panelGrid(slices(18,u=>{
    const z=-.926+1.728*u, h=.331+.098*u+.049*u**3;
    return [at(h,z),at(h+.018*u,z)]
  }),0x6a4830);
  for(const rear of [false,true])panelGrid(slices(18,u=>{
    const y=.229+u*.631, z=rear?.769-.296*(1-u)**3:-.875+.061*sin(u*PI);
    const x=s*section(stations,z)*(.964+.038*u);
    return [[x,y,z],[x,y,z+.009]]
  }),0x443425);
  const handle=(a,r)=>[s*.939,.794+.027*sin(a)*r,.459+.117*cos(a)*r];
  panelGrid(slices(16,t=>[handle(t*PI*2,1),handle(t*PI*2,0)]),carbon);
  panelGrid(slices(12,t=>{
    const z=.36+t*.192;
    return [[s*.949,.79,z],[s*.953,.812,z]]
  }),alloy);
  // A black liner behind each wheel and the rolled lip over the tread.
  for(const e of [-1,1]) {
    const arc=(a,r,d)=>{
      const z=1.355*e+cos(a)*r;
      return [s*(section(stations,z)-d),.363+sin(a)*r,z]
    };
    panelGrid(slices(32,t=>[arc(PI*t,.386,.033),arc(PI*t,.397,.318)]),carbon);
    panelGrid(slices(32,t=>[arc(PI*t,.397,.04),arc(PI*t,.414,.024),arc(PI*t,.429,.016)]),gold)
  }
  // Body-colour door mirrors on a narrow pedestal.
  box(s*.895,.945,-.765,.19,.042,.085,carbon);
  panelGrid(slices(10,t=>slices(20,u=>[
    s*(1.013+.138*sin(PI*t)*cos(PI*2*u)),1.021+.075*cos(PI*t),-.756+.11*sin(PI*t)*sin(2*PI*u)
  ])),gold);
  panelGrid(slices(18,t=>[0,1].map(r=>[s*(1.02+.111*r*cos(PI*t*2)),
    1.019+.061*r*sin(PI*t*2),-.637-.026*r])),glazing)
}
// The fascia is a loft of the same rolled section at both ends of the car.
// Lenses, shut lines, vents and the plate follow its curvature.
for(const end of [-1,1]){
  const rear=end>0, half=rear?.974:.946;
  const h=rear?.98:.696;
  const profile=rear?
    [[.12,-.045],[.24,.006],[.35,.04],[.423,.032],[.484,.012],[.564,.009],[.67,.022],
      [.75,.029],[.834,.022],[.892,.004],[.944,-.026],[.98,-.055]]:
    [[.12,-.015],[.211,.023],[.295,.012],[.419,.001],[.456,.01],[.56,.017],[.638,-.019],[.696,-.059]];
  const endPoint=(u,y,d=0)=>{
    const curved=(rear?.421:.49)*abs(u)**5.4;
    const edge=(rear?.974:.974)-.023*max(0,.35-y)+.008*sin(y*PI);
    return [half*u*edge,y,end*((rear?2.185:2.197)+section(profile,y)-curved+d)]
  };
  panelGrid(profile.map(([y])=>slices(36,t=>endPoint(2*t-1,y))),gold);
  panelGrid(slices(6,t=>slices(36,i=>{
    const u=i*2-1;
    const [X,Y,Z]=endPoint(u,h);
    const y=h+(rear?.01:.12)*t+.038*sin(PI*t);
    return [X*(1-.09*t),y+.036*abs(u)**3*t-.085*t*t, Z-end*.32*t]
  })),gold);
  function stripe(a,b,low,high,tint,offset=.018,steps=14){
    panelGrid(slices(steps,t=>{
      const u=a+(b-a)*t;
      return [endPoint(u,typeof low==='function'?low(t):low,offset),
              endPoint(u,typeof high==='function'?high(t):high,offset)]
    }),tint)
  }
  stripe(-.997,.997,.125,.203,carbon,.02,36);
  stripe(-.975,.975,.128,.145,0x444a4d,.032,36);
  if(rear) {
    // Recessed plate housing, broad valance and a small integrated lip.
    stripe(-.355,.355,t=>.412+.008*sin(PI*t),.59,carbon,.019);
    stripe(-.865,.865,.202,.298,carbon,.019,38);
    stripe(-.746,.746,.671,.691,0x342c28,.037,32);
    stripe(-.852,.852,.871,.879,0x683c1c,.019,34);
    panelGrid(slices(42,t=>{
      const u=t*2-1, width=1-u**6;
      return [endPoint(u,.942,.012),endPoint(u,.97+.044*width,.01),
        endPoint(u,.971+.036*width,.064),endPoint(u,.953,.063)]
    }),carbon);
    for(let i=-3;i<=3;i++) {
      const t=i*.117;
      const d=.121*(1-.33*abs(i)/3);
      panelGrid([[endPoint(t-.013,.112,d),endPoint(t+.013,.112,d)],
        [endPoint(t-.013,.233,.061),endPoint(t+.013,.233,.061)]],0x383c3d)
    }
  }else{
    stripe(-.59,.59,.185,.39,carbon,.021,20);
    stripe(-.473,.473,.431,.541,carbon,.019,23);
    for(let j=0;j<5;j++)stripe(-.555,.555,.203+j*.038,.211+j*.038,0x434c51,.024,23)
  }
  for(const s of [-1,1]){
    if(rear){
      const base=t=>.682-.026*sin(t*PI)+.061*t*t;
      stripe(s*.235,s*.991,t=>base(t)-.056,t=>base(t)+.144-.045*t,0x2d0b14,.04,24);
      stripe(s*.235,s*.989,t=>base(t)-.025,t=>base(t)+.117-.04*t,0x75121a,.045,24);
      stripe(s*.261,s*.967,t=>base(t)+.073-.043*t,t=>base(t)+.105-.041*t,ledRed,.052,25);
      stripe(s*.261,s*.967,t=>base(t)-.012+.019*t,t=>base(t)+.015+.009*t,ledRed,.052,25);
      stripe(s*.4,s*.754,t=>base(t)+.025,t=>base(t)+.045,0xcea594,.051);
      stripe(s*.769,s*.948,.34,t=>.367+.048*t,0x9d1c17,.048);
      stripe(s*.51,s*.666,.584,.602,alloy,.016);
      // Three slim, swept LED bars run through each lens.
      for(let j=0;j<3;j++){
        const a=.27+.106*j;
        panelGrid([0,1].map(t=>[endPoint(s*(a+.06*t),.677+.078*t,.06),
          endPoint(s*(a+.054+.06*t),.677+.078*t,.06)]),ledRed)
      }
      // Dual tailpipe surrounds with a rolled metal edge and a deep barrel.
      const pipe=(t,r,z)=>[s*(.65+.139*r*cos(t*PI*2)),.232+.066*r*sin(t*PI*2),z-.043*cos(2*t*PI)];
      panelGrid(slices(24,t=>[pipe(t,1.08,2.117),pipe(t,1,2.227),pipe(t,.92,2.239),pipe(t,.785,2.23)]),alloy);
      panelGrid(slices(24,t=>[pipe(t,.788,2.222),pipe(t,0,2.206)]),0x070b0e)
    }else{
      const y=t=>.499+.058*t+.031*t*t;
      stripe(s*.406,s*.993,t=>y(t)-.062,t=>y(t)+.096,carbon,.035,22);
      stripe(s*.427,s*.976,t=>y(t)-.028,t=>y(t)+.067,0x5c7285,.043,18);
      stripe(s*.437,s*.964,t=>y(t)+.037,t=>y(t)+.065,ivoryLamp,.057,19);
      stripe(s*.496,s*.878,t=>y(t)-.014,t=>y(t)+.01,bright,.058,17);
      stripe(s*.63,s*.917,t=>.201+.047*t,t=>.387-.053*t,carbon,.043,16);
      for(let j=0;j<4;j++)stripe(s*.65,s*.873,.243+j*.026,.248+j*.026,alloy,.051)
    }
  }
  const y=rear?.775:.586;
  panelGrid(slices(24,t=>[0,1].map(r=>endPoint(r*.061*cos(t*PI*2),y+.042*r*sin(t*PI*2),.052))),alloy);
  panelGrid(slices(24,t=>[0,1].map(r=>endPoint(r*.048*cos(t*PI*2),y+.031*r*sin(t*PI*2),.057))),0x1a2431);
  stripe(-.027,.023,t=>y-.011+.026*t,t=>y-.004+.026*t,bright,.062)
}
const exterior=carPanels(car);
panelGrid(body.slice(0,30),gold);
const bonnet=carPanels(car);
bonnet.visible=false;
const roof=[
  [-1.297,.869],[-1.16,.957],[-.693,1.289],[-.489,1.391],[-.262,1.437],
  [.153,1.459],[.36,1.442],[.576,1.405],[.78,1.347],[1.39,1.094],[1.67,.994]
];
function canopy(z,t) {
  const h=section(roof,z), base=section(deck,z)-.051;
  const w=.858-.406*(h-base);
  return [t*w,h-.058*t*t-.041*t**8,z]
}
function sideGlass(z,t,s){
  const [x,y]=canopy(z,s), base=section(deck,z)-.064;
  return [x*(1-t)+s*(.865*t+.026*sin(t*PI)),y*(1-t)+base*t,z]
}
for(const [a,b,c] of [
  [-1.297,-1.16,carbon],[-1.16,-.537,glazing],[-.537,-.488,carbon],[-.488,.564,gold],
  [.564,.609,carbon],[.609,1.491,glazing],[1.491,1.566,carbon],[1.566,1.67,gold]
])panelGrid(slices(15,t=>slices(18,u=>canopy(a+(b-a)*t,u*2-1))),c);
for(const s of [-1,1]){
  for (const [a,b,tint] of [
    [-1.297,-1.112,gold],[-1.112,-1.071,carbon],[-1.071,.292,glazing],[.292,.368,carbon],
    [.368,1.058,glazing],[1.058,1.128,carbon],[1.128,1.67,gold]
  ])panelGrid(slices(16,t=>slices(6,k=>sideGlass(a+(b-a)*t,k,s))),tint);
  const lip=(p,d=.009)=>[p[0]+s*d,p[1]+.01,p[2]];
  panelGrid(slices(48,t=>{
    const z=-1.24+t*2.88;
    return [lip(canopy(z,.902*s)),lip(canopy(z,s)),lip(sideGlass(z,.056,s))]
  }),gold);
  panelGrid(slices(48,t=>{
    const z=-1.1+t*2.229;
    return [lip(sideGlass(z,.89,s)),lip(sideGlass(z,1,s))]
  }),carbon);
  panelGrid(slices(35,t=>{
    const z=-.973+t*2.083;
    return [lip(sideGlass(z,.89,s),.016),lip(sideGlass(z,.94,s),.016)]
  }),alloy)
}
const greenhouse=carPanels(car);
const details=mesh(finish);
details.geometry.computeVertexNormals();
car.add(details);
const wheels = [];
for (const s of [-1, 1])
  for (const z of [-1.355, 1.355]) {
    const wheel = new T.Group();
    wheel.position.set(s * .857, .335, z);
    car.add(wheel);
    wheels.push(wheel);
    // Tyre and rim are concentric turned surfaces around the local X axis.
    function turned(profile, color) {
      for (let i = 0; i < 32; i++) {
        const at = (j, t) => [s * profile[j][0], profile[j][1] * cos(t * PI / 16), profile[j][1] * sin(t *
          PI / 16)];
        for (let j = 1; j < profile.length; j++) quad(at(j - 1, i), at(j, i), at(j, i + 1), at(j - 1, i +
          1), color)
      }
    }
    turned([
      [-.17, .23],
      [-.165, .337],
      [-.135, .362],
      [.085, .362],
      [.121, .339],
      [.127, .257]
    ], 0x1d1e20);
    turned([
      [.125, .263],
      [.133, .244],
      [.119, .235],
      [.06, .23]
    ], 0xbab9b2);
    turned([
      [.075, .23],
      [.075, 0]
    ], 0x333943);
    turned([
      [.126, .065],
      [.13, 0]
    ], 0x989d9a);
    for (let j = 0; j < 10; j++) {
      const at = (a, r) => [s * .124, r * cos(a), r * sin(a)];
      let a = j * PI / 5;
      quad(at(a, .055), at(a + .4, .055), at(a + .24, .244), at(a + .08, .244), 0xadb2b8)
    }
    const part = mesh(finish);
    part.geometry.computeVertexNormals();
    wheel.add(part)
  }
