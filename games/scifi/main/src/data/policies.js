export const POLICY_KINDS = { crew: 'Hours and food', order: 'Good order', ship: 'Running the ship' }; // the tabs they are under
export const POLICIES = {
  shift: { name: 'Shift length', kind: 'crew', options: { short: 'Short (6h)', standard: 'Standard (8h)', long: 'Extended (12h)' }, def: 'standard', help: 'Short shifts ease stress, and a quarter of the work goes undone. Long shifts do the reverse, and people start to snap.' },
  rations: { name: 'Rations', kind: 'crew', options: { generous: 'Generous', normal: 'Normal', tight: 'Tight' }, def: 'normal', help: 'Generous meals ease stress and use 40% more food. Tight rations save food and breed resentment.' },
  worship: { name: 'Gatherings & belief', kind: 'order', options: { open: 'Open', banned: 'Unlicensed gatherings banned' }, def: 'open', help: 'A ban makes rituals a violation. It also makes them interesting.' },
  workplace: { name: 'Off-duty use of workplaces', kind: 'order', options: { allowed: 'Allowed', forbidden: 'Forbidden' }, def: 'allowed', help: 'Whether the crew may pursue hobbies in the kitchen, labs and workshops.' },
  curfew: { name: 'Night curfew (23:00 to 05:00)', kind: 'order', options: { off: 'Off', on: 'On' }, def: 'off', help: 'Off-shift crew found in leisure areas are in violation.' },
  hands: { name: 'Lifters', kind: 'ship', options: { all: 'As many as there is room for', few: 'One', none: 'Switched off' }, def: 'all', help: 'Machines that unpack, carry rubbish and feed the smelter, so that people need not. Each costs spare parts to build, and has to be charged and serviced.', needs: 'robotics' },
  study: { name: 'Studying', kind: 'crew', options: { own: 'If they like', urged: 'Encouraged' }, def: 'own', help: 'Encourage it and more people spend free evenings in the study rooms. They get better at things sooner, and rest a little less.' },
  flight: { name: 'Flight deck', kind: 'ship', options: { own: 'May fly when stores run low', word: 'Only on your word' }, def: 'own', help: 'Left to themselves they wait until something is nearly gone, and then go to the nearest place that has any.' },
  landing: { name: 'Landing parties', kind: 'ship', options: { ask: 'Ask me', own: 'Decide for themselves' }, def: 'ask', help: 'When a party lands, everything stops and you are asked what they should do. They can also be left to it, and do whatever is in their nature.' },
  reorder: { name: 'When something runs low', kind: 'ship', options: { word: 'Wait for my word', vital: 'Order food, air, water, parts and medicine', all: 'Order whatever is short' }, def: 'vital', help: 'What the rooms may make by themselves when a store is nearly empty. It takes hands away from the other tasks.' },
  sick: { name: 'The sick', kind: 'crew', options: { own: 'Go on if they can', beds: 'To bed when ill', isolate: 'Kept apart' }, def: 'beds', help: 'In bed, people mend sooner and give it to fewer others, and somebody else has to do their work. Kept apart, they give it to almost nobody.' },
  trade: { name: 'Passing ships', kind: 'ship', options: { word: 'Only on your word', own: 'Comms may buy what is short' }, def: 'word', help: 'Left to themselves, comms swap whatever there is most of for whatever there is least of, at whatever price they can get.' },
  security: { name: 'Security stance', kind: 'order', options: { lenient: 'Lenient', standard: 'Standard', strict: 'Strict' }, def: 'standard', help: 'Strict officers catch more and jail more: people resent it, and prisoners do no work. Lenient ones let trouble grow.' },
};
export const PRIORITY_LEVELS = ['Low', 'Normal', 'High', 'Critical'];
// What moving each of these does. One note for every one of them.
export const PRIORITY_NOTES = {
  dept: {
    command: 'Bridge watch, listening to the sky and keeping the paperwork straight. Raise it and debris is seen sooner. Lower it and nobody is looking out of the window.',
    engineering: 'Reactor watch, repairs, servicing, spare parts, and going outside to the panels and plates. Raise it when things are breaking faster than they are mended.',
    lifesupport: 'Water, air and waste. This starts at critical, because everybody breathes. Lower it only if the tanks are full and the air is good.',
    provisions: 'Growing, pressing and cooking food. Lower it and there will be bricks for dinner, and then no bricks.',
    medical: 'Treating the hurt, doing the rounds and making medicine. Raise it after a bad day. On a quiet one it changes little.',
    science: 'Experiments, creatures and artifacts. Raise it for more results, and for more accidents. Nothing aboard fails without it.',
    security: 'Patrols, and watching the monitors. Raise it and more is caught, and more people feel watched.',
    logistics: 'Unpacking cargo and cleaning. It starts low. Lower means dirtier floors, and dirt wears on people and machines.',
    arcana: 'Drawing the wards and listening to the ship. It starts low. If the wards fall below a third, things begin to come in.',
    flight: 'Flights, mining, and looking after the craft. It starts high, because star fuel and ore come from nowhere else.',
  },
  res: {
    food: 'Makes harvesting, pressing and cooking more pressing for whoever can do them, in any department.',
    water: 'Makes balancing the water and air plant more pressing. Raise it if either is falling.',
    parts: 'Makes fabricating and smelting more pressing. Every repair needs parts, and every service uses a few.',
    medical: 'Makes medicine more pressing. It is made from crops, so it competes with dinner.',
    fuel: 'Makes clearing the ramscoops more pressing. It is a trickle: shuttles bring far more.',
    waste: 'Makes reclaiming waste more pressing. It gives back some water and a few parts, and keeps the holds from overflowing.',
  },
  power: {
    lifesupport: 'Water, air and waste plants. In the dark, the air goes stale within days.',
    food: 'The trays, the presses and the kitchens. Crops begin to die a few hours after the lights do.',
    medical: 'The medical rooms. Treatment is slower and poorer in the dark.',
    engineering: 'The reactor’s own pumps and consoles, the engines, the workshops and the hangar.',
    command: 'The bridge, comms, operations and security. Without power nobody sees anything coming.',
    science: 'The laboratories and the magic rooms. The creatures are kept in by power, so think before leaving this last.',
    comfort: 'Quarters, showers and places to relax. Safe to let go dim for a while, but people notice.',
  },
};
export const RESOURCE_FOCUS = { food: 'Food', water: 'Water', parts: 'Spare parts', medical: 'Medical supplies', fuel: 'Star fuel', waste: 'Waste clearance' };
export const ACCESS = { open: 'Open to all', staff: 'Department staff only', closed: 'Sealed (command & security)' };
export const ORDERS = {
  call: { name: 'Priority call', needsDept: true, hours: 4, help: 'Summon a department to its most urgent work.' },
  alert: { name: 'Red alert', hours: 3, help: 'All hands to emergencies and essential work.' },
  rest: { name: 'Stand down', hours: 8, help: 'A real break for the whole crew. Ordinary work stops for eight hours, whatever that costs.' },
};
export const ANNOUNCEMENTS = {
  address: { name: 'Rousing address', help: 'Lifts morale, if they still believe you.' },
  safety: { name: 'Safety reminder', help: 'Crew behave more cautiously for a while.' },
  denounce: { name: 'Denounce superstition', help: 'Shakes the faithful, or hardens them.' },
  festival: { name: 'Declare a festival', help: 'The strongest cure for a tired crew. Costs 60 food, and little gets done.' },
};
