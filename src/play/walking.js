import { hub, register } from '../core/hub.js';
import { $, abs, atan2, cos, hypot, max, min, sin } from '../core/network.js';
import { resolveMove } from '../core/roam.js';
import { carPassage, deckHeight, roadName, trackClearance } from '../core/roadworks.js';
register({ get walker() { return walker }, set walker(v) { walker = v }, get boardingRange() { return boardingRange }, get outsideCoupe() { return outsideCoupe }, set outsideCoupe(v) { outsideCoupe = v }, get accessibleFromCar() { return accessibleFromCar }, set accessibleFromCar(v) { accessibleFromCar = v }, get exitSpot() { return exitSpot }, set exitSpot(v) { exitSpot = v }, get toggleVehicle() { return toggleVehicle }, set toggleVehicle(v) { toggleVehicle = v }, get walkStep() { return walkStep }, set walkStep(v) { walkStep = v }, get walkCamera() { return walkCamera }, set walkCamera(v) { walkCamera = v } });

// x, z, angle and the driving camera belong to the coupe, even when its
// driver is on the other side of town.
let walker = null;
const boardingRange = 4.6;

function outsideCoupe(X,Z) {
  const u = (X-hub.x)*cos(hub.angle)+(Z-hub.z)*sin(hub.angle);
  const v = (Z-hub.z)*cos(hub.angle)-(X-hub.x)*sin(hub.angle);
  return max(0,abs(u)-1)**2 + max(0,abs(v)-2.23)**2 > .32**2
}

function accessibleFromCar(X,Z) {
  const d = hypot(X-hub.x,Z-hub.z);
  if (d > boardingRange) return false;
  // Don't step through a wall when parked next to one.
  for (let t=d; t>1; t-=.24)
    if (!resolveMove(hub.x+(X-hub.x)*t/d,hub.z+(Z-hub.z)*t/d,0,true,true,carPassage)) return false;
  if (walker && walker.track!==carPassage &&
      abs(deckHeight(X,Z,walker.track)-deckHeight(hub.x,hub.z,carPassage))>2) return false;
  return true
}

function exitSpot() {
  const u=cos(hub.angle), v=sin(hub.angle);
  // Try the driver's side, then the passenger side and finally the ends
  // of the car. Leave enough distance to see the coupe on stepping out.
  for (const [side,back] of [[-2.85,2.4],[-2.45,.3],[-1.6,.1],[2.85,2.4],[2.45,.3],[1.6,.1],[0,3.8],[0,-3.8]]) {
    const X=hub.x+side*u-back*v, Z=hub.z+side*v+back*u;
    if (accessibleFromCar(X,Z) && abs(deckHeight(X,Z,carPassage)-deckHeight(hub.x,hub.z,carPassage))<1.6)
      return {x:X,z:Z,track:carPassage}
  }
}

function toggleVehicle(recall=false) {
  if (hub.mode) return;
  if (walker) {
    const street=recall ? null : hub.nearStreetCar?.(walker.x,walker.z,2.6);
    const own=hypot(walker.x-hub.x,walker.z-hub.z);
    const ownBox=hypot(max(0,abs((walker.x-hub.x)*cos(hub.angle)+(walker.z-hub.z)*sin(hub.angle))-1),max(0,abs((walker.z-hub.z)*cos(hub.angle)-(walker.x-hub.x)*sin(hub.angle))-2.23));
    if (street && (own>boardingRange || street.d<ownBox)) hub.boardStreetCar(street.car);
    else if (!recall && !accessibleFromCar(walker.x,walker.z)) {
      hub.teleportNotice('Walk up to the car or press R to return');
      return
    }
    walker=null;
    hub.camAngle=hub.angle;
    hub.near=roadName(hub.x,hub.z,carPassage)
  } else {
    if (abs(hub.speed)>1.2) {
      hub.teleportNotice('Stop the car to get out');
      return
    }
    const spot=exitSpot();
    if (!spot) {
      hub.teleportNotice('No room to get out here');
      return
    }
    const yaw=atan2(hub.x-spot.x,spot.z-hub.z);
    const pitch=atan2(deckHeight(hub.x,hub.z,carPassage)-deckHeight(spot.x,spot.z,carPassage)-.92,hypot(hub.x-spot.x,hub.z-spot.z));
    walker={...spot,yaw,pitch,heading:yaw,thirdPerson:true,stride:0,moving:false};
    hub.near=roadName(spot.x,spot.z,spot.track);
    $('keys').style.opacity=1;
    hub.moved=0
  }
  hub.speed=hub.steer=hub.orbit=0;
  hub.resetEngine();
  hub.setBrake(false);
  hub.drag=hub.overview=null;
  hub.keys={};
  hub.updateControls();
  hub.invalidate()
}

function walkStep(dt) {
  const p=walker;
  const forward=Number(!!hub.keys.w)-Number(!!hub.keys.s), side=Number(!!hub.keys.d)-Number(!!hub.keys.a);
  const turn=Number(!!(hub.keys.arrowright || hub.keys.e))-Number(!!(hub.keys.arrowleft || hub.keys.q));
  const tilt=Number(!!hub.keys.arrowup)-Number(!!hub.keys.arrowdown);
  p.yaw+=turn*dt*1.95;
  p.pitch=max(-1.35,min(1.35,p.pitch+tilt*dt*1.4));
  p.moving=false;
  if (!forward && !side) return;
  const step=dt*(hub.keys.shift ? 6.2 : 2.45)/hypot(side,forward);
  const dx=step*(side*cos(p.yaw)+forward*sin(p.yaw));
  const dz=step*(side*sin(p.yaw)-forward*cos(p.yaw));
  // Slide along the parked car when approaching its side at an angle.
  for (let i=0; i<3; i++) {
    const hit=resolveMove(p.x+(i===2 ? 0 : dx),p.z+(i===1 ? 0 : dz),0,false,true,p.track);
    if (!hit || !outsideCoupe(hit.x,hit.z) && abs(deckHeight(hit.x,hit.z,hit.track)-deckHeight(hub.x,hub.z,carPassage))<2) continue;
    const distance=hypot(hit.x-p.x,hit.z-p.z);
    if (distance<.00001 || abs(deckHeight(hit.x,hit.z,hit.track)-deckHeight(p.x,p.z,p.track))>.45) continue;
    p.heading=atan2(hit.x-p.x,p.z-hit.z);
    p.x=hit.x; p.z=hit.z;
    p.track=hit.track || null;
    p.moving=true;
    p.stride+=distance*3.4;
    hub.moved+=distance;
    break
  }
}

function walkCamera() {
  const p=walker, h=deckHeight(p.x,p.z,p.track);
  const pitch=p.thirdPerson ? min(.42,max(-1.15,p.pitch)) : p.pitch;
  let distance=p.thirdPerson ? trackClearance(p.x,p.z,p.yaw,4.2*cos(pitch),p.track) : 0;
  if (distance && (p.x-hub.x)**2+(p.z-hub.z)**2<7**2) {
    // Keep the outside camera on the player's side when backing into
    // the parked car. Fall back to eye level if there is no space.
    for (let d=.15;d<=distance;d+=.15) {
      if (outsideCoupe(p.x-sin(p.yaw)*d,p.z+cos(p.yaw)*d)) continue;
      distance=d-.15;
      break
    }
  }
  const outside=distance>1;
  const back=outside ? distance : 0;
  const X=p.x-sin(p.yaw)*back, Z=p.z+cos(p.yaw)*back;
  const floor=deckHeight(X,Z,p.track);
  let eye=outside ? max(floor+.55,h+1.34-back*Math.tan(pitch)) : h+1.66;
  if (p.track && !p.track.bridge) eye=min(eye,floor+4.36);
  hub.camera.position.set(X,eye,Z);
  hub.camera.rotation.set(pitch,-p.yaw,0,'YXZ');
  hub.poseDriver(p,h,outside)
}

export { walker, boardingRange, outsideCoupe, accessibleFromCar, exitSpot, toggleVehicle, walkStep, walkCamera };
