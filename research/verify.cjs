/* Check the archived run without a renderer or any third-party packages. */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { createHash } = require('node:crypto');
const { join } = require('node:path');
const bytes = path => readFileSync(join(__dirname, path));
const text = path => bytes(path).toString('utf8');
const read = path => JSON.parse(text(path));
const sha = path => createHash('sha256').update(bytes(path)).digest('hex');
const report = read('results.json');
const order = read('order.json');
const criteria = read('criteria.json');
const gallery = JSON.parse(text('index.html').split('id="data">')[1].split('</script>')[0]);
const ranges = Object.values(criteria);
const allScreens = [
  'hero', 's1', 's2', 's3', 's4', 's5', 'joint', 'night',
  'walk0', 'walk5', 'walk1', 'mobile', 'mobilewalk'
];

assert.equal(report.taskSHA256, sha('prompt.txt'));
assert.equal(gallery.prompt, text('prompt.txt'));
assert.deepEqual(gallery.sources, report.sources);
assert.deepEqual(gallery.criteria, criteria);
assert.deepEqual(report.criteria, criteria);
assert.deepEqual(gallery.hangers, read('experts/neon/hangers.json'));
assert.equal(gallery.sheet, 'data:image/svg+xml;base64,' + bytes('experts/sol/sheet.svg').toString('base64'));
assert.equal(new Set(order).size, 22);
assert.deepEqual(gallery.entries.map(e => e.id), order);
assert.equal(report.evaluated.length, order.length);
assert.equal(new Set(report.evaluated.map(r => r.folder)).size, order.length);

let matched = 0;
for (const record of report.evaluated) {
  const id = record.folder;
  assert.match(id, /^(0[1-9]|1[0-9]|2[0-2])$/);
  const variant = order.indexOf(id);
  assert.equal(record.variant, String(variant + 1).padStart(2, '0'));
  const scene = gallery.entries[variant];
  assert.equal(scene.name, record.model);
  assert.equal(scene.effort, record.effort);
  assert.equal(scene.note, record.comment);
  assert.equal(scene.job, record.suggestedTask);
  assert.deepEqual(scene.s, Object.values(record.scores));
  assert.equal(scene.s.length, ranges.length);
  scene.s.forEach((value, j) => assert.ok(Number.isInteger(value) && value >= 0 && value <= ranges[j]));
  assert.equal(scene.s.reduce((a, b) => a + b, 0), record.score);

  const source = 'entries/' + id + '/index.html';
  assert.equal(sha(source), record.sha256, 'Source hash for ' + id);
  assert.equal(sha('entries/' + id + '/three.js'), '4975d24a4f2ab0841867b9e4615b2f01df531a375b91d1b9ceadfb8c7ae16eeb');
  assert.ok(gallery.lib === text('entries/' + id + '/three.js'), 'Gallery library for ' + id);
  const inlined = text(source).replace('<script src="./three.js"></script>', '<script>@@LIBRARY@@</script>');
  assert.ok(scene.code === inlined, 'Gallery source for ' + id);
  const evidence = 'evidence/' + id + '/';
  const check = read(evidence + 'check.json');
  const embedded = read(evidence + 'embedded.json');
  const route = read(evidence + 'route.json');
  assert.equal(check.sha, record.sha256);
  assert.equal(check.id, id);
  assert.deepEqual(check.errors, []);
  assert.deepEqual(check.network, []);
  assert.deepEqual(embedded.commands, [2, 4]);
  assert.deepEqual(embedded.errors, []);
  assert.equal(route.route.length, 9);
  assert.deepEqual(route.stages.map(s => s.stage), [5, 4, 3, 2, 1, 2, 3, 4, 5]);
  const sequence = route.stages.map(s => s.count);
  assert.deepEqual(sequence, record.observations.reverseSequence);
  assert.deepEqual(sequence, scene.diag.stages);
  if (new Set(sequence).size === 5 && sequence.every((n, j) => n === sequence[8 - j])) matched++;
  for (const name of allScreens) {
    const jpg = bytes(evidence + name + '.jpg');
    assert.equal(jpg.readUInt16BE(0), 0xffd8);
    assert.equal(jpg.readUInt16BE(jpg.length - 2), 0xffd9);
  }
}
assert.equal(matched, 20);
console.log('Verified %d scenes, %d JPEGs and %d matching stage sequences.',
  order.length, allScreens.length * order.length, matched);
