import { hub } from '../core/hub.js';
import { police } from './police.js';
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
const wallet={cash:0,motor:0,brakes:0};
const storageKey='algeciras.wallet.v1';
try {
  const saved=JSON.parse(localStorage.getItem(storageKey));
  for(const key of Object.keys(wallet)) {
    const value=saved?.[key];
    if(Number.isSafeInteger(value) && value>=0 && (key==='cash' || value<=3)) wallet[key]=value;
  }
} catch {}
function save() {
  try {localStorage.setItem(storageKey,JSON.stringify(wallet))} catch {}
}
let till=null,elapsed=0,loot=0;
const {patrols}=police;
const player=()=>hub.walker||hub;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const text=(el,value)=>{
  el.hidden=!value;
  if(el.textContent!==value) el.textContent=value;
};
const robbery=document.createElement('button');
robbery.style.cssText=prompt.style.cssText;
robbery.style.bottom='calc(17% + 50px)';
robbery.style.background='#842f39';
robbery.textContent='L · Atracar';
robbery.hidden=true;
document.body.append(robbery);
function buy(s) {
  if(wallet[s.perk]>=3) return;
  if(wallet.cash<s.price) return hub.teleportNotice('Faltan '+(s.price-wallet.cash)+' €');
  wallet.cash-=s.price;
  wallet[s.perk]++;
  save();
  hub.teleportNotice(s.item+' · Nivel '+wallet[s.perk]+' instalado');
}
function rob() {
  if(!interior.counter || hub.mode || hub.flat || till) return;
  till=interior.shop;
  elapsed=0;
  hub.invalidate();
}
robbery.onclick=rob;
function choice() {
  if(till) return ['K · Cancelar atraco',()=>{till=null}];
  if(interior.position) {
    const s=interior.shop;
    if(interior.exit) return ['K · Salir',interior.leave];
    if(interior.counter) return wallet[s.perk]>=3 ? [s.item+' · Nivel máximo'] :
      ['K · '+s.item+' +'+(s.perk==='motor'?10:12)+'% · '+s.price+' €',()=>buy(s)];
    return s?['Acércate al mostrador']:[];
  }
  const p=player(),[a,b]=home.local(p);
  if(hub.walker && Math.abs(a)<2.6 && b>0 && b<2.8)
    return police.stars?['Pierde a la policía para entrar']:['K · Entrar en casa',()=>interior.enter()];
  if(Math.abs(a)<5 && b>0 && b<13)
    return home.busy?['Verja en movimiento…']:['K · '+(home.open?'Cerrar':'Abrir')+' verja',home.toggle];
  const s=shops.find(s=>distance(p,s)<14);
  if(!s) return [];
  const front=(p.x-s.x)*Math.sin(s.yaw)-(p.z-s.z)*Math.cos(s.yaw);
  if(hub.walker && front>.45 && distance(p,s)<4.4) {
    if(police.stars) return ['Pierde a la policía para entrar'];
    if(s.cooldown>0) return [s.name+' · Cerrado '+Math.ceil(s.cooldown)+' s'];
    return ['K · Entrar en '+s.name,()=>interior.enter(s)];
  }
  return [s.name+(hub.walker?' · Acércate a la puerta':' · F para bajar')];
}
function interact() {
  if(hub.mode || hub.flat || hub.wheel) return;
  choice()[1]?.();
  hub.invalidate();
}
prompt.onclick=interact;
function tick(dt) {
  if(hub.flat) { prompt.hidden=status.hidden=robbery.hidden=true;return false }
  home.update(dt);
  for(const s of shops) s.cooldown=Math.max(0,s.cooldown-dt);
  if(till) {
    if(!interior.counter) {
      till=null;
      hub.teleportNotice('Atraco cancelado');
    } else if((elapsed+=dt)>=3) {
      loot=till.reward;
      till.cooldown=90;
      interior.leave();
      police.alert(1);
      hub.teleportNotice(till.name+' · +'+loot+' € · ¡Huye!');
      till=null;
    }
  }
  const result=police.update(dt,player());
  if(result==='arrest' || result==='escape') {
    if(result==='escape') { wallet.cash+=loot;save() }
    hub.teleportNotice(result==='arrest'?'Detenido · Botín confiscado':'Has escapado · +'+loot+' €');
    loot=0;
  }
  const floor=interior.position;
  const balance='Saldo '+wallet.cash+' €';
  const wanted='★'.repeat(police.stars)+'☆'.repeat(5-police.stars)+' · '+result+(loot?' · Botín '+loot+' €':'');
  text(status,till?'Atraco · '+Math.floor(elapsed/3*100)+' % · Quédate junto al mostrador':
    police.stars?wanted:interior.shop?interior.shop.name+' · '+balance:
    floor?(floor.y>1.6?'Planta alta · Escalera al fondo':'Planta baja · Escalera a la derecha'):wallet.cash?balance:'');
  text(prompt,choice()[0]||'');
  robbery.hidden=!interior.counter || !!till;
  return !!(till || police.stars || home.busy);
}
hub.action={interact,rob,tick,interior,home,shops,patrols,police,wallet,get cash(){return wallet.cash},
  get locked(){return !!(till || police.stars || interior.position)}};
