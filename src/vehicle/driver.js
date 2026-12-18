import { hub, register } from '../core/hub.js';
import { PI, abs, atan2, cos, max, min, sin } from '../core/network.js';
import { T, blob, box, mesh, quad, scene } from '../scene/world.js';
register({ get driver() { return driver }, set driver(v) { driver = v }, get makeDriver() { return makeDriver }, set makeDriver(v) { makeDriver = v }, get poseDriver() { return poseDriver }, set poseDriver(v) { poseDriver = v } });

// Local -Z is forward. Build the jointed figure only when the outside
// walking camera is used. Each rigid part is a single indexed mesh.
let driver;
function makeDriver() {
  const root=new T.Group();
  const jacket=0x197e7b, trim=0xf2bc59, denim=0x273446, skin=0xc88660;
  const sole=0xf2ebd8, hair=0x281e1a;
  function loft(rows,color,n=10) {
    let prev;
    for (const [y,w,d,z=0] of rows) {
      const row=[];
      for (let j=0; j<n; j++) {
        const a=j*2*PI/n;
        row.push([cos(a)*w,y,z+sin(a)*d])
      }
      if (prev) for (let j=0; j<n; j++) {
        const k=(j+1)%n;
        quad(prev[j],prev[k],row[k],row[j],color,.88+.1*cos(j*2*PI/n))
      }
      prev=row
    }
  }
  function joint(parent,x,y,z) {
    const part=mesh();
    part.position.set(x,y,z);
    parent.add(part);
    return part
  }
  loft([[-.10,.12,.083],[.02,.16,.118],[.16,.154,.103]],denim);
  loft([[.02,.17,.126],[.14,.167,.118],[.40,.204,.137,-.009],[.50,.205,.117],
    [.545,.108,.096],[.55,.02,.02]],jacket);
  loft([[.02,.172,.127],[.056,.171,.128]],0x185858);
  loft([[.51,.116,.107],[.568,.092,.093]],0x135459);
  loft([[.557,.067,.066],[.65,.063,.071]],skin);
  box(0,.085,-.141,.012,.39,.01,0x144546);
  box(-.085,.392,-.145,.052,.016,.009,trim);
  blob(0,.44,.111,.149,.106,.057,0x166968,10);
  const torso=joint(root,0,.91,0);
  loft([[-.123,.042,.063,-.042],[-.086,.081,.099,-.026],[.026,.098,.105,-.015],
    [.107,.089,.092],[.133,.033,.044]],skin,12);
  loft([[-.011,.101,.099,.009],[.089,.106,.125,-.012],[.139,.086,.093,-.012],
    [.151,.002,.003]],hair,12);
  blob(0,-.013,-.118,.018,.022,.021,skin,6);
  for (const s of [-1,1]) {
    blob(s*.094,-.01,0,.018,.03,.021,skin,6);
    box(s*.037,-.004,-.114,.012,.01,.007,hair)
  }
  const head=joint(torso,0,.724,-.017);
  const limbs=[];
  for (const side of [-1,1]) {
    loft([[.038,.077,.089],[-.15,.079,.086],[-.394,.06,.062]],denim,8);
    const hip=joint(root,side*.091,.886,0);
    loft([[.024,.062,.063],[-.119,.061,.069,.009],[-.37,.043,.051]],0x202c40,8);
    loft([[-.325,.056,.06],[-.365,.068,.102,-.019],[-.41,.072,.149,-.068]],0xe3d6b7,8);
    loft([[-.409,.074,.15,-.068],[-.451,.074,.15,-.068],[-.452,.001,.001,-.05]],sole,8);
    const knee=joint(hip,0,-.404,0);
    loft([[.027,.007,.013],[-.011,.075,.084],[-.17,.071,.072],[-.303,.055,.061]],jacket,8);
    loft([[-.13,.074,.078],[-.155,.074,.078]],trim,8);
    const shoulder=joint(torso,side*.208,.477,0);
    loft([[.028,.057,.063],[-.057,.061,.062],[-.243,.042,.043]],jacket,8);
    loft([[-.222,.048,.048],[-.264,.043,.042]],0x174f50,8);
    blob(0,-.321,0,.042,.084,.055,skin,8);
    const elbow=joint(shoulder,0,-.285,0);
    limbs.push({side,hip,knee,shoulder,elbow})
  }
  root.userData={torso,head,limbs};
  scene.add(root);
  return root
}

function poseDriver(p,h,visible) {
  if (!visible) return;
  if (!driver) driver=makeDriver();
  driver.visible=true;
  const {torso,head,limbs}=driver.userData;
  const running=p.moving && hub.keys.shift;
  const swing=p.moving ? sin(p.stride) : 0;
  // Lower the hips as the legs spread to keep the planted foot on the road.
  const drop=swing*swing*(running ? .147 : .057);
  driver.position.set(p.x,h-.023-drop,p.z);
  driver.rotation.y=-p.heading;
  torso.rotation.set(running ? -.19 : -.035,swing*.12,0);
  head.rotation.y=max(-.68,min(.68,atan2(sin(p.heading-p.yaw),cos(p.heading-p.yaw))));
  for (const {side,hip,knee,shoulder,elbow} of limbs) {
    const cycle=side*swing, bend=p.moving ? max(0,side*cos(p.stride)) : 0;
    hip.rotation.x=(running ? .81 : .52)*cycle+.12;
    knee.rotation.x=-.14-bend*(running ? 1.14 : .51);
    shoulder.rotation.set(-cycle*(running ? .73 : .43)-.18,0,side*.095);
    elbow.rotation.x=running ? 1.09 : .32+.16*abs(swing)
  }
}

export { driver, makeDriver, poseDriver };
