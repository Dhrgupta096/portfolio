// Run: node nozzle.check.js  — sanity checks for the nozzle lab physics.
const assert = require('assert');
const N = require('./nozzle.js');

assert(Math.abs(N.areaRatio(1) - 1) < 1e-9, 'A/A* = 1 at the throat');
for (const M of [0.3, 2, 3.5]) assert(Math.abs(N.machFromArea(N.areaRatio(M), M > 1) - M) < 1e-6, `round-trip M=${M}`);
assert(N.solve(80, 0).regime === 'Separated', 'big bell at sea level separates');
assert(N.solve(16, 60).regime === 'Under-expanded', 'small bell high up is under-expanded');
assert(N.solve(80, 60).cf > N.solve(80, 0).cf, 'thrust coefficient rises with altitude');
console.log('nozzle checks passed');
