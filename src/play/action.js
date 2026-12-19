import { hub } from '../core/hub.js';
import { nearest, junctions } from '../core/network.js';
import { elevation } from '../core/terrain.js';
import { T, scene } from '../scene/world.js';
import { streetKinds, makeSkin } from '../scene/streetcars.js';
import { home, shops } from '../districts/nucleo.js';
import { interior } from '../districts/interior.js';

const prompt=document.createElement('button'), status=document.createElement('div');
for(const el of [prompt,status]) {
  el.style.cssText='position:fixed;left:50%;transform:translateX(-50%);z-index:5;background:#0b2433ed;color:white;border:1px solid #ffffff44;padding:9px 16px;border-radius:12px;font:700 15px Barlow,sans-serif;text-align:center;max-width:70vw';
  el.hidden=true;
  document.body.append(el);
}
prompt.style.bottom='17%';
prompt.style.width='max-content';
prompt.style.height='auto';
status.style.top='12%';
status.style.pointerEvents='none';
let till=null, elapsed=0, cash=0, loot=0, escape=0, arrest=0, clock=0;
const patrols=[];
const player=()=>hub.walker||hub;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const text=(el,value)=>{
  el.hidden=!value;
  if(el.textContent!==value) el.textContent=value;
};

function patrolModel() {
  const group=new T.Group();
  function part(x,y,z,w,h,d,color) {
    const mat=new T.MeshBasicMaterial({color});
    const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);
    m.position.set(x,y,z);
    group.add(m);
    return m;
  }
  if(streetKinds[7].skin) group.add(makeSkin(streetKinds[7]));
  else {
    part(0,.66,0,1.9,.78,4.4,0xf6f7fa);
    part(0,1.28,.16,1.73,.58,2.4,0x263e50);
    part(0,.65,0,1.94,.27,4.41,0x15438b);
    for(const a of [-.9,.9]) for(const b of [-1.4,1.4]) part(a,.34,b,.27,.68,.68,0x161b22);
  }
  const lamps=[-1,1].map(s=>part(.32*s,1.8,0,.57,.17,.28,s<0?0x1166ff:0xff2542));
  scene.add(group);
  return {group,lamps};
}

// Start on the road and follow the player's trail through turns instead
// of steering across buildings. Each pursuing unit owns its own queue.
function dispatch(p,dir) {
  const road=nearest(p.x,p.z,true);
  let s=road.s, from={x:road.x,z:road.z}, left=78;
  const path=[from];
  for(let i=0;i<24 && left>0;i++) {
    const end=dir>0?{x:s.X,z:s.Z}:{x:s.x,z:s.z};
    const d=distance(from,end);
    if(d>=left) {
      path.unshift({x:from.x+(end.x-from.x)*left/d,z:from.z+(end.z-from.z)*left/d});
      break;
    }
    left-=d;
    path.unshift(end);
    const next=junctions.get(end.x+','+end.z)?.links.find(l=>l!==s && !l.route.structure);
    if(!next) break;
    dir=next.x===end.x && next.z===end.z?1:-1;
    s=next; from=end;
  }
  // A model no pursuing unit is using (one may have been blown up).
  let model=pool.find(m=>!patrols.some(c=>c.group===m.group));
  if(!model) pool.push(model=patrolModel());
  model.group.visible=true;
  patrols.push({...model,...path.shift(),path,kind:7,a:0,hp:undefined,fuse:undefined,matrix:model.group.matrixWorld});
}
// A patrol car destroyed by the player (scene/wrecks.js): it leaves the
// chase and another unit is sent a few seconds later.
let backup=0;
function removePatrol(c) {
  const i=patrols.indexOf(c);
  if(i<0) return;
  c.group.visible=false;
  patrols.splice(i,1);
  backup=6;
}
const pool=[];
function pursue(dt,p) {
  let nearestCar=Infinity;
  for(const [i,c] of patrols.entries()) {
    if(distance(c.path.at(-1)??c,p)>1.4) c.path.push({x:p.x,z:p.z});
    let budget=dt*(hub.walker?8.6:19+3*i);
    // Stop 2.9 m short of the player. The gap left shrinks towards zero
    // without reaching it, so a step under a millimetre ends the move;
    // otherwise the loop spins forever on ever smaller steps.
    for(let steps=0; budget>1e-3 && c.path.length && steps<200; steps++) {
      const next=c.path[0], d=distance(c,next);
      if(d<.05) { c.path.shift(); continue }
      const move=Math.min(budget,d,Math.max(0,distance(c,p)-2.9));
      if(move<1e-3) break;
      c.group.rotation.y=-Math.atan2(next.x-c.x,c.z-next.z);
      c.x+=(next.x-c.x)*move/d;
      c.z+=(next.z-c.z)*move/d;
      budget-=move;
    }
    c.group.position.set(c.x,elevation(c.x,c.z)+.05,c.z);
    c.a=-c.group.rotation.y;
    c.lamps.forEach((lamp,j)=>lamp.visible=(Math.floor(clock*7)+j)%2===0);
    nearestCar=Math.min(nearestCar,distance(c,p));
  }
  arrest=nearestCar<5 && (hub.walker || Math.abs(hub.speed)<3) ? arrest+dt : 0;
  escape=nearestCar>90 ? escape+dt : 0;
  if(arrest>=3 || escape>=7) {
    if(escape>=7) cash+=loot;
    hub.teleportNotice(arrest>=3?'Detenido · Botín confiscado':'Has escapado · +'+loot+' €');
    for(const c of patrols) c.group.visible=false;
    patrols.length=0;
    loot=arrest=escape=backup=0;
    return '';
  }
  const message=arrest?'Detención en '+Math.ceil(3-arrest)+' s':escape?'Escapa en '+Math.ceil(7-escape)+' s':'Policía a '+Math.round(nearestCar)+' m';
  return '★'.repeat(patrols.length)+' · '+message+' · Botín '+loot+' €';
}

function shopNear(p) {
  return shops.find(s=>p.x>s.x+1 && distance(p,s)<4.4);
}
function choice() {
  if(interior.position) return interior.exit?['K · Salir de casa',interior.leave]:[];
  const p=player(),[a,b]=home.local(p);
  if(hub.walker && Math.abs(a)<2.6 && b>0 && b<2.8)
    return patrols.length?['Pierde a la policía para entrar']:['K · Entrar en casa',interior.enter];
  if(Math.abs(a)<5 && b>0 && b<13)
    return home.busy?['Verja en movimiento…']:['K · '+(home.open?'Cerrar':'Abrir')+' verja',home.toggle];
  const s=shopNear(p);
  if(till) return ['K · Cancelar atraco',()=>{till=null}];
  if(s && hub.walker) {
    if(s.cooldown>0) return [s.name+' · Cerrado '+Math.ceil(s.cooldown)+' s'];
    return ['K · Atracar '+s.name,()=>{ till=s; elapsed=0 }];
  }
  const nearby=shops.find(s=>distance(p,s)<13);
  return nearby?[nearby.name+(hub.walker?' · Acércate al mostrador':' · F para bajar')]:[];
}
function interact() {
  if(hub.mode || hub.flat || hub.wheel) return;
  choice()[1]?.();
  hub.invalidate();
}
prompt.onclick=interact;
function tick(dt) {
  if(hub.flat) { prompt.hidden=status.hidden=true; return false }
  clock+=dt;
  home.update(dt);
  for(const s of shops) s.cooldown=Math.max(0,s.cooldown-dt);
  const p=player();
  if(till) {
    if(!hub.walker || shopNear(p)!==till) {
      till=null;
      hub.teleportNotice('Atraco cancelado');
    } else if((elapsed+=dt)>=3) {
      loot+=till.reward;
      till.cooldown=90;
      if(patrols.length<2) dispatch(p,patrols.length?-1:1);
      escape=0;
      hub.teleportNotice(till.name+' · +'+till.reward+' € · ¡Huye!');
      till=null;
    }
  }
  // Backup after a patrol car was destroyed, while the chase is still on.
  if(backup>0 && (backup-=dt)<=0 && patrols.length<2 && !interior.position) dispatch(p,1);
  const wanted=patrols.length?pursue(dt,p):'';
  const floor=interior.position;
  text(status,till?'Atraco · '+Math.floor(elapsed/3*100)+' % · Quédate junto al mostrador':
    wanted || (floor?(floor.y>1.6?'Planta alta · Escalera al fondo':'Planta baja · Escalera a la derecha'):cash?'Saldo '+cash+' €':''));
  text(prompt,choice()[0]||'');
  return !!(till || patrols.length || home.busy);
}
hub.action={interact,tick,interior,home,shops,patrols,removePatrol,get cash(){return cash},
  reportShot(){
    if(!patrols.length && !interior.position) dispatch(player(),1);
    escape=0;
  },
  get locked(){return !!(till || patrols.length || interior.position)}};
