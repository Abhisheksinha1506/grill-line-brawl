'use strict';
// Only a demo exe filename survives (GrillLineBrawlDemo.exe); docs call it a
// fast-food arena battler consistent with that description.
const DATA = {
  player: { speed: 150, hp: 100, radius: 14, attackRange: 46, attackArc: 1.2, attackCd: 0.45, attackDmg: 34 },
  enemies: {
    fry:    { hp: 30,  speed: 70,  radius: 11, dmg: 8,  score: 100, color: '#ffb300', name: 'Fries' },
    pickle: { hp: 45,  speed: 55,  radius: 13, dmg: 12, score: 150, color: '#7cb342', name: 'Pickle' },
    nugget: { hp: 60,  speed: 85,  radius: 12, dmg: 10, score: 200, color: '#d7a86e', name: 'Nugget' },
    shake:  { hp: 90,  speed: 45,  radius: 15, dmg: 16, score: 300, color: '#ce93d8', name: 'Shake' },
    boss:   { hp: 400, speed: 60,  radius: 26, dmg: 25, score: 2000, color: '#ef5350', name: 'Head Chef' },
  },
  // wave compositions: [type, count]
  waves: [
    [['fry', 4]],
    [['fry', 5], ['pickle', 2]],
    [['nugget', 4], ['fry', 3]],
    [['shake', 3], ['pickle', 3]],
    [['nugget', 5], ['shake', 2]],
    [['boss', 1], ['fry', 4]],
  ],
  arena: { w: 760, h: 520 },
  pickups: [
    { name: 'Fries',   color: '#ffb300', effect: 'heal',   amt: 30,  w: 0.25 },
    { name: 'Shake',   color: '#ce93d8', effect: 'speed',  amt: 1.4, w: 0.20, dur: 8 },
    { name: 'Soda',    color: '#4fc3f7', effect: 'dmg',    amt: 1.5, w: 0.20, dur: 8 },
    { name: 'Burger',  color: '#d7a86e', effect: 'maxhp',  amt: 25,  w: 0.15 },
    { name: 'Onion',   color: '#ff8a65', effect: 'armor',  amt: 1,   w: 0.10, dur: 6 },
    { name: 'Pickle',  color: '#7cb342', effect: 'score',  amt: 250, w: 0.10 },
  ],
  physics: { attackRange: 46, contactIFrames: 0.8 },
};
if (typeof module !== 'undefined') module.exports = DATA;
