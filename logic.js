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

  // Recall: click within radius r (fraction of board) of a hidden marker.
  function recallPoints(distance, radius) {
    if (distance > radius) return 0;
    const t = 1 - distance / radius; // 1 = dead centre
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
  function accuracy(hits, attempts) { return attempts ? Math.round(1000 * hits / attempts) / 10 : 0; }
  function avg(list) { return list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : 0; }

  function addLeaderboard(board, entry, cap) {
    const clean = {
      name: String(entry.name || 'AAA').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3) || 'AAA',
      score: Math.max(0, Math.round(entry.score || 0)),
      acc: entry.acc || 0, date: entry.date || ''
    };
    return [...(board || []), clean].sort((a, b) => b.score - a.score).slice(0, cap || 10);
  }
  // Deterministic RNG for tests / seeded demo.
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function spawnTarget(rand, difficulty) {
    const margin = 0.08;
    return {
      x: margin + rand() * (1 - 2 * margin),
      y: margin + rand() * (1 - 2 * margin),
      r: Math.max(0.028, 0.055 - difficulty * 0.004),
      decoy: rand() < Math.min(0.12 + difficulty * 0.02, 0.3)
    };
  }
  function recallMarkers(rand, count) {
    const pts = []; let guard = 0;
    while (pts.length < count && guard++ < 500) {
      const p = { x: 0.1 + rand() * 0.8, y: 0.12 + rand() * 0.76, found: false };
      if (pts.every(q => Math.hypot(q.x - p.x, q.y - p.y) > 0.18)) pts.push(p);
    }
    return pts;
  }
  return { FLICK_SECONDS, RECALL_SECONDS, flickPoints, DECOY_PENALTY, MISS_PENALTY, recallPoints, nearestMarker, boothRank, accuracy, avg, addLeaderboard, rng, spawnTarget, recallMarkers };
});
