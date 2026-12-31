// What people get better at by doing it. Every hour of work counts towards one of these, whichever
// room it was done in; what somebody knows from books is in their skills, and this is on top of that.
export const TRADES = {
  reactor: { name: 'The reactor', rooms: ['reactor', 'control'] },
  engines: { name: 'Engines', rooms: ['engine'] },
  life: { name: 'Water and air', rooms: ['water', 'waste'] },
  farm: { name: 'Growing food', rooms: ['hydroponics', 'foodproc', 'vivarium'] },
  kitchen: { name: 'The kitchen', rooms: ['kitchen', 'mess'] },
  workshop: { name: 'The workshop', rooms: ['workshop', 'storage', 'nanofab', 'robotics', 'androids', 'foundry'] },
  hull: { name: 'The hull', rooms: [], types: ['shore', 'seal'] },
  opening: { name: 'Taking the ship back', rooms: [], types: ['restore'] },
  flight: { name: 'The hangar', rooms: ['hangar'] },
  medicine: { name: 'Medicine', rooms: ['medbay', 'medlab'], types: ['treat'] },
  science: { name: 'The laboratories', rooms: ['genlab', 'xenolab', 'archive', 'chemlab', 'physics', 'astrometrics', 'xenoarch', 'study', 'observation'] },
  magic: { name: 'Wards and circles', rooms: ['thaumic', 'scrying', 'grimoire', 'crystal', 'wardforge'], types: ['banish'] },
  command: { name: 'The bridge', rooms: ['bridge', 'ops', 'comms'] },
  cargo: { name: 'Cargo', rooms: ['cargo', 'loading', 'counting'] },
  security: { name: 'Keeping order', rooms: ['security', 'brig', 'armory'], types: ['patrol', 'respond'] },
  cleaning: { name: 'Cleaning', rooms: [], types: ['clean', 'tidy'] },
};
// [what it is called, after how many hours]. Each step is worth about a point of skill, in that work only.
export const GRADES = [['New to it', 0], ['Learning', 8], ['Able', 26], ['Practised', 60], ['Expert', 120], ['Master', 220]];
