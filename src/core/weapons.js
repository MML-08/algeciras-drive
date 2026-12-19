// One table for every weapon: hub.weapon indexes into it. The pose picks
// the hand layout in driver.js, snd the effect in sfx.js.
export const WEAPONS = [
  {name: 'Puños', cool: .45, melee: true, pose: 'fist', snd: 'punch'},
  {name: 'Pistola', cool: .2, spread: .006, pellets: 1, range: 120, pose: 'pistol', snd: 'pistol', kick: .012, push: 2},
  {name: 'Subfusil', cool: .065, auto: true, spread: .07, pellets: 1, range: 45, pose: 'smg', snd: 'smg', kick: .006, push: 2},
  {name: 'Escopeta', cool: 1, spread: .1, pellets: 8, range: 30, pose: 'long', snd: 'shotgun', kick: .05, push: 7},
  {name: 'Fusil', cool: .1, auto: true, spread: .03, pellets: 1, range: 120, pose: 'long', snd: 'rifle', kick: .012, push: 3},
  {name: 'Francotirador', cool: 1.5, spread: 0, pellets: 1, range: 250, pose: 'long', snd: 'sniper', kick: .05, push: 5, zoom: 20},
  {name: 'RPG', cool: 1.2, rocket: true, pose: 'rpg', snd: 'launch'},
  {name: 'Granadas', cool: 1, grenade: true, pose: 'throw', snd: 'whoosh'},
  {name: 'Bombas lapa', cool: .6, sticky: true, pose: 'throw', snd: 'whoosh'}
];
