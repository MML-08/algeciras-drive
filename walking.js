'use strict';
// x, z, angle and the driving camera belong to the coupe, even when its
// driver is on the other side of town.
let walker = null;
const boardingRange = 4.6;

function outsideCoupe(X,Z) {
  const u = (X-x)*cos(angle)+(Z-z)*sin(angle);
  const v = (Z-z)*cos(angle)-(X-x)*sin(angle);
  return max(0,abs(u)-1)**2 + max(0,abs(v)-2.23)**2 > .32**2
}

function accessibleFromCar(X,Z) {
  const d = hypot(X-x,Z-z);
  if (d > boardingRange) return false;
  // Don't step through a wall when parked next to one.
  for (let t=d; t>1; t-=.24)
    if (!resolveMove(x+(X-x)*t/d,z+(Z-z)*t/d,0,true,true,carPassage)) return false;
  if (walker && walker.track!==carPassage &&
      abs(deckHeight(X,Z,walker.track)-deckHeight(x,z,carPassage))>2) return false;
  return true
}

function exitSpot() {
  const u=cos(angle), v=sin(angle);
  // Try the driver's side, then the passenger side and finally the ends
  // of the car. Leave enough distance to see the coupe on stepping out.
  for (const [side,back] of [[-2.85,2.4],[-2.45,.3],[-1.6,.1],[2.85,2.4],[2.45,.3],[1.6,.1],[0,3.8],[0,-3.8]]) {
    const X=x+side*u-back*v, Z=z+side*v+back*u;
    if (accessibleFromCar(X,Z) && abs(deckHeight(X,Z,carPassage)-deckHeight(x,z,carPassage))<1.6)
      return {x:X,z:Z,track:carPassage}
  }
}

function toggleVehicle(recall=false) {
  if (mode) return;
  if (walker) {
    if (!recall && !accessibleFromCar(walker.x,walker.z)) {
      teleportNotice('Walk up to the car or press R to return');
      return
    }
    walker=null;
    camAngle=angle;
    near=roadName(x,z,carPassage)
  } else {
    if (abs(speed)>1.2) {
      teleportNotice('Stop the car to get out');
      return
    }
    const spot=exitSpot();
    if (!spot) {
      teleportNotice('No room to get out here');
      return
    }
    const yaw=atan2(x-spot.x,spot.z-z);
    const pitch=atan2(deckHeight(x,z,carPassage)-deckHeight(spot.x,spot.z,carPassage)-.92,hypot(x-spot.x,z-spot.z));
    walker={...spot,yaw,pitch,heading:yaw,thirdPerson:false,stride:0,moving:false};
    near=roadName(spot.x,spot.z,spot.track);
    $('keys').style.opacity=1;
    moved=0
  }
  speed=steer=orbit=0;
  resetEngine();
  setBrake(false);
  drag=overview=null;
  keys={};
  updateControls();
  invalidate()
}

function walkStep(dt) {
  const p=walker;
  const forward=Number(!!keys.w)-Number(!!keys.s), side=Number(!!keys.d)-Number(!!keys.a);
  const turn=Number(!!(keys.arrowright || keys.e))-Number(!!(keys.arrowleft || keys.q));
  const tilt=Number(!!keys.arrowup)-Number(!!keys.arrowdown);
  p.yaw+=turn*dt*1.95;
  p.pitch=max(-1.35,min(1.35,p.pitch+tilt*dt*1.4));
  p.moving=false;
  if (!forward && !side) return;
  const step=dt*(keys.shift ? 6.2 : 2.45)/hypot(side,forward);
  const dx=step*(side*cos(p.yaw)+forward*sin(p.yaw));
  const dz=step*(side*sin(p.yaw)-forward*cos(p.yaw));
  // Slide along the parked car when approaching its side at an angle.
  for (let i=0; i<3; i++) {
    const hit=resolveMove(p.x+(i===2 ? 0 : dx),p.z+(i===1 ? 0 : dz),0,false,true,p.track);
    if (!hit || !outsideCoupe(hit.x,hit.z) && abs(deckHeight(hit.x,hit.z,hit.track)-deckHeight(x,z,carPassage))<2) continue;
    const distance=hypot(hit.x-p.x,hit.z-p.z);
    if (distance<.00001 || abs(deckHeight(hit.x,hit.z,hit.track)-deckHeight(p.x,p.z,p.track))>.45) continue;
    p.heading=atan2(hit.x-p.x,p.z-hit.z);
    p.x=hit.x; p.z=hit.z;
    p.track=hit.track || null;
    p.moving=true;
    p.stride+=distance*3.4;
    moved+=distance;
    break
  }
}

function walkCamera() {
  const p=walker, h=deckHeight(p.x,p.z,p.track);
  const pitch=p.thirdPerson ? min(.42,max(-1.15,p.pitch)) : p.pitch;
  let distance=p.thirdPerson ? trackClearance(p.x,p.z,p.yaw,4.2*cos(pitch),p.track) : 0;
  if (distance && (p.x-x)**2+(p.z-z)**2<7**2) {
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
  camera.position.set(X,eye,Z);
  camera.rotation.set(pitch,-p.yaw,0,'YXZ');
  poseDriver(p,h,outside)
}
