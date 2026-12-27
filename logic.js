// Sky Sight pure game logic — shared by browser UI and Node tests.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SkyLogic = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const FLICK_SECONDS = 45, RECALL_SECONDS = 45;

  function flickPoints(reactionMs, streak) {
    if (reactionMs < 0) return 0;
    const base = reactionMs <= 250 ? 150 : reactionMs <= 450 ? 120 : reactionMs <= 700 ? 90 : reactionMs <= 1000 ? 60 : 30;
    return base + Math.min(streak || 0, 10) * 5;
  }
  const DECOY_PENALTY = -75, MISS_PENALTY = -15;

  function recallPoints(distance, radius) {
    if (distance > radius) return 0;
    const t = 1 - distance / radius;
    return Math.round(60 + 140 * t);
  }

  function nearestMarker(markers, x, y) {
    let best = null;
    markers.forEach((m, i) => {
      if (m.found) return;
      const d = Math.hypot(m.x - x, m.y - y);
      if (!best || d < best.distance) best = { index: i, distance: d };
    });
    return best;
  }

  function boothRank(score) {
    if (score >= 4200) return 'S — Pro reflexes';
    if (score >= 3200) return 'A — Booth shark';
    if (score >= 2200) return 'B — Sharp';
    if (score >= 1200) return 'C — Warming up';
    return 'D — First queue run';
  }

  // accuracy: clamp hits <= attempts, result max 100
  function accuracy(hits, attempts) {
    if (!attempts) return 0;
    const h = Math.min(hits, attempts);
    return Math.min(100, Math.round(1000 * h / attempts) / 10);
  }

  function avg(list) {
    return list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : 0;
  }

  // sanitizeName: ?? means 0 -> '0'; strips non-alphanumeric; fallback 'AAA'.
  function sanitizeName(raw) {
    if (raw === null || raw === undefined) return 'AAA';
    const s = String(raw).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3);
    return s || 'AAA';
  }

  // sanitizeBoard: coerce raw into a valid sorted capped leaderboard array.
  function sanitizeBoard(raw, cap) {
    if (!Array.isArray(raw)) return [];
    const limit = cap || 10;
    return raw
      .map(e => {
        if (!e || typeof e !== 'object') return null;
        const name = sanitizeName(e.name ?? undefined);
        const score = Math.max(0, Math.round(Number(e.score) || 0));
        const acc = Math.max(0, Math.min(100, Math.round(Number(e.acc) || 0)));
        const date = e.date || '';
        return { name, score, acc, date };
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }

  function addLeaderboard(board, entry, cap) {
    const clean = {
      name: sanitizeName(entry.name ?? undefined),
      score: Math.max(0, Math.round(entry.score || 0)),
      acc: entry.acc || 0,
      date: entry.date || ''
    };
    return sanitizeBoard([...(board || []), clean], cap || 10);
  }

  // Recall label thresholds
  function recallLabel(pts) {
    if (pts >= 170) return 'PERFECT';
    if (pts >= 120) return 'GOOD';
    if (pts > 0)    return 'CLOSE';
    return 'MISS';
  }

  const RECALL_MISS_PENALTY = -25;

  function recallGuessBudget(count) {
    return count + 2;
  }

  // parseSeconds: parse value, clamp to [5,120]; return fallback if not finite or absent.
  function parseSeconds(value, fallback) {
    if (value === null || value === undefined || value === '') return fallback;
    const n = Number(value);
    if (!isFinite(n)) return fallback;
    return Math.max(5, Math.min(120, n));
  }

  // shouldRaiseDifficulty: raise when hits is a positive multiple of 6.
  function shouldRaiseDifficulty(hits) {
    return hits > 0 && hits % 6 === 0;
  }

  // Deterministic RNG for tests / seeded demo.
  function rng(seed) {
    let s = seed >>> 0 || 1;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  function spawnTarget(rand, difficulty) {
    const margin = 0.08;
    return {
      x: margin + rand() * (1 - 2 * margin),
      y: margin + rand() * (1 - 2 * margin),
      r: Math.max(0.028, 0.055 - difficulty * 0.004),
      decoy: rand() < Math.min(0.12 + difficulty * 0.02, 0.3)
    };
  }

  // recallMarkers: always produces exactly `count` markers (3-5).
  // Progressively relaxes the minimum separation until all fit,
  // then falls back to a deterministic grid if needed.
  function recallMarkers(rand, count) {
    const minSep = [0, 0, 0, 0.18, 0.18, 0.18]; // indexed by count (3,4,5)
    const sep = minSep[count] !== undefined ? minSep[count] : 0.12;

    // Attempt with progressive relaxation: try sep, then sep*0.75, then sep*0.5, then 0.
    const thresholds = [sep, sep * 0.75, sep * 0.5, 0];
    for (const threshold of thresholds) {
      const pts = [];
      let guard = 0;
      // Re-seed attempt using a fresh sequence of rand draws scoped to this threshold
      // We must consume rand() identically for reproducibility — restart inner loop only.
      // Because we can't rewind rand, we try once per threshold with up to 2000 attempts.
      const attempts = threshold > 0 ? 2000 : count;
      let i = 0;
      while (pts.length < count && i++ < attempts) {
        if (threshold === 0) {
          // Deterministic grid fallback: evenly space across the board
          pts.length = 0;
          const cols = Math.ceil(Math.sqrt(count));
          for (let k = 0; k < count; k++) {
            const col = k % cols;
            const row = Math.floor(k / cols);
            const totalRows = Math.ceil(count / cols);
            pts.push({
              x: 0.15 + col * (0.70 / Math.max(cols - 1, 1)),
              y: 0.15 + row * (0.70 / Math.max(totalRows - 1, 1)),
              found: false
            });
          }
          break;
        }
        const p = { x: 0.1 + rand() * 0.8, y: 0.12 + rand() * 0.76, found: false };
        if (pts.every(q => Math.hypot(q.x - p.x, q.y - p.y) > threshold)) {
          pts.push(p);
        }
      }
      if (pts.length === count) return pts;
    }

    // Should never reach here, but guarantee count items
    const pts = [];
    for (let k = 0; k < count; k++) {
      pts.push({ x: 0.1 + k * 0.2, y: 0.5, found: false });
    }
    return pts;
  }

  return {
    FLICK_SECONDS, RECALL_SECONDS,
    flickPoints, DECOY_PENALTY, MISS_PENALTY,
    recallPoints, nearestMarker,
    boothRank, accuracy, avg,
    sanitizeBoard, addLeaderboard,
    recallLabel, RECALL_MISS_PENALTY, recallGuessBudget,
    parseSeconds, shouldRaiseDifficulty,
    rng, spawnTarget, recallMarkers
  };
});
