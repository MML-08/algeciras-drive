// Low-poly uniformed officer. The model faces -Z and stands on Y=0.
export function officerModel(T) {
  const group = new T.Group();
  const navy = 0x18283c, blue = 0x263e58, vest = 0x304759;
  const dark = 0x151d27, silver = 0xbfc6c3, gold = 0xc3a462, skin = 0xb78060;
  const materials = new Map();
  function mesh(parent, geometry, color, x, y, z) {
    if (!materials.has(color)) materials.set(color, new T.MeshBasicMaterial({color}));
    const m = new T.Mesh(geometry, materials.get(color));
    m.position.set(x,y,z);
    parent.add(m);
    return m;
  }
  const box = (p,c,x,y,z,w,h,d) => mesh(p,new T.BoxGeometry(w,h,d),c,x,y,z);
  const round = (p,c,x,y,z,a,b,h,n=8) => mesh(p,new T.CylinderGeometry(a,b,h,n),c,x,y,z);
  function joint(x,y,z) {
    const g = new T.Group();
    group.add(g);
    g.position.set(x,y,z);
    return g;
  }
  box(group,navy,0,.98,0,.42,.23,.25);
  box(group,blue,0,1.27,0,.48,.48,.27);
  box(group,vest,0,1.27,-.015,.45,.43,.3);
  box(group,dark,0,1.055,0,.46,.075,.29);
  box(group,silver,0,1.055,-.155,.09,.06,.025);
  for (const x of [-.145,.145]) {
    box(group,blue,x,1.47,0,.095,.075,.27);
    box(group,navy,x,1.19,-.178,.12,.17,.07);
  }
  // Chest badge and identification patch.
  box(group,gold,-.125,1.39,-.176,.075,.085,.025);
  box(group,silver,.12,1.39,-.176,.12,.045,.025);
  box(group,gold,-.12,1.39,-.193,.035,.035,.012);
  round(group,skin,0,1.52,0,.075,.075,.13);
  round(group,skin,0,1.635,-.012,.133,.115,.22);
  box(group,skin,0,1.63,-.135,.045,.055,.045);
  round(group,navy,0,1.75,0,.15,.14,.10);
  box(group,navy,0,1.717,-.14,.24,.028,.17);
  box(group,gold,0,1.757,-.144,.055,.055,.018);
  const arms = [], legs = [];
  for (const side of [-1,1]) {
    const arm = joint(side*.29,1.46,0);
    arms.push(arm);
    round(arm,blue,0,-.17,0,.10,.079,.34);
    round(arm,blue,0,-.40,0,.078,.064,.23);
    round(arm,skin,0,-.55,0,.065,.055,.13);
    box(arm,silver,side*.084,-.12,0,.018,.075,.082);
    const leg = joint(side*.12,.97,0);
    legs.push(leg);
    round(leg,navy,0,-.245,0,.112,.085,.49);
    round(leg,navy,0,-.65,0,.086,.068,.36);
    box(leg,dark,0,-.90,-.053,.17,.14,.32);
  }
  function stride(t) {
    const swing = Math.sin(t)*.77;
    legs[0].rotation.x = swing;
    legs[1].rotation.x = -swing;
    arms[0].rotation.x = -swing*.82;
    arms[1].rotation.x = swing*.82;
  }
  return {group, stride};
}
