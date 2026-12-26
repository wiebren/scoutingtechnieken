// The interactive pieces of touw, merged into DOE in ../index.js. Same shape:
// { naam: { titel, laad, opties?, bekijk? } }.
// a knot to lay, from ./knoopvormen.js
const knoop = (naam, titel) => ({ titel, laad: () => import('./knoop.js'), opties: { knoop: naam }, bekijk: true });

export default {
  'leg-achtknoop': knoop('achtknoop', 'Leg een achtknoop, stap voor stap'),
  'leg-paalsteek': knoop('paalsteek', 'Leg een paalsteek, stap voor stap'),
  'leg-mastworp': knoop([['mastworp', 'Met het eind'], ['mastworp-lussen', 'Met twee lussen']], 'Leg een mastworp, stap voor stap'),
  'leg-trompetsteek': knoop('trompetsteek', 'Leg een trompetsteek, midden in het touw'),
  'leg-vlinderknoop': knoop('vlinderknoop', 'Leg een vlinderknoop om je hand'),
  'eindsplits-maken': { titel: 'Maak een eindsplits, stap voor stap', laad: () => import('./eindsplits.js'), bekijk: true },
  'touw-terugslag': { titel: 'Zo slaat een gespannen touw terug', laad: () => import('./terugslag.js'), bekijk: true },
  'takeling-leggen': { titel: 'Leg een takeling, stap voor stap', laad: () => import('./takeling.js'), bekijk: true },
};
