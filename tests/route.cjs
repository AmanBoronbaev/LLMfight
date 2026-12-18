'use strict';

const assert = require('node:assert/strict');
global.window = {};
require('../src/travel.js');
const route = window.makeRoute();

assert.equal(route.stations.length, 7);
assert.equal(route.span, 291);
assert.equal(route.profile.length, 161);

for (let i = 0; i <= 1000; i++) {
  const z = 9 + 291 * i / 1000;
  const p = route.atZ(z);
  const q = route.atDistance(p.s);
  assert.ok(Math.abs(q.z - z) < 1e-9, `z inverse at ${i}`);
  assert.ok(Math.abs(q.y - p.y) < 1e-9, `y inverse at ${i}`);
  assert.ok(Math.abs(route.distAtZ(q.z) - p.s) < 1e-8, `s inverse at ${i}`);
}

let independentLength = 0;
for (let i = 0; i < route.stations.length - 1; i++) {
  const a = route.stations[i];
  const b = route.stations[i + 1];
  const dz = b.z - a.z;
  const slope = (b.y - a.y) / dz;
  const sag = i >= 1 && i <= 4 ? 0.033 * dz : 0;
  const n = 20000;
  const h = dz / n;
  const derivative = x => slope - 4 * sag / dz + 8 * sag * x / (dz * dz);
  let sum = Math.hypot(1, derivative(0)) + Math.hypot(1, derivative(dz));
  for (let j = 1; j < n; j++) {
    sum += (j % 2 ? 4 : 2) * Math.hypot(1, derivative(j * h));
  }
  independentLength += sum * h / 3;
}
assert.ok(Math.abs(route.total - independentLength) < 1e-8, 'independent arc length');

for (let i = 1; i < route.profile.length; i++) {
  const ds = route.profile[i].s - route.profile[i - 1].s;
  assert.ok(Math.abs(ds - route.total / 160) < 1e-9, 'uniform profile');
}
assert.equal(route.atZ(-100).z, 9);
assert.equal(route.atZ(1000).z, 300);
assert.equal(route.atDistance(-1).s, 0);
assert.equal(route.atDistance(route.total + 1).s, route.total);

console.log(`OK: total=${route.total.toFixed(9)} m, 1001 inverse points, independent length, profile/clamps`);
