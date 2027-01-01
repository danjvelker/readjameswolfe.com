// The other ships and stations there are pictures of, in assets/hulls. They are drawn from the plans in
// tools/hulls.js by `npm run bake`. Nothing in the game uses the ships of war yet.
export const HULLS = {
  hauler: { cls: 'freighter', name: 'Hauler' }, barge: { cls: 'freighter', name: 'Barge' }, pincer: { cls: 'freighter', name: 'Ore pincer' },
  dart: { cls: 'skiff', name: 'Dart' }, twins: { cls: 'skiff', name: 'Twin hull' }, saucer: { cls: 'skiff', name: 'Saucer' },
  capsule: { cls: 'shuttle', name: 'Capsule' }, delta: { cls: 'shuttle', name: 'Delta' }, tug: { cls: 'shuttle', name: 'Tug' },
  ark: { cls: 'colony', name: 'Ark' }, wheel: { cls: 'colony', name: 'Wheel ship' }, leaf: { cls: 'colony', name: 'Farm ship' },
  foundry: { cls: 'station', name: 'Foundry' }, market: { cls: 'station', name: 'Market ring' }, bellows: { cls: 'station', name: 'Scoop station' }, crystal: { cls: 'station', name: 'Ice works' }, digging: { cls: 'station', name: 'Mining post' },
  wedge: { cls: 'war', name: 'Wedge' }, hammer: { cls: 'war', name: 'Hammerhead' }, trident: { cls: 'war', name: 'Trident' },
};
