'use strict';
// El Rinconcillo, from the mouth of the Palmones to the north port access.
// Positions in the city grid, metres east and south. No runtime map requests.
const rinconcillo = (() => {
  const white = 0xfffcf0, iron = 0x343a3b, blue = 0x204370, clay = 0xb96945;
  const individual = new Set();
  const relocated = new Map();
  const at = (x,z,a,u,v) => [x + u*cos(a) - v*sin(a), z + u*sin(a) + v*cos(a)];
  function model(x,z,a,fn) {
    add(x,z,detail => localFrame(x,z,a,() => fn(detail)));
  }
  function groundPass(x,z,r,draw,over = false) {
    for(let i=floor((x-r)/120);i<=floor((x+r)/120);i++)
      for(let j=floor((z-r)/120);j<=floor((z+r)/120);j++) {
        const k=i*10000+j;
        if(!relocated.has(k)) relocated.set(k,[[],[]]);
        relocated.get(k)[+over].push(draw);
      }
  }
  function drawPass(c,x,z,detail,layer) {
    const tile=relocated.get(key(x,z));
    if (!tile) return;
    for(const paint of tile[layer]) {
      c.save();
      paint(c,detail);
      c.restore();
    }
  }
  function wash(points,colour) {
    const path=new Path2D();
    let x=Infinity,z=Infinity,X=-Infinity,Z=-Infinity;
    for(const [u,v] of points) {
      path.lineTo(u,v);
      x=min(x,u); z=min(z,v); X=max(X,u); Z=max(Z,v);
    }
    path.closePath();
    groundPass((x+X)/2,(z+Z)/2,max(X-x,Z-z)/2+4,c=>{
      c.fillStyle=colour; c.fill(path);
    });
  }
  function path(points,w,ink,edge) {
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[X,Z]=points[i];
      groundPass((x+X)/2,(z+Z)/2,hypot(X-x,Z-z)/2+w+3,c=>{
        c.lineCap='round'; c.beginPath(); c.moveTo(x,z); c.lineTo(X,Z);
        if(edge){c.lineWidth=w+.38;c.strokeStyle=edge;c.stroke()}
        c.lineWidth=w;c.strokeStyle=ink;c.stroke();
      });
    }
  }

  // Profiles sampled from PNOA. Each row gives south, inland limit of
  // sand and the waterline. The city polygon is a much coarser low tide.
  const transects = [
    [-4740,748,752],[-4700,722,770],[-4660,692,802],[-4610,579,741],
    [-4560,529,666],[-4500,452,602],[-4450,370,558],[-4390,309,509],
    [-4310,251,444],[-4230,219,377],[-4150,181,316],[-4080,175,264],
    [-4040,188,237],[-4010,176,214],[-3970,151,186],[-3932,137,161],
    [-3892,109,136],[-3856,92,114],[-3810,65,87],[-3770,37,61],
    [-3720,7,30],[-3681,-26,5],[-3620,-54,-34],[-3580,-91,-58],
    [-3540,-112,-79],[-3500,-132,-100],[-3470,-142,-115],[-3440,-164,-133],
    [-3380,-196,-164],[-3348,-213,-180],[-3319,-227,-194],[-3289,-251,-207],
    [-3255,-268,-225],[-3223,-286,-242],[-3176,-308,-266],[-3132,-328,-285],
    [-3080,-353,-306],[-3040,-375,-321],[-3000,-402,-336],[-2970,-414,-346],
    [-2934,-436,-360],[-2887,-452,-373],[-2840,-475,-385],[-2790,-483,-395],
    [-2760,-491,-401],[-2716,-493,-407],[-2655,-488,-415],[-2600,-485,-424],
    [-2550,-496,-437],[-2510,-528,-445],[-2480,-509,-449],[-2440,-488,-453],
    [-2400,-489,-458],[-2345,-504,-463],[-2300,-529,-466],[-2230,-537,-470],
    [-2190,-518,-470],[-2175,-499,-457],[-2158,-471,-412],[-2147,-413,-404]
  ];
  const bank=[], tide=[];
  for(let i=1;i<transects.length;i++){
    const [z0,b0,t0]=transects[i-1], [z1,b1,t1]=transects[i];
    for(let z=z0;z<z1;z+=3) {
      const q=(z-z0)/(z1-z0);
      const edge=b0+(b1-b0)*q, line=t0+(t1-t0)*q+.65*sin(z*.134)+.29*sin(z*.37);
      bank.push([edge,z]);
      tide.push([line,z]);
    }
    // Keep the drivable mesh, water and contact line in sync. Taper only
    // seaward nodes, preserving the surveyed heights of streets and quays.
    for(let z=Math.ceil(z0/6)*6;z<z1;z+=6){
      if(z < -4580 || z > -2178)continue;
      const q=(z-z0)/(z1-z0), line=t0+(t1-t0)*q+.65*sin(z*.134)+.29*sin(z*.37);
      const edge=b0+(b1-b0)*q;
      for(let x=Math.ceil(max(edge+4,line-21)/6)*6;x<line+125;x+=6){
        const k=(z+5640)/6*gridWidth+(x+10560)/6;
        const d=line-x;
        let beach=d>0 ? d*.081 : max(-1,d*.22);
        const weight=min(1,(x-edge-4)/8,(21-d)/7,(-z-2178)/34);
        const level=elevations[k];
        if(level>61 && d>0)continue;
        elevations[k]=Math.round(level+(min(level,beach*20)-level)*weight);
      }
    }
  }
  wash([...bank,...tide.slice().reverse().map(([x,z])=>[x+14,z])],'#edd7b2');
  // Render swash, wind lines and damp bands in world units on the ground
  // atlas. The same paths continue through texture and detail boundaries.
  for(let i=0;i<tide.length-1;i+=30){
    const run=tide.slice(i,i+31);
    const [X,Z]=run[floor(run.length/2)];
    groundPass(X,Z,136,(c,detail)=>{
      c.lineJoin='round';
      for(const [inset,width,colour] of [
        [7,15,'#997f5f22'],[4,10,'#c0986650'],[1,8,'#a7907040'],
        [-2,6,'#948d78aa'],[.76,.49,'#fff6dba8'],[1.6,.15,'#d7c49f'],
        [10.3,.42,'#e1c2989c'],[15.5,2.4,'#e3bf8e3f'],[23,.97,'#fce8bc7d']
      ]){
        if(!detail && width<1)continue;
        c.strokeStyle=colour;c.lineWidth=width;c.beginPath();
        for(const [x,z] of run) c.lineTo(x-inset*(1+.092*sin(z*.156)),z);
        c.stroke();
      }
      if(!detail)return;
      for(let n=0;n<run.length-1;n++){
        const [x,z]=run[n];
        for(let j=0;j<12;j++){
          const d=2+abs(sin(z*42.31+j*4.74))*18;
          c.fillStyle=j%3?'#75533027':'#fff5ce6c';
          c.fillRect(x-d,z+1.5+sin(z*3+j),.18+.1*sin(j+z),.15+.09*sin(z-j));
        }
      }
    });
  }

  return {drawPass,individual};
})();
function paintRinconcillo(c,x,z,detail) {rinconcillo.drawPass(c,x,z,detail,0)}
function finishRinconcillo(c,x,z,detail) {rinconcillo.drawPass(c,x,z,detail,1)}
function rinconcilloBuilding(p) {return rinconcillo.individual.has(p)}
