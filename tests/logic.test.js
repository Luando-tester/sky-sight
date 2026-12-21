const test = require('node:test'), assert = require('node:assert');
const L = require('../logic.js');

test('flick points reward speed + streak', () => {
  assert.ok(L.flickPoints(200, 0) > L.flickPoints(900, 0));
  assert.ok(L.flickPoints(400, 5) > L.flickPoints(400, 0));
  assert.strictEqual(L.flickPoints(-1, 0), 0);
});
test('decoy/miss penalties', () => { assert.ok(L.DECOY_PENALTY < L.MISS_PENALTY && L.MISS_PENALTY < 0); });
test('recall points: centre > edge > outside', () => {
  assert.ok(L.recallPoints(0, 0.09) > L.recallPoints(0.08, 0.09));
  assert.strictEqual(L.recallPoints(0.2, 0.09), 0);
});
test('nearest marker skips found', () => {
  const m = [{ x: 0.5, y: 0.5, found: true }, { x: 0.2, y: 0.2, found: false }];
  assert.strictEqual(L.nearestMarker(m, 0.5, 0.5).index, 1);
});
test('leaderboard sorts, caps, sanitises tag', () => {
  let b = [];
  for (let i = 0; i < 12; i++) b = L.addLeaderboard(b, { name: 'a!b2', score: i * 100 });
  assert.strictEqual(b.length, 10); assert.strictEqual(b[0].score, 1100); assert.strictEqual(b[0].name, 'AB2');
});
test('spawn stays in bounds, decoy rate bounded', () => {
  const r = L.rng(42); let decoys = 0;
  for (let i = 0; i < 1000; i++) { const t = L.spawnTarget(r, 3); assert.ok(t.x > 0 && t.x < 1 && t.y > 0 && t.y < 1 && t.r >= 0.028); if (t.decoy) decoys++; }
  assert.ok(decoys > 50 && decoys < 400);
});
test('recall markers separated + count', () => {
  const pts = L.recallMarkers(L.rng(7), 5); assert.strictEqual(pts.length, 5);
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++)
    assert.ok(Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y) > 0.18);
});
test('rank/accuracy/avg', () => {
  assert.match(L.boothRank(5000), /^S/); assert.match(L.boothRank(0), /^D/);
  assert.strictEqual(L.accuracy(3, 4), 75); assert.strictEqual(L.accuracy(0, 0), 0); assert.strictEqual(L.avg([100, 300]), 200);
});
test('session is 90 seconds', () => assert.strictEqual(L.FLICK_SECONDS + L.RECALL_SECONDS, 90));
