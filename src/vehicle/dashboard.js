import { hub, register } from '../core/hub.js';
import { $, PI, atan2, cos, max, min, sin } from '../core/network.js';
import { low } from '../core/graphics.js';
import { carPassage, deckHeight } from '../core/roadworks.js';
import { T, blob, box, camera, mesh, quad, tri } from '../scene/world.js';
import { districtProbe } from '../scene/architecture.js';
import { sunUniforms } from '../scene/daylight.js';
import { bonnet, car, exterior, greenhouse, tag, wheels } from './coupe.js';
register({ get cabin() { return cabin }, get dashboardMat() { return dashboardMat }, get driverX() { return driverX }, get steeringRing() { return steeringRing }, get darkLeather() { return darkLeather }, get charcoal() { return charcoal }, get seam() { return seam }, get rimPoint() { return rimPoint }, get instruments() { return instruments }, get instrumentMap() { return instrumentMap }, get dials() { return dials }, get cabinMap() { return cabinMap }, get navigatorFrame() { return navigatorFrame }, get navigationScreen() { return navigationScreen }, get mirrorBack() { return mirrorBack }, get mirrorGlass() { return mirrorGlass }, get lastCluster() { return lastCluster }, set lastCluster(v) { lastCluster = v }, get drawCluster() { return drawCluster }, set drawCluster(v) { drawCluster = v }, get driverCamera() { return driverCamera }, set driverCamera(v) { driverCamera = v } });

// A separate interior in car coordinates. No second world render is needed
// for the rear-view mirror. It shares the paint's environment capture.
const cabin=new T.Group();
car.add(cabin);
cabin.visible=false;
const dashboardMat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
const driverX=-.342;
const steeringRing=new T.Group();
cabin.add(steeringRing);
steeringRing.position.set(driverX,.738,-.267);
steeringRing.rotation.x=-.198;
const darkLeather=0x171a20, charcoal=0x262b30, seam=0x545c63;
// Leather rim with a flat bottom, thumb grips and stitched inner edge.
const rimPoint=(a,r,z)=>[cos(a)*r,max(-.86,sin(a))*r,z];
for (let i=0;i<72;i++) {
  const a=PI*i/36,b=PI*(i+1)/36;
  for (let j=0;j<10;j++) {
    const point=(a,t)=>{
      const radius=.019+.005*Math.exp(-((sin(a)-.23)**2)*58);
      return rimPoint(a,.194+cos(t)*radius,sin(t)*radius)
    };
    const t=j*PI/5,T=t+PI/5;
    quad(point(a,t),point(b,t),point(b,T),point(a,T),i===17 || i===18 ? 0xf3b12b : 0x22262b,
      .73+.34*cos(t)*sin(a)+.21*sin(t))
  }
  quad(rimPoint(a,.181,.015),rimPoint(a+.053,.181,.015),
    rimPoint(a+.053,.179,.015),rimPoint(a,.179,.015),0xb38b53)
}
for(const s of [-1,1]){
  const p=(u,v)=>[s*u,v,.012];
  quad(p(.044,-.066),p(.184,-.057),p(.184,.016),p(.027,.046),0x21252a);
  quad(p(.08,-.059),p(.185,-.053),p(.185,-.043),p(.08,-.042),0x7d848a);
  quad(p(.014,-.056),p(.052,-.057),p(.036,-.17),p(.011,-.17),0x6a7074);
  for(let i=0;i<3;i++){
    const x=s*(.093+i*.028);
    box(x,-.018,.018,.024,.026,.008,0x41494e);
    box(x,-.006,.023,.011,.002,.001,0xb6c1bc)
  }
}
blob(0,0,.033,.091,.081,.033,0x202429,20);
blob(0,0,.066,.034,.034,.005,0x8e969c,20);
blob(0,0,.07,.031,.031,.005,0x0d1116,20);
for(const s of [-1,1])tri([0,.021,.076],[s*.019,-.012,.076],[0,.001,.076],0xe8a633);
steeringRing.add(mesh(dashboardMat));

// Padded dash, instrument binnacle, stitched trim and demister vents.
for (let i=0;i<30;i++) {
  const x=-.91+i*1.82/30, X=x+1.82/30;
  const h=t=>.92+.094*Math.exp(-((t-driverX)**2)*16)+.037*t*t;
  const p=(t,d,y)=>[t,y,d-.129*t*t];
  for(const [z,y,Z,Y,color] of [
    [-1.297,-.093,-1.024,-.032,0x30363b],[-1.024,-.032,-.71,0,0x393e43],
    [-.71,0,-.624,-.02,0x282e36],[-.624,-.02,-.554,-.119,darkLeather],
    [-.554,-.119,-.56,-.133,0x8c9395],[-.56,-.133,-.574,-.167,0x192024],
    [-.574,-.167,-.49,-.55,0x1b2024]
  ]) quad(p(x,z,h(x)+y),p(X,z,h(X)+y),p(X,Z,h(X)+Y),p(x,Z,h(x)+Y),color);
  if(i%2===0) quad(p(x,-.75,h(x)+.002),p(x+.041,-.75,h(x+.041)+.002),
    p(x+.041,-.756,h(x+.041)+.002),p(x,-.756,h(x)+.002),0x797870)
}
for(const s of [-1,1]) {
  const a=[s*.855,.91,-.764], b=[s*.779,1.629,-.024];
  // Window frames and a narrow rubber gasket along the A-pillar.
  for (const [w,offset,color] of [[.081,0,0x15191c],[.053,.016,0x35383b],[.006,.018,0x626567]]) {
    const shift=(p,k)=>[p[0]-s*k,p[1],p[2]+offset];
    quad(shift(a,0),shift(a,w),shift(b,w*.72),shift(b,0),color)
  }
  box(s*.81,.174,-.003,.14,.766,1.48,0x282f34);
  box(s*.81,.925,-.012,.133,.018,1.48,0x53585a);
  for(let i=0;i<21;i++)box(s*(.278+i*.019),.936,-1.021,.009,.006,.076,0x11151c)
}
// Brushed trim, paddles, two flush vents and their centre adjusters.
for(const s of [-1,1]) {
  box(driverX+s*.141,.687,-.319,.032,.18,.012,0x646b70);
  box(driverX+s*.141,.837,-.311,.018,.003,.002,0xbfc6c9);
  if(s>0)box(driverX+s*.141,.83,-.311,.003,.018,.002,0xbfc6c9);
  box(driverX+s*.21,.836,-.54,.005,.16,.011,0x69717a);
  box(.103+s*.133,.782,-.495,.007,.16,.014,0x818b93);
  box(.142+s*.097,.695,-.48,.047,.013,.018,0xaab0b1);
}
box(.142,.773,-.501,.393,.006,.02,0xf2ad32);
box(.142,.665,-.495,.393,.006,.025,0x9ca5ac);
box(.142,.671,-.489,.009,.093,.027,0x353b40);
box(.142,.682,-.523,.393,.197,.026,0x13181c);
for(let j=0;j<6;j++)box(.142,.681+.014*j,-.497,.382,.006,.023,0x606569);
box(driverX,.704,-.618,.453,.284,.143,0x15191d);
box(0,.176,-.67,1.75,.651,.248,darkLeather);
box(.031,1.5,-.533,.023,.24,.02,0x171b1f);
cabin.add(mesh(dashboardMat));
const instruments=document.createElement('canvas');
instruments.width=704;
instruments.height=264;
const instrumentMap=new T.CanvasTexture(instruments);
instrumentMap.colorSpace=T.SRGBColorSpace;
instrumentMap.minFilter=T.LinearFilter;
instrumentMap.generateMipmaps=false;
const dials=new T.Mesh(new T.PlaneGeometry(.412,.154),
  new T.MeshBasicMaterial({map:instrumentMap}));
dials.position.set(driverX,.918,-.534);
dials.rotation.x=-.122;
cabin.add(dials);
const cabinMap = new T.CanvasTexture($('mini'));
cabinMap.colorSpace=T.SRGBColorSpace;
cabinMap.generateMipmaps=false;
cabinMap.minFilter=T.LinearFilter;
const navigatorFrame=new T.Mesh(new T.BoxGeometry(.257,.164,.03),new T.MeshBasicMaterial({color:0x0b1115}));
navigatorFrame.position.set(.103,.859,-.495);
navigatorFrame.rotation.x=-.131;
cabin.add(navigatorFrame);
const navigationScreen=new T.Mesh(new T.PlaneGeometry(.229,.136),new T.MeshBasicMaterial({map:cabinMap}));
cabinMap.repeat.set(.98,.582);
cabinMap.offset.set(.01,.209);
navigationScreen.position.z=.016;
navigatorFrame.add(navigationScreen);

const mirrorBack=new T.Mesh(new T.BoxGeometry(.258,.078,.024),new T.MeshBasicMaterial({color:0x15191b}));
mirrorBack.position.set(.031,1.49,-.532);
mirrorBack.rotation.y=-.126;
cabin.add(mirrorBack);
const mirrorGlass=new T.Mesh(new T.PlaneGeometry(.244,.061),new T.ShaderMaterial({
  uniforms:{rear:districtProbe,yaw:sunUniforms.carHeading},
  vertexShader:`
    varying vec2 vUV;
    void main(){vUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
  fragmentShader:`
    uniform samplerCube rear;
    uniform vec2 yaw;
    varying vec2 vUV;
    void main(){
      vec2 p=(vUV-.5)*vec2(1.59,.398);
      vec3 R=normalize(vec3(p.x*yaw.y-yaw.x,p.y-.012,p.x*yaw.x+yaw.y));
      gl_FragColor=vec4(textureCube(rear,R).rgb*vec3(.65,.72,.75),1.);
      #include <colorspace_fragment>
    }
  `
}));
mirrorGlass.position.z=.013;
mirrorBack.add(mirrorGlass);
let lastCluster='';
function drawCluster(km,percent){
  const gear=hub.gearLabel();
  const altitude=Math.round(deckHeight(hub.x,hub.z,carPassage));
  const key=km+' '+gear+' '+percent+' '+altitude;
  if(key===lastCluster)return;
  lastCluster=key;
  const c=instruments.getContext('2d');
  c.fillStyle='#0a1014';
  c.fillRect(0,0,704,264);
  const label=(txt,px,py,size,fill='#f2fafb')=>{
    c.font='bold '+size+'px Arial';
    c.textAlign='center';
    c.fillStyle=fill;
    c.fillText(txt,px,py)
  };
  const arc=(start,finish,r,w,col)=>{
    c.strokeStyle=col;
    c.lineWidth=w;
    c.beginPath();c.arc(352,161,r,start,finish);c.stroke()
  };
  arc(.84*PI,2.16*PI,132,9,'#35424c');
  if(km>0)arc(.84*PI,(.84+1.32*km/hub.maxKmh)*PI,132,9,'#53e4c4');
  for(let j=0;j<=32;j++)arc((.84+j*.041)*PI,(.845+j*.041)*PI,148,j%4?5:12,j>28?'#f75c37':'#81979f');
  label(km,352,174,113);
  label('km/h',351,216,25,'#b4d7db');
  label(gear,108,148,65,'#82e8ce');
  label('PENDIENTE',584,109,16,'#a8b5bd');
  label((percent>0?'+':'')+percent+'%',581,154,38);
  label(altitude+' m',581,197,23,'#b1cecc');
  instrumentMap.needsUpdate=true
}
function driverCamera(onFoot=false) {
  const firstPerson=!onFoot && hub.view===2;
  const outside=onFoot || hub.view<2;
  cabin.visible=firstPerson;
  mirrorBack.visible=firstPerson && !low;
  greenhouse.visible=exterior.visible=outside;
  bonnet.visible=!outside;
  tag.visible=outside;
  for (const wheel of wheels) wheel.visible=outside;
  steeringRing.rotation.z=-hub.steer*1.21;
  if(outside)return false;
  const eye=firstPerson?[driverX,1.23,.39]:[0,1.126,-.839];
  camera.position.set(...eye).applyQuaternion(car.quaternion).add(car.position);
  camera.quaternion.copy(car.quaternion);
  const swing=atan2(sin(hub.camAngle-hub.angle),cos(hub.camAngle-hub.angle));
  camera.rotateY(-max(-1.39,min(1.39,swing)));
  camera.rotateX(firstPerson?-.125:-.081);
  return true
}

export { cabin, dashboardMat, driverX, steeringRing, darkLeather, charcoal, seam, rimPoint, instruments, instrumentMap, dials, cabinMap, navigatorFrame, navigationScreen, mirrorBack, mirrorGlass, lastCluster, drawCluster, driverCamera };
