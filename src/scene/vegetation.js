import { hub, register } from '../core/hub.js';
import { elevation } from '../core/terrain.js';
import { PI, abs, atan2, cos, floor, hypot, max, sin } from '../core/network.js';
import { low } from '../core/graphics.js';
import { surfaces } from './photography.js';
import { T, rand } from './world.js';
register({ get scannedLeaves() { return scannedLeaves }, set scannedLeaves(v) { scannedLeaves = v }, get branchTile() { return branchTile }, set branchTile(v) { branchTile = v }, get fanLeaf() { return fanLeaf }, set fanLeaf(v) { fanLeaf = v }, get plantAtlas() { return plantAtlas }, set plantAtlas(v) { plantAtlas = v }, get plantFaces() { return plantFaces }, get foliage() { return foliage }, get leafQuad() { return leafQuad }, set leafQuad(v) { leafQuad = v }, get freshTrees() { return freshTrees }, get paintTreeWells() { return paintTreeWells }, set paintTreeWells(v) { paintTreeWells = v }, get stem() { return stem }, set stem(v) { stem = v }, get spray() { return spray }, set spray(v) { spray = v }, get tuft() { return tuft }, set tuft(v) { tuft = v }, get shrub() { return shrub }, set shrub(v) { shrub = v }, get grove() { return grove }, set grove(v) { grove = v }, get fanPalm() { return fanPalm }, set fanPalm(v) { fanPalm = v }, get palm() { return palm }, set palm(v) { palm = v } });

// Derive small branch clusters from CC0 leaf colour and opacity sheets.
// Keeping the cutouts in the common atlas avoids separate meshes per leaf.
function scannedLeaves() {
  const sources=[];
  for(let i=0;i<4;i+=2) {
    const sheet=document.createElement('canvas');
    sheet.width=sheet.height=1024;
    const c=sheet.getContext('2d',{willReadFrequently:true});
    c.drawImage(surfaces.leaves[i],0,0,1024,1024);
    const photo=c.getImageData(0,0,1024,1024);
    c.drawImage(surfaces.leaves[i+1],0,0,1024,1024);
    const mask=c.getImageData(0,0,1024,1024).data;
    const p=photo.data;
    for(let k=0;k<p.length;k+=4){
      const alpha=mask[k];
      p[k+3]=alpha<35?0:alpha;
      if(alpha<35)continue;
      p[k]=p[k]*(i?1.13:.94)+4;
      p[k+1]=p[k+1]*(i?1.26:1.24)+10;
      p[k+2]=p[k+2]*(i?1.23:1.34)+11
    }
    c.putImageData(photo,0,0);
    sources.push(sheet)
  }
  surfaces.leaves.length=0;
  return sources
}

function branchTile(c,random,id,leaves) {
  const feathery=id===9, silver=id===1, narrow=id===2, citrus=id===7;
  const leafRects=[[7,12,143,401],[146,16,198,397],[358,25,129,395],
    [525,26,145,386],[694,29,157,389],[16,622,166,400],[216,603,150,416]];
  const length=feathery?39:narrow?51:citrus?64:57;
  // Irregular spaces between groups allow sky to show through the crown.
  const groups=[];
  for(let i=0;i<10;i++){
    const a=2*PI*i/10, r=76+random()*76;
    groups.push([258+cos(a)*r,227+sin(a)*r*(narrow?1.03:.78)])
  }
  for(let i=0;i<length;i++){
    const [X,Y]=groups[i%groups.length];
    const x=X+random()*94-47,y=Y+random()*105-53;
    const bx=262+random()*48-24, by=397+random()*59;
    const bend=(x-256)*.32+(random()-.5)*68;
    const point=t=>[bx+(x-bx)*t-4*t*(1-t)*bend,by+(y-by)*t];
    const [m,n]=point(.5);
    c.strokeStyle=i%2?'#5c4c35':'#43392b';
    c.lineWidth=.85+random()*1.8;
    c.beginPath();
    c.moveTo(bx,by);
    c.quadraticCurveTo(2*m-.5*(x+bx),2*n-.5*(y+by),x,y);
    c.stroke();
    if(feathery){
      for(let j=0;j<6;j++){
        const [u,v]=point(.53+j*.087);
        const dir=atan2(y-by,x-bx)+(j%2?1:-1)*(.46+random()*.83);
        c.save();
        c.translate(u,v);
        c.rotate(dir);
        const size=69+83*random();
        c.drawImage(leaves[1],159,12,859,456,0,-.254*size,size,.51*size);
        c.restore()
      }
    }else{
      for(let j=0;j<11;j++) {
        const [u,v]=point(.39+j*.062);
        for(let side of [-1,1]){
          c.save();
          const rect=leafRects[floor(random()*leafRects.length)];
          const a=atan2(y-by,x-bx)+side*(.35+random()*1.24);
          const h=(citrus?32:25)+random()*28;
          const w=h*(narrow?.24:.41)*(.55+.84*random());
          c.translate(u+random()*18-9,v+random()*19-9);
          c.rotate(a+PI/2);
          c.drawImage(leaves[0],...rect,-w*.5,-h,w,h);
          c.restore()
        }
      }
      if(citrus && i%5===1) {
        const orange=c.createRadialGradient(x-2,y-2,1,x,y,8);
        orange.addColorStop(0,'#fec64f');
        orange.addColorStop(1,'#a13e11');
        c.fillStyle=orange;
        c.beginPath();
        c.arc(x,y,7,0,PI*2);
        c.fill()
      }
    }
  }
  c.save();
  c.globalCompositeOperation='source-atop';
  const shadow=c.createLinearGradient(0,36,0,487);
  shadow.addColorStop(0,silver?'#eedba25c':'#d0be602b');
  shadow.addColorStop(.4,silver?'#b8c2b21b':'#3642220b');
  shadow.addColorStop(.82,'#11211640');
  shadow.addColorStop(1,'#162220b4');
  c.fillStyle=shadow;
  c.fillRect(0,0,512,512);
  c.restore()
}

function fanLeaf(c,random,dry) {
  c.beginPath();
  c.moveTo(251,512);
  c.lineTo(247,237);
  c.lineTo(267,235);
  c.lineTo(261,512);
  c.fillStyle=dry?'#7d613d':'#ac963d';
  c.fill();
  for(let j=0;j<=75;j++){
    const angle=(j/75-.5)*3.49;
    const dist=(208+random()*33)*(.89+.11*cos(angle));
    const u=sin(angle),v=-cos(angle), t=sin(angle+.044),s=-cos(angle+.044);
    const x=256+u*dist, y=250+v*dist;
    const light=33+cos(angle)*5+random()*10+(j%2===0?-10:6);
    c.fillStyle='hsl('+(dry?32+random()*7:78+random()*28)+', '+(dry?31:35)+'%, '+light+'%)';
    c.beginPath();
    c.moveTo(256,268);
    c.lineTo(x,y);
    c.lineTo(256+(u+t)*.5*dist*.82,250+(v+s)*.5*dist*.82);
    c.lineTo(256+t*dist,250+s*dist);
    c.lineTo(256+t*dist*.54,250+s*dist*.54);
    c.lineTo(256,268);
    c.fill()
  }
}

function plantAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1536;
  const leaves = scannedLeaves();
  const c = canvas.getContext('2d');
  let state = 89213;
  const random = () => ((state = Math.imul(state, 1664525) + 1013904223 >>> 0) / 4294967296);

  function blade(x, y, X, Y, bend, w, color) {
    const dx = X - x,
      dy = Y - y,
      d = hypot(dx, dy) || 1;
    const nx = -dy / d,
      ny = dx / d;
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x, y);
    for (const s of [1, -1]) {
      const r = bend + s * w;
      c.quadraticCurveTo(x + dx * .53 + nx * r, y + dy * .53 + ny * r, s === 1 ? X : x, s === 1 ? Y : y)
    }
    c.fill()
  }
  for (let id = 0; id < 12; id++) {
    c.save();
    c.translate(id % 4 * 512, floor(id / 4) * 512);
    c.beginPath();
    c.rect(1, 1, 510, 510);
    c.clip();
    if (id === 4 || id === 5) {
      c.drawImage(surfaces.plants[id - 4], 0, 0, 512, 512);
      c.globalCompositeOperation = 'multiply';
      c.fillStyle = id === 4 ? '#d9b992' : '#f9e5cd';
      c.fillRect(0, 0, 512, 512)
    } else if (id === 6 || id === 10) {
      // A single pinnate frond, mapped along a bent spine in 3D.
      blade(256, 519, 256, 2, 0, 13, '#978241');
      for (let j = 0; j < 61; j++)
        for (const s of [-1, 1]) {
          const t = j / 61,
            y = 496 - t * 478;
          const length = (.18 + .79 * Math.pow(sin(PI * t), .68)) * (177 + random() * 71);
          blade(256, y, 256 + s * length, y - 24 - random() * 65, s * (10 + 27 * random()), 3 + random() * 5.4,
            'hsl(' + ((id === 10 ? 29 : 68) + random() * 24) + ',40%,' + (28 + random() * 22 + t * 7) + '%)')
        }
    } else if (id === 3) {
      for (let i = 0; i < 380; i++) {
        const x = 120 + random() * 272;
        blade(x, 520, x + random() * 250 - 125, 40 + random() * 378, random() * 100 - 50, 3 + random() * 10,
          'hsl(' + (43 + random() * 31) + ',40%,' + (29 + random() * 33) + '%)')
      }
    } else if (id === 8 || id === 11) fanLeaf(c,random,id===11);
    else branchTile(c,random,id,leaves);
    c.restore()
  }
  surfaces.plants.length = 0;
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.flipY = false;
  return tex
}

const plantFaces = [];
const foliage = new T.MeshBasicMaterial({
  map: plantAtlas(),
  side: T.DoubleSide,
  vertexColors: true,
  alphaTest: .34,
  alphaToCoverage: true
});
foliage.onBeforeCompile = shader => {
  shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>',
    '#include <uv_vertex>\n vMapUv.x=-vMapUv.x;')
};

// Negative U marks the alpha-tested geometry in the shared shadow pass.
function leafQuad(a, b, c, d, id, tint = 1, lo = 0, hi = 1, left = 0, right = 1) {
  const u = id % 4 + .007, v = floor(id / 4) + .007;
  hub.frontQuad(a,b,c,d,plantFaces,-(u+.986*left)/4,-(u+.986*right)/4,
    (v+.986*(1-lo))/3,(v+.986*(1-hi))/3,tint*.74,tint*1.04)
}

// Store trunk vertices until localFrame and add have placed them in the city.
// The mark then follows the actual foot of the tree, even on a sloping street.
const freshTrees=[];
function paintTreeWells(c,detail) {
  if(detail)for(const [start,n,r] of freshTrees){
    let x=0,z=0;
    for(let k=0;k<n;k++){
      x+=hub.fronts[start+k*12]/n;
      z+=hub.fronts[start+k*12+2]/n
    }
    if(abs(elevation(x,z)-hub.fronts[start+1])>1.08) continue;
    const soil=r*2.67;
    c.save();
    c.translate(x,z);
    c.rotate(.05+.22*sin(x*.28));
    const shade=c.createRadialGradient(0,0,r,0,0,soil*2.8);
    shade.addColorStop(0,'#1d211ba6');
    shade.addColorStop(.33,'#1f251f4b');
    shade.addColorStop(1,'#29271f00');
    c.fillStyle=shade;
    c.fillRect(-3*soil,-3*soil,6*soil,6*soil);
    c.fillStyle='#504638';
    c.fillRect(-soil,-soil,2*soil,2*soil);
    c.fillStyle='#6b6046';
    c.fillRect(-soil+.07,-soil+.07,2*soil-.14,2*soil-.14);
    c.fillStyle=shade;
    c.fillRect(-soil,-soil,2*soil,2*soil);
    c.restore()
  }
  freshTrees.length=0
}

function stem(x, y, z, X, Y, Z, r, R, id, n = 7) {
  if(y<.03 && Y>1.35 && r>.101)freshTrees.push([hub.fronts.length,n,r]);
  const count = id === 4 ? max(1, Math.round((Y - y) / 2.1)) : 1;

  function point(i, t) {
    const a = 2 * PI * i / n,
      w = r + (R - r) * t;
    return [x + (X - x) * t + w * cos(a), y + (Y - y) * t, z + (Z - z) * t + w * sin(a)]
  }
  for (let j = 0; j < count; j++)
    for (let i = 0; i < n; i++) {
      const t = j / count,
        T = (j + 1) / count;
      leafQuad(point(i, t), point(i + 1, t), point(i + 1, T), point(i, T), id, 1.15, 0, 1, i / n, (i + 1) /
        n)
    }
}

function spray(x, y, z, w, h, angle, id, tint, lean = 0) {
  const u = cos(angle) * w,
    v = sin(angle) * w;
  const dx = -sin(angle) * lean,
    dz = cos(angle) * lean;
  leafQuad([x - u, y, z - v], [x + u, y, z + v], [x + u + dx, y + h, z + v + dz], [x - u + dx, y + h, z -
    v + dz
  ], id, tint)
}

function tuft(x, y, z, h) {
  for (let j = 0; j < 2; j++) spray(x, y, z, h * .67, h, j * PI * .5 + x, 3, 1.03)
}

function shrub(x, y, z, r, h, detail = true) {
  const phase = x * 3 + z;
  for (let j = 0; j < (detail && !low ? 5 : 3); j++) {
    const a = j * 2.4 + phase;
    spray(x + r * .26 * cos(a), y - h * .12, z + r * .26 * sin(a), r, h * 1.28, a, j % 2, .83 + .17 * cos(
      a), h * .24)
  }
}

function grove(x, z, small = false, y = 0, detail = true) {
  const phase = rand() * 6.28,
    scale = small ? .705 + .096*sin(phase*4.31) : .859 + rand() * .41;
  const height = scale * (small ? 3.9 : 4.1 + rand() * .74);
  const dense = detail && !low;
  const selector = small ? 7 : floor(rand()*4);
  const type = selector === 3 ? 9 : selector;
  const airy = type === 9;
  const bx = x + .21 * cos(phase), bz = z + .21 * sin(phase);
  const hStem = y+height*(airy?.47:small?.54:.49);
  const base = (small?.174:.23)*scale;
  stem(x, y-.34, z, bx, hStem+.016, bz, base, base*.64, 5, dense?8:5);
  // A forked scaffold supports off-centre, overlapping sprays. Preserve its
  // silhouette at distance even when the small twigs are omitted.
  const count = dense ? 8 : 5;
  for (let i=0;i<count;i++){
    const a=phase+i*2.3999, ca=cos(a), sa=sin(a);
    const size = scale*(1+.19*sin(i*7.7+phase));
    const r = i===0 ? .27 : (airy?1.98:small?1.07:1.55)*size;
    const X = x+ca*r, Z=z+sa*r;
    const H = y+height+scale*(i===0?1.15:(airy?.31:0)+.46*sin(a*3.13));
    const midX=bx+(X-bx)*.41-.19*sa*scale,midZ=bz+(Z-bz)*.41+.19*ca*scale;
    const midY=hStem+(H-hStem)*.61;
    if (i<5) {
      if(dense){
        stem(bx,hStem-.14,bz,midX,midY,midZ,.089*scale,.064*scale,5,4);
        stem(midX,midY,midZ,X,H,Z,.065*scale,.022*scale,5,4);
        stem(midX,midY-.025,midZ,X-.73*sa*scale,H-.19*scale,Z+.73*ca*scale,.046*scale,.014*scale,5,3)
      }else stem(bx,hStem-.1,bz,X,H,Z,.089*scale,.019*scale,5,3)
    }
    const w = size*(airy?2.22:small?1.93:2.24);
    const h = size*(airy?2.69:small?3.07:3.32);
    const light=(i===0?1.25:.92+.23*cos(a-.57));
    spray(X,H-.51*h,Z,w,h,a+PI*.5,type,light,.57*size);
    spray(X,H-.52*h,Z,w*.9,h*.91,a+.21,type,light*.81,-.79*size);
    if (dense) {
      spray(X+ca*.72*size,H-.32*h,Z+sa*.72*size,w*.75,h*.8,a+.96,type,light*1.12,-.66*size);
      if (i%2===0) spray(X+.57*size*ca,H+.135*h,Z+.57*size*sa,w*.67,-h*.64,a-.68,type,light*.74,.72*size)
    }
  }
  if(detail) for(let k=0;k<3;k++){
    const a=k*2.09+phase;
    tuft(x+cos(a)*.23,y-.04,z+sin(a)*.23,.161+.052*sin(a))
  }
}

function fanPalm(x,z,h,phase,q) {
  const X=x+.24*cos(phase),Z=z+.24*sin(phase);
  stem(x,-.2,z,X,h,Z,.238*q,.126*q,4,low?6:8);
  stem(X,h-.83*q,Z,X,h+.193*q,Z,.141*q,.376*q,4,8);
  const n=low?20:34;
  for(let i=0;i<n;i++) {
    const t=i/n, a=phase+i*2.39996,u=cos(a),v=sin(a);
    const pitch=(t-.45)*2.87;
    const r=q*(1.85+.22*cos(a*7));
    const p=(s,w)=>[X+s*u*r*cos(pitch)-v*w*q*.79,
      h+r*(s*sin(pitch)+.55*s*(1-s))-.18*abs(w)*q,
      Z+s*v*r*cos(pitch)+u*w*q*.79];
    for(let k=0;k<2;k++){
      const l=k*.5,r=l+.5;
      leafQuad(p(l,-1),p(l,1),p(r,1),p(r,-1),i<n*.13?11:8,.76+t*.62,l,r)
    }
  }
}

function palm(x, z, h = 8) {
  const a = rand() * 6.28,
    q = Math.sqrt(h / 8);
  if (h>7.23 && sin(x*1.3+z*.698)>.17) {
    fanPalm(x,z,h,a,q);
    return
  }
  const X = x + .33 * cos(a),
    Z = z + .33 * sin(a);
  stem(x, -.3, z, X, h, Z, .238 * q, .172 * q, 4, low ? 7 : 10);
  stem(X, h - .79, Z, X, h + .11, Z, .2 * q, .39 * q, 4, 8);
  const count = low ? 19 : 32,
    steps = low ? 4 : 6;
  for (let i = 0; i < count; i++) {
    const angle = i * 2.39996 + a,
      tier = i / count,
      u = cos(angle),
      v = sin(angle);
    const r = (1.51 + 2.24 * sin(tier * PI) + .46 * cos(i * 13.4)) * q;
    const rise = (tier * 5.45 - 2.65 + .37 * sin(angle * 8.)) * q;
    const point = (t, s) => {
      const w = s * (.496 + .25 * sin(t * PI)) * q;
      const d = r * t * (1 + .38 * (1 - t));
      const twist = .39 * sin(i * 3.73 + 2 * t);
      return [X + d * u - w * v, h + rise * t + 5.36 * q * t * (1 - t) + w * twist, Z + d * v + w * u]
    };
    for (let j = 0; j < steps; j++) {
      const t = j / steps,
        T = (j + 1) / steps;
      leafQuad(point(t, -1), point(t, 1), point(T, 1), point(T, -1), i < 2 ? 10 : 6, .62 + tier * .73, t, T)
    }
  }
}

export { scannedLeaves, branchTile, fanLeaf, plantAtlas, plantFaces, foliage, leafQuad, freshTrees, paintTreeWells, stem, spray, tuft, shrub, grove, fanPalm, palm };
