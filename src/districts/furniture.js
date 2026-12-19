// Interior fittings. Coordinates are relative to the building centre.
export function furnish(box, floor) {
  const wood = 0x86563d, light = 0xc99565, cream = 0xe9d9b8;
  const teal = 0x397d78, ink = 0x28383d, brass = 0xb99052;
  const rust = 0xa65540, linen = 0xd7c8a9, leaf = 0x538054;
  const deco = (x,y,z,w,h,d,c) => box(x,y,z,w,h,d,c,false);
  const legs = (x,z,w,d,h) => {
    for (const dx of [-1,1]) for (const dz of [-1,1])
      deco(x+dx*(w/2-.13),0,z+dz*(d/2-.13),.1,h,.1,wood);
  };
  const table = (x,z,w,d,h,c=light) => {
    legs(x,z,w,d,h-.13);
    box(x,h-.13,z,w,.13,d,c);
  };
  const plant = (x,z) => {
    box(x,0,z,.47,.45,.47,rust);
    deco(x,.45,z,.07,.63,.07,wood);
    deco(x,.78,z,.53,.42,.49,leaf);
    deco(x-.16,.95,z,.34,.29,.34,0x70935d);
  };
  const chair = (x,z,dir) => {
    legs(x,z,.65,.65,.43);
    box(x,.43,z,.68,.13,.68,teal);
    box(x,.56,z+dir*.28,.68,.56,.12,wood);
  };
  if (floor === 0) {
    // Lounge
    deco(-3,0.015,3.15,3.25,.025,4.35,0xb87b59);
    box(-4.12,.13,3.25,1.12,.52,2.85,teal);
    box(-4.59,.65,3.25,.26,.56,2.85,teal);
    for (const z of [1.88,4.62]) box(-4.12,.65,z,1.12,.29,.22,teal);
    for (const z of [2.4,3.25,4.1]) deco(-4.03,.65,z,.83,.14,.8,0x60938a);
    table(-2.87,3.25,.83,1.55,.48);
    deco(-2.85,.48,3.3,.3,.06,.42,cream);
    box(-1.68,0,3.25,.52,.65,2.45,wood);
    deco(-1.68,.65,3.25,.14,.83,1.83,ink);
    plant(-4.25,.65);
    // Dining room
    table(3.05,3.35,1.55,1.9,.78);
    for (const z of [2.65,4.05]) {
      chair(2.03,z,-1);
      chair(4.06,z,1);
    }
    deco(3.05,.78,3.35,.35,.15,.35,brass);
    // Kitchen counters along the outside wall
    box(-4.3,0,-3.15,.88,.86,4.3,teal);
    box(-4.3,.86,-3.15,.94,.13,4.35,cream);
    deco(-4.3,1,-2.3,.59,.03,.77,ink);
    deco(-4.3,1,-4.13,.6,.04,.68,0x66767a);
    deco(-4.3,1.03,-4.13,.37,.025,.44,ink);
    box(-3.95,0,-5.27,1.56,1.8,.82,cream);
    deco(-3.15,1.05,-5.27,.05,.38,.08,brass);
    for (const z of [-1.6,-2.8,-3.6,-4.8])
      deco(-3.84,.65,z,.06,.07,.35,brass);
  } else if (floor === 1) {
    // Double bedroom
    box(-3.1,0,-3.35,2.15,.32,2.65,wood);
    box(-3.1,.32,-3.35,2.08,.24,2.57,cream);
    box(-3.1,.56,-2.94,2.1,.13,1.7,teal);
    box(-3.1,.32,-4.65,2.2,.96,.16,wood);
    for (const x of [-3.6,-2.6]) deco(x,.56,-4.29,.8,.18,.48,linen);
    box(-1.69,0,-4.35,.55,.57,.65,light);
    deco(-1.69,.57,-4.35,.24,.28,.24,brass);
    box(-4.3,0,-1.05,.8,1.7,1.2,wood);
    // Study
    table(-4.05,3.2,1.2,1.9,.79);
    deco(-4.35,.79,3.2,.16,.51,.84,ink);
    chair(-2.95,3.2,1);
    box(-4.36,0,5.08,.78,1.8,1.3,wood);
    for (let i=0;i<5;i++)
      deco(-3.96,.28,4.58+i*.23,.08,.51,.15,[rust,teal,cream,brass,linen][i]);
    // Single bedroom
    box(3.65,0,3.45,1.45,.31,2.65,wood);
    box(3.65,.31,3.45,1.4,.23,2.57,cream);
    box(3.65,.54,3.8,1.4,.13,1.85,rust);
    box(3.65,.31,2.14,1.48,.8,.14,wood);
    deco(3.65,.54,2.53,1.03,.18,.46,linen);
    plant(2.02,5.15);
  }
}
