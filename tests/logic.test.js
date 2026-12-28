const test = require("node:test"), assert = require("node:assert");
const L = require("../logic.js");

test("flick points reward speed + streak", () => {
  assert.ok(L.flickPoints(200, 0) > L.flickPoints(900, 0));
  assert.ok(L.flickPoints(400, 5) > L.flickPoints(400, 0));
  assert.strictEqual(L.flickPoints(-1, 0), 0);
});

test("decoy/miss penalties", () => {
  assert.ok(L.DECOY_PENALTY < L.MISS_PENALTY && L.MISS_PENALTY < 0);
});

test("recall points: centre > edge > outside", () => {
  assert.ok(L.recallPoints(0, 0.09) > L.recallPoints(0.08, 0.09));
  assert.strictEqual(L.recallPoints(0.2, 0.09), 0);
});

test("nearest marker skips found", () => {
  const m = [{ x: 0.5, y: 0.5, found: true }, { x: 0.2, y: 0.2, found: false }];
  assert.strictEqual(L.nearestMarker(m, 0.5, 0.5).index, 1);
});

test("leaderboard sorts, caps, sanitises tag", () => {
  let b = [];
  for (let i = 0; i < 12; i++) b = L.addLeaderboard(b, { name: "a!b2", score: i * 100 });
  assert.strictEqual(b.length, 10);
  assert.strictEqual(b[0].score, 1100);
  assert.strictEqual(b[0].name, "AB2");
});

test("spawn stays in bounds, decoy rate bounded", () => {
  const r = L.rng(42); let decoys = 0;
  for (let i = 0; i < 1000; i++) {
    const t = L.spawnTarget(r, 3);
    assert.ok(t.x > 0 && t.x < 1 && t.y > 0 && t.y < 1 && t.r >= 0.028);
    if (t.decoy) decoys++;
  }
  assert.ok(decoys > 50 && decoys < 400);
});

test("recall markers separated + count", () => {
  const pts = L.recallMarkers(L.rng(7), 5);
  assert.strictEqual(pts.length, 5);
  for (let i = 0; i < pts.length; i++)
    for (let j = i + 1; j < pts.length; j++)
      assert.ok(Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y) > 0.18);
});

test("rank/accuracy/avg", () => {
  assert.match(L.boothRank(5000), /^S/);
  assert.match(L.boothRank(0), /^D/);
  assert.strictEqual(L.accuracy(3, 4), 75);
  assert.strictEqual(L.accuracy(0, 0), 0);
  assert.strictEqual(L.avg([100, 300]), 200);
});

test("session is 90 seconds", () => assert.strictEqual(L.FLICK_SECONDS + L.RECALL_SECONDS, 90));
// recallMarkers: exactly count for 3,4,5 over 200 seeds
test('recallMarkers: always exactly count across 200 seeds x counts 3,4,5', () => {
  for (let seed = 0; seed < 200; seed++) {
    for (const count of [3, 4, 5]) {
      const pts = L.recallMarkers(L.rng(seed), count);
      assert.strictEqual(pts.length, count, `seed=${seed} count=${count} got ${pts.length}`);
    }
  }
});

// recallLabel thresholds
test('recallLabel boundaries', () => {
  assert.strictEqual(L.recallLabel(200), 'PERFECT');
  assert.strictEqual(L.recallLabel(170), 'PERFECT');
  assert.strictEqual(L.recallLabel(169), 'GOOD');
  assert.strictEqual(L.recallLabel(120), 'GOOD');
  assert.strictEqual(L.recallLabel(119), 'CLOSE');
  assert.strictEqual(L.recallLabel(1),   'CLOSE');
  assert.strictEqual(L.recallLabel(0),   'MISS');
  assert.strictEqual(L.recallLabel(-5),  'MISS');
});

test('RECALL_MISS_PENALTY is -25', () => {
  assert.strictEqual(L.RECALL_MISS_PENALTY, -25);
});

test('recallGuessBudget = count + 2', () => {
  assert.strictEqual(L.recallGuessBudget(3), 5);
  assert.strictEqual(L.recallGuessBudget(4), 6);
  assert.strictEqual(L.recallGuessBudget(5), 7);
});
test('parseSeconds clamps to [5,120] and falls back', () => {
  assert.strictEqual(L.parseSeconds(30, 10), 30);
  assert.strictEqual(L.parseSeconds(0, 10), 5);
  assert.strictEqual(L.parseSeconds(200, 10), 120);
  assert.strictEqual(L.parseSeconds(5, 10), 5);
  assert.strictEqual(L.parseSeconds(120, 10), 120);
  assert.strictEqual(L.parseSeconds('60', 10), 60);
  assert.strictEqual(L.parseSeconds(NaN, 10), 10);
  assert.strictEqual(L.parseSeconds(Infinity, 10), 10);
  assert.strictEqual(L.parseSeconds('abc', 99), 99);
  assert.strictEqual(L.parseSeconds(undefined, 15), 15);
  assert.strictEqual(L.parseSeconds(null, 45), 45);
  assert.strictEqual(L.parseSeconds('', 45), 45);
});

test('sanitizeBoard: non-array returns []', () => {
  assert.deepStrictEqual(L.sanitizeBoard(null, 10), []);
  assert.deepStrictEqual(L.sanitizeBoard(42, 10), []);
  assert.deepStrictEqual(L.sanitizeBoard('str', 10), []);
  assert.deepStrictEqual(L.sanitizeBoard(undefined, 10), []);
});

test('sanitizeBoard: sorts desc caps acc score', () => {
  const raw = Array.from({ length: 15 }, (_, i) => ({ name: 'AAA', score: i * 50, acc: 50 }));
  const b = L.sanitizeBoard(raw, 10);
  assert.strictEqual(b.length, 10);
  assert.strictEqual(b[0].score, 700);
  for (const e of b) { assert.ok(e.score >= 0); assert.ok(e.acc >= 0 && e.acc <= 100); }
});
test('sanitizeBoard: negative score clamped to 0', () => {
  const b = L.sanitizeBoard([{ name: 'ABC', score: -50, acc: 50 }], 10);
  assert.strictEqual(b[0].score, 0);
});
test('sanitizeBoard: acc clamped to 100', () => {
  const b = L.sanitizeBoard([{ name: 'ABC', score: 100, acc: 150 }], 10);
  assert.strictEqual(b[0].acc, 100);
});
test('sanitizeBoard: name 0 becomes "0"', () => {
  const b = L.sanitizeBoard([{ name: 0, score: 100, acc: 50 }], 10);
  assert.strictEqual(b[0].name, '0');
});
test('addLeaderboard: name 0 -> "0"', () => {
  const b = L.addLeaderboard([], { name: 0, score: 100, acc: 50 });
  assert.strictEqual(b[0].name, '0');
});

// accuracy clamp: hits > attempts still max 100
test('accuracy clamps hits > attempts to 100', () => {
  assert.strictEqual(L.accuracy(10, 5), 100);
  assert.strictEqual(L.accuracy(5, 5), 100);
  assert.strictEqual(L.accuracy(3, 10), 30);
});

// shouldRaiseDifficulty
test('shouldRaiseDifficulty: positive multiples of 6 only', () => {
  assert.strictEqual(L.shouldRaiseDifficulty(0), false);
  assert.strictEqual(L.shouldRaiseDifficulty(6), true);
  assert.strictEqual(L.shouldRaiseDifficulty(12), true);
  assert.strictEqual(L.shouldRaiseDifficulty(5), false);
  assert.strictEqual(L.shouldRaiseDifficulty(7), false);
  assert.strictEqual(L.shouldRaiseDifficulty(-6), false);
});

// boothRank exact boundaries
test('boothRank exact boundaries', () => {
  assert.match(L.boothRank(1199), /^D/);
  assert.match(L.boothRank(1200), /^C/);
  assert.match(L.boothRank(2199), /^C/);
  assert.match(L.boothRank(2200), /^B/);
  assert.match(L.boothRank(3199), /^B/);
  assert.match(L.boothRank(3200), /^A/);
  assert.match(L.boothRank(4199), /^A/);
  assert.match(L.boothRank(4200), /^S/);
});

// flickPoints exact tier boundaries
test('flickPoints tier boundaries', () => {
  assert.strictEqual(L.flickPoints(250, 0), 150);
  assert.strictEqual(L.flickPoints(251, 0), 120);
  assert.strictEqual(L.flickPoints(450, 0), 120);
  assert.strictEqual(L.flickPoints(451, 0), 90);
  assert.strictEqual(L.flickPoints(700, 0), 90);
  assert.strictEqual(L.flickPoints(701, 0), 60);
  assert.strictEqual(L.flickPoints(1000, 0), 60);
  assert.strictEqual(L.flickPoints(1001, 0), 30);
});

// recallPoints at distance 0 and exactly at radius
test('recallPoints at 0 and radius boundary', () => {
  assert.strictEqual(L.recallPoints(0, 0.1), 200);
  assert.strictEqual(L.recallPoints(0.1, 0.1), 60);
  assert.strictEqual(L.recallPoints(0.11, 0.1), 0);
});

// nearestMarker with all found returns null
test('nearestMarker all found returns null', () => {
  const m = [{ x: 0.5, y: 0.5, found: true }, { x: 0.2, y: 0.2, found: true }];
  assert.strictEqual(L.nearestMarker(m, 0.5, 0.5), null);
});
test('nearestMarker empty list returns null', () => {
  assert.strictEqual(L.nearestMarker([], 0.5, 0.5), null);
});

// leaderboard duplicate scores kept, all names valid
test('leaderboard duplicate scores all retained within cap', () => {
  const b = L.addLeaderboard(
    L.addLeaderboard(L.addLeaderboard([], { name: 'AAA', score: 500 }), { name: 'BBB', score: 500 }),
    { name: 'CCC', score: 500 }
  );
  assert.strictEqual(b.length, 3);
  assert.ok(b.every(e => e.score === 500));
});
test('leaderboard empty name falls back to AAA', () => {
  const b = L.addLeaderboard([], { name: '', score: 100 });
  assert.strictEqual(b[0].name, 'AAA');
});
test('leaderboard null name falls back to AAA', () => {
  const b = L.addLeaderboard([], { name: null, score: 100 });
  assert.strictEqual(b[0].name, 'AAA');
});
test('leaderboard undefined name falls back to AAA', () => {
  const b = L.addLeaderboard([], { name: undefined, score: 100 });
  assert.strictEqual(b[0].name, 'AAA');
});
test('leaderboard !!! name sanitises to empty then AAA', () => {
  const b = L.addLeaderboard([], { name: '!!!', score: 100 });
  assert.strictEqual(b[0].name, 'AAA');
});

// --- 28/12 round: provable-bug regressions ---
test('decoy expires on its own (not forced tap/stall)', () => {
  assert.strictEqual(L.DECOY_LIFETIME_MS, 900);
  assert.strictEqual(L.decoyExpired(1000, 1899), false);
  assert.strictEqual(L.decoyExpired(1000, 1900), true);
  assert.strictEqual(L.decoyExpired(NaN, 5000), false);
});
test('remainingSeconds is deadline-based and clamped', () => {
  assert.strictEqual(L.remainingSeconds(46000, 1000), 45);
  assert.strictEqual(L.remainingSeconds(1000, 46000), 0);
  assert.strictEqual(L.remainingSeconds(NaN, 0), 0);
});
test('clampCenter keeps whole target inside board', () => {
  // desktop 900x562, size 99, spawn centre y=45 would clip 4.5px
  assert.strictEqual(L.clampCenter(45, 99, 562.5), 49.5);
  assert.strictEqual(L.clampCenter(9999, 99, 900), 850.5);
  assert.strictEqual(L.clampCenter(450, 99, 900), 450);
  assert.strictEqual(L.clampCenter(10, 200, 100), 50);
});
test('flickPoints rejects NaN / negative streak', () => {
  assert.strictEqual(L.flickPoints(NaN, 0), 0);
  assert.strictEqual(L.flickPoints(Infinity, 0), 0);
  assert.strictEqual(L.flickPoints(200, -5), 150);
});
test('recallPoints never exceeds max / NaN on bad radius', () => {
  assert.strictEqual(L.recallPoints(-0.05, 0.09), 200);
  assert.strictEqual(L.recallPoints(0, 0), 0);
  assert.strictEqual(L.recallPoints(0.01, -0.09), 0);
  assert.strictEqual(L.recallPoints(NaN, 0.09), 0);
});
test('accuracy/avg reject negative and non-finite', () => {
  assert.strictEqual(L.accuracy(-1, 4), 0);
  assert.strictEqual(L.accuracy(3, -4), 0);
  assert.strictEqual(L.avg([100, NaN, 300]), 200);
  assert.strictEqual(L.avg(null), 0);
});
test('leaderboard hostile inputs do not throw or drop entries', () => {
  assert.strictEqual(L.sanitizeBoard([{name:'AAA',score:3},{name:'BBB',score:2}], -1).length, 2);
  assert.strictEqual(L.addLeaderboard([], null)[0].name, 'AAA');
  assert.strictEqual(L.addLeaderboard('nope', {name:'ZZZ', score:'500'})[0].score, 500);
});
test('parseSeconds whitespace falls back', () => {
  assert.strictEqual(L.parseSeconds('  ', 45), 45);
});
