// What places are called on the star map: by their letters, or by the names that the crew use. It is a
// setting. A page about one place always gives both, whatever the setting is.
let given = false;
export const useGiven = (on) => { given = !!on; };
export const called = (b) => (given ? b.name : b.code);
export const systemName = (s) => `${s.letter} system`;
export const starCalled = (s) => (given ? s.star.name : systemName(s));
// The name of a moon beside its planet, where the planet need not be said again.
export const moonCalled = (b, m) => (given ? m.name : `${b.letter} ${m.numeral}`);
