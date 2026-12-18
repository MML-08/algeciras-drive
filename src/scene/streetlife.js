import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, atan2, cos, hypot, max, min, nearest, routes, sin } from '../core/network.js';
import { add, box, cover, cylinder, quad, tri } from './world.js';
import { grove, palm, shrub } from './vegetation.js';
import { arcFace, localFrame } from './landmarks.js';
import { crossingNear, zebra } from './streets.js';
import { seat } from './waterfront.js';
import { urbanData } from '../data/urban.js';
import { placeMarkings, roadEnd, roadWidth } from './markings.js';
import { streetPoint } from '../districts/paseo.js';
import { cristina } from '../districts/cristina.js';
register({ get cityPoints() { return cityPoints }, set cityPoints(v) { cityPoints = v }, get paintPaths() { return paintPaths }, set paintPaths(v) { paintPaths = v }, get giveWaySign() { return giveWaySign }, set giveWaySign(v) { giveWaySign = v }, get roundaboutSign() { return roundaboutSign }, set roundaboutSign(v) { roundaboutSign = v }, get placeYield() { return placeYield }, set placeYield(v) { placeYield = v }, get paintYield() { return paintYield }, set paintYield(v) { paintYield = v }, get trafficSignal() { return trafficSignal }, set trafficSignal(v) { trafficSignal = v }, get markedCrossing() { return markedCrossing }, set markedCrossing(v) { markedCrossing = v }, get busPole() { return busPole }, set busPole(v) { busPole = v }, get mappedTree() { return mappedTree }, set mappedTree(v) { mappedTree = v } });

// Extra features use the same metre grid as the roads. Keep paths walkable
// and separate from the street index so R still returns to a full road.
function cityPoints(type, fn) {
  const values = urbanData.points[type] || [];
  for (let i=0; i<values.length; i+=2) fn(values[i],values[i+1],i/2)
}

for (const [kind,points] of urbanData.paths) {
  const path = new Path2D();
  let x=Infinity,z=Infinity,X=-Infinity,Z=-Infinity;
  for (let i=0; i<points.length; i+=2) {
    const a=points[i], b=points[i+1];
    path.lineTo(a,b);
    x=min(x,a);
    z=min(z,b);
    X=max(X,a);
    Z=max(Z,b)
  }
  cover(x,z,X,Z,'walks',{path,kind})
}

function paintPaths(c,tile) {
  const surfaces = ['#b2aa94','#beb3a4','#b1a89b','#a76151','#707070','#baa683'];
  const widths = [1.73,5.25,2.4,2.72,4.52,1.58];
  c.save();
  c.lineCap=c.lineJoin='round';
  for (const {kind,path} of tile.walks) {
    const w=widths[kind];
    c.strokeStyle = kind===3 ? '#ddd4bd' : '#968a7773';
    c.lineWidth=w+.3;
    c.stroke(path);
    c.strokeStyle=surfaces[kind];
    c.lineWidth=w;
    c.stroke(path);
    if (kind===2 || kind===3) {
      c.lineCap='butt';
      c.setLineDash(kind===3 ? [1.3,1.7] : [.13,.38]);
      c.lineWidth=kind===3 ? .11 : 2.21;
      c.strokeStyle=kind===3 ? '#efefdc' : '#71675994';
      c.stroke(path);
      c.setLineDash([]);
      c.lineCap='round'
    }
  }
  c.restore()
}

function giveWaySign(x,z,a) {
  add(x,z,detail => localFrame(x,z,a,() => {
    cylinder(0,0,0,.048,2.99,0x8e918c,6);
    for (const [r,d,k] of [[.59,.01,0x757b7a],[.575,.062,0xebebe3],[.552,.067,0xac2b26],[.394,.074,0xf6f5eb]]) {
      tri([-r,2.79+.576*r,d],[r,2.79+.576*r,d],[0,2.79-r*1.14,d],k)
    }
    if (detail) box(0,.01,0,.14,.12,.14,0x636661)
  }))
}

function roundaboutSign(x,z,a) {
  add(x,z,detail => localFrame(x,z,a,() => {
    cylinder(0,0,.11,.041,1.98,0x777e81,6);
    arcFace(0,1.88,0,.49,0x777e81);
    arcFace(0,1.88,.047,.478,0xe9e9da);
    arcFace(0,1.88,.06,.443,0x165ca2);
    if (!detail) return;
    const point = (angle,r) => [r*cos(angle),1.88+r*sin(angle),.072];
    for (let i=0; i<3; i++) {
      const t=i*PI*2/3-.91;
      for (let k=0; k<6; k++) {
        const a=t+k*.201, b=a+.202;
        quad(point(a,.25),point(b,.25),point(b,.32),point(a,.32),0xf7f6ed)
      }
      tri(point(t+1.12,.166),point(t+1.12,.39),point(t+1.78,.273),0xf7f6ed)
    }
  }))
}

function placeYield(route) {
  if (route.ring || route.length<12) return;
  const last = route.parts.at(-1);
  if (!last || !roadEnd(last,true).links.some(s=>s.route.ring)) return;
  const w = roadWidth(last), divided = !route.oneWay && w>5;
  const end = streetPoint(route,route.length-7.5,divided ? w*.25 : 0);
  const mark = {...end, width:divided ? w*.5 : w, count:divided ? 1 : min(3,route.lanes)};
  const {x,z,a,u,v} = mark;
  cover(x-3,z-3,x+3,z+3,'yields',mark);
  // An oblique approach may already overlap the circulating lane on one
  // side. Walk that pole back to a real verge instead of planting it in asphalt.
  for (const side of !divided && w>=8 ? [1,-1] : [1]) {
    for (let d=7.5; d<min(18,route.length); d+=.9) {
      const p=streetPoint(route,route.length-d,side*(w*.5+.57));
      const h=nearest(p.x,p.z);
      if (h && h.dist < roadWidth(h.s)*.5+.24) continue;
      giveWaySign(p.x,p.z,p.a);
      break
    }
  }
  if (x > -750 && x < -460 && z > -940 && z < -442) {
    const [X,Z,r] = z < -666 ? [-683.1,-861.8,18.3] : [-506.4,-476.45,6.43];
    const d = hypot(x-X,z-Z);
    roundaboutSign(X+(x-X)*r/d,Z+(z-Z)*r/d,a)
  }
}

function paintYield(c,{x,z,a,width,count}) {
  c.save();
  c.translate(x,z);
  c.rotate(a);
  c.strokeStyle='#e7e4dc';
  c.lineJoin='miter';
  c.lineWidth=.165;
  const lane=width/count;
  for (let i=0; i<count; i++) {
    const center = lane*(i+.5)-width*.5;
    c.beginPath();
    c.moveTo(center-.75,.97);
    c.lineTo(center+.75,.97);
    c.lineTo(center,3.98);
    c.closePath();
    c.stroke()
  }
  c.lineWidth=.4;
  c.setLineDash([.89,.58]);
  c.beginPath();
  c.moveTo(-width*.5+.15,0);
  c.lineTo(width*.5-.15,0);
  c.stroke();
  c.restore()
}

function trafficSignal(x,z,a) {
  add(x,z,detail => localFrame(x,z,a,() => {
    cylinder(0,0,0,.076,3.58,0x415246,7);
    box(0,2.19,0,.4,1.17,.29,0x1d2723);
    if (!detail) return;
    for (let i=0; i<3; i++) {
      arcFace(0,2.42+i*.36,.16,.134,[0x21d579,0x5d4527,0x5b2725][i]);
      box(0,2.56+i*.36,.21,.33,.041,.15,0x242826)
    }
  }))
}

function markedCrossing(x,z,signal) {
  const h=nearest(x,z);
  if (!h || h.dist > 2.15 || h.s.route.ring || crossingNear(x,z,6)) return;
  const {s}=h;
  const a = atan2(s.dx,-s.dz), w=roadWidth(s);
  zebra(h.x,h.z,a,w-.26,signal && s.route.oneWay ? 1 : 0);
  if (signal) {
    const r=w*.5+.51;
    trafficSignal(h.x-s.dz*r-s.dx*2.7,h.z+s.dx*r-s.dz*2.7,a);
    if (!s.route.oneWay) trafficSignal(h.x+s.dz*r+s.dx*2.7,h.z-s.dx*r+s.dz*2.7,a+PI)
  }
}
cityPoints('light',(x,z)=>markedCrossing(x,z,true));
cityPoints('crossing',(x,z)=>markedCrossing(x,z,false));
for (const route of routes) placeYield(route);
placeMarkings();

function busPole(x,z,a) {
  add(x,z,detail => localFrame(x,z,a,() => {
    cylinder(0,0,0,.059,3.16,0x545e5d,7);
    box(0,2.42,0,.63,.74,.082,0x245580);
    box(0,1.04,0,.42,.99,.1,0x959a98);
    if (!detail) return;
    box(0,1.1,.06,.369,.84,.025,0xe1dfd0);
    for (let k=0; k<10; k++) box(0,1.17+.067*k,.08,.28,.014,.013,0x536273);
    box(0,2.61,.046,.47,.42,.02,0xf0f0eb);
    box(0,2.73,.062,.395,.215,.012,0x233d51);
    for (const d of [-1,1]) {
      box(d*.153,2.55,.055,.086,.093,.02,0xf5f2e8);
      box(d*.155,2.49,.072,.054,.047,.017,0x275674)
    }
  }))
}
cityPoints('bus',(x,z) => {
  const h=nearest(x,z);
  if (!h || h.dist>16) return;
  const s=h.s;
  const side=(x-h.x)*(-s.dz)+(z-h.z)*s.dx > 0 ? 1 : -1;
  const w=roadWidth(s)*.5+.91;
  const a=atan2(s.dx,-s.dz)+(side>0?0:PI);
  busPole(h.x-side*s.dz*w,h.z+side*s.dx*w,a)
});
cityPoints('bench',(x,z)=>add(x,z,detail=>{if(detail)seat(x,z,x*.14)}));
cityPoints('waste_basket',(x,z)=>add(x,z,detail=>{
  if (!detail) return;
  cylinder(x,z,0,.27,.87,0x62685f,9);
  cylinder(x,z,.87,.29,.085,0x3e4543,10)
}));

function mappedTree(x,z,kind) {
  if ((nearest(x,z)?.dist??30)<5.52 || elevation(x,z)<.2) return;
  if (x<-625 && x>-704 && z<-905 && z>-1405) return;
  if (hypot(x+683,z+862)<22 || hypot(x+506,z+476)<9) return;
  if (cristina.planted(x,z)) return;
  // principe.js: the Millennium lawn, the bullring and its stairway.
  if (hypot(x+1459,z+1218.75)<19 || hypot(x+1749,z+1019.8)<52 || x>-1689 && x<-1649 && z>-1050 && z<-1019) return;
  if (x>-522 && x<-330 && z>-828 && z<-417) return;
  add(x,z,detail=>{
    if (kind==='palm') palm(x,z,7.36);
    else grove(x,z,kind==='row' || sin(x*1.32+z*.87)>.46,0,detail)
  })
}
for (const kind of ['tree','palm']) cityPoints(kind,(x,z)=>mappedTree(x,z,kind));
for (const [hedge,p] of urbanData.rows) {
  const spacing=hedge?1.52:7.7;
  for(let i=2;i<p.length;i+=2) {
    const x=p[i-2], z=p[i-1], dx=p[i]-x, dz=p[i+1]-z;
    const d=hypot(dx,dz);
    for (let t=.3; t<d; t+=spacing) {
      const X=x+dx*t/d, Z=z+dz*t/d;
      if (hedge) add(X,Z,detail=>shrub(X,.04,Z,.96,1.17,detail));
      else mappedTree(X,Z,'row')
    }
  }
}

export { cityPoints, paintPaths, giveWaySign, roundaboutSign, placeYield, paintYield, trafficSignal, markedCrossing, busPole, mappedTree };
