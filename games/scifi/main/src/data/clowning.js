// Every ship has somebody who mops the floor. Every ship also needs a clown, and there was only money for one of them.
// {a} is the janitor and {b} is whoever was nearest. `in`: only in these rooms. `does`: see PRANKS in sim/clown.js.
export const DOING = ['Juggling the mop heads', 'Walking into an invisible bulkhead', 'Making a balloon giraffe', 'Honking', 'Riding the floor polisher', 'Doing a very good impression', 'Falling off a bucket, on purpose', 'Pulling a string of flags out of a vent', 'Balancing a ladder on their chin', 'Hiding in a crate', 'Being chased by the hoover', 'Telling the one about the airlock'];
// Said about people who needed it, and about people who were trying to work.
export const LIFTED = ['{a} fell over {b}’s feet, twice, and apologised to the feet. {b} has laughed for the first time in days.', '{a} sat down next to {b}, said nothing at all, and slowly put on a second hat.', '{a} has presented {b} with a medal. It is a jar lid, and {b} is wearing it.', '{a} asked {b} what was wrong, and listened to all of it, with the nose on.', '{a} made {b} a balloon animal. Neither of them can say which animal.', '{b} was told a very long joke by {a}. There was no ending, and it did not matter.'];
export const NARKED = ['{a} has been honking at {b} for an hour. {b} was trying to count something.', '{a} has mopped round {b} so many times that {b} is on a small dry island.', '{b} has asked {a}, in a level voice, to stop narrating.', '{a} is copying everything that {b} does, half a second later.', '{b}’s stool has been replaced with a slightly shorter one. It was {a}. It is the third this week.', '{a} has hidden {b}’s tools inside a series of smaller and smaller boxes.'];
export const PRANKS = [
  { does: 'slip', text: '{b} has gone the whole length of the room on a banana skin. {a} held up a card with a score on it.' },
  { does: 'pie', text: '{a} has put a custard pie in {b}’s face. It was a real one. The Kitchen is asking questions.' },
  { does: 'horn', text: '{a} has wired a horn to the door. It goes off every time that anybody comes in, and every time that anybody leaves.' },
  { does: 'face', text: '{a} has painted a smile on a machine. It has been running better ever since, and nobody wants to be the one to bring it up.' },
  { does: 'soap', text: '{a} has done the floor with four times the soap. It is spotless. Nobody can stand up on it.' },
  { does: 'parade', text: '{a} led everybody round the room twice, in step, for no reason. It was the best part of the day.' },
  { does: 'cushion', in: ['bridge', 'ops'], text: 'There was a cushion on the command chair. It made a noise. {a} has denied everything, in a very high voice.' },
  { does: 'button', in: ['reactor', 'control', 'engine'], text: '{a} leaned on something, to get a laugh. It got an alarm.' },
  { does: 'duck', in: ['water', 'medbay', 'medlab', 'genlab'], text: 'There is a rubber duck in something important. {a} says that it is monitoring the situation.' },
  { does: 'seed', in: ['hydroponics', 'hydroponics2', 'kitchen', 'foodproc'], text: '{a} sang to the vegetables, with actions. They have come on a good deal since.' },
];
