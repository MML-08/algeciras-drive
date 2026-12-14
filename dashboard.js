'use strict';
// A separate interior in car coordinates. No second world render is needed
// for the rear-view mirror. It shares the paint's environment capture.
const cabin=new T.Group();
car.add(cabin);
cabin.visible=false;
const dashboardMat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
const driverX=-.342;
const steeringRing=new T.Group();
cabin.add(steeringRing);
steeringRing.position.set(driverX,.746,-.282);
steeringRing.rotation.x=-.198;
const darkLeather=0x171a20, charcoal=0x262b30, seam=0x545c63;
const rimMesh=new T.Mesh(new T.TorusGeometry(.194,.0184,9,54),
  new T.MeshBasicMaterial({color:0x15191e}));
steeringRing.add(rimMesh);
for(const s of [-1,1]){
  const p=(u,v)=>[s*u,v,.012];
  quad(p(.044,-.066),p(.184,-.057),p(.184,.016),p(.027,.046),0x21252a);
  quad(p(.08,-.059),p(.185,-.053),p(.185,-.043),p(.08,-.042),0x7d848a);
  for(let i=0;i<3;i++)box(s*(.087+i*.029),-.012,.018,.021,.022,.008,0x535e64)
}
box(0,.172,.003,.016,.037,.036,0xe5ac40);
blob(0,0,.033,.091,.081,.033,0x202429,20);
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
// Centre stack with two flush vents.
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
  if(!cabin.visible)return;
  cabinMap.needsUpdate=true;
  const gear=km?speed<0?'R':'D':'N';
  const key=km+' '+gear+' '+percent+' '+Math.round(elevation(x,z));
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
  if(km>0)arc(.84*PI,(.84+1.32*km/140)*PI,132,9,'#53e4c4');
  for(let j=0;j<=32;j++)arc((.84+j*.041)*PI,(.845+j*.041)*PI,148,j%4?5:12,j>28?'#f75c37':'#81979f');
  label(km,352,174,113);
  label('km/h',351,216,25,'#b4d7db');
  label(gear,108,148,65,'#82e8ce');
  label('PENDIENTE',584,109,16,'#a8b5bd');
  label((percent>0?'+':'')+percent+'%',581,154,38);
  label(Math.round(elevation(x,z))+' m',581,197,23,'#b1cecc');
  instrumentMap.needsUpdate=true
}
function driverCamera() {
  const firstPerson=view===2;
  cabin.visible=firstPerson;
  mirrorBack.visible=firstPerson && !low;
  greenhouse.visible=view<2;
  bonnet.visible=view>=2;
  exterior.visible=view<2;
  details.visible=view<2;
  steeringRing.rotation.z=-steer*1.21;
  if(view<2)return false;
  const eye=firstPerson?[driverX,1.272,.235]:[0,1.126,-.839];
  camera.position.set(...eye).applyQuaternion(car.quaternion).add(car.position);
  camera.quaternion.copy(car.quaternion);
  const swing=atan2(sin(camAngle-angle),cos(camAngle-angle));
  camera.rotateY(-max(-1.39,min(1.39,swing)));
  camera.rotateX(firstPerson?-.057:-.081);
  return true
}
