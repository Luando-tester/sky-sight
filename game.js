'use strict';
const L = window.SkyLogic;
const $ = id => document.getElementById(id);
const board = $('board'), overlay = $('overlay');
const params = new URLSearchParams(location.search);
const FLICK = L.parseSeconds(params.get('flick'), L.FLICK_SECONDS), RECALL = L.parseSeconds(params.get('recall'), L.RECALL_SECONDS);
let state, tickTimer, resetTimer, decoyTimer, roundToken = 0;

function fresh() { return { phase: 'attract', score: 0, hits: 0, attempts: 0, reactions: [], streak: 0, difficulty: 0, target: null, spawnedAt: 0, markers: [], recallRound: 0, timeLeft: FLICK + RECALL, saved: false, guessesLeft: 0, phaseLabel: '', deadline: 0 }; }
state = fresh();
const rand = Math.random;

function loadBoard() {
  try {
    const raw = JSON.parse(localStorage.getItem('skySightBoard') || '[]');
    return L.sanitizeBoard ? L.sanitizeBoard(raw) : raw;
  } catch (e) { return []; }
}
function saveBoard(list) {
  try { localStorage.setItem('skySightBoard', JSON.stringify(list)); } catch (e) {}
}
function renderBoard() {
  const list = loadBoard();
  const ul = $('boardList');
  while (ul.firstChild) ul.removeChild(ul.firstChild);
  if (list.length) {
    list.forEach(e => {
      const li = document.createElement('li');
      const b = document.createElement('b'); b.textContent = e.name; li.appendChild(b);
      const t = document.createTextNode(' — ' + e.score + ' pts '); li.appendChild(t);
      const sm = document.createElement('small'); sm.textContent = '(' + e.acc + '% acc)'; li.appendChild(sm);
      ul.appendChild(li);
    });
  } else {
    const li = document.createElement('li'); li.textContent = 'No scores yet — be first.'; ul.appendChild(li);
  }
}
function hud() { $('phase').textContent = state.phaseLabel || state.phase.toUpperCase(); $('timer').textContent = Math.max(0, Math.ceil(state.timeLeft)); $('score').textContent = state.score; }
function clearPlay() { clearTimeout(decoyTimer); board.querySelectorAll('.target,.decoy,.marker,.flash').forEach(e => e.remove()); }
function flash(x, y, text, color) {
  const f = document.createElement('div'); f.className = 'flash'; f.textContent = text; f.style.color = color;
  f.style.left = x * 100 + '%'; f.style.top = y * 100 + '%'; board.appendChild(f); setTimeout(() => f.remove(), 720);
}
function start() {
  clearInterval(resetTimer); state = fresh(); state.phase = 'flick'; state.timeLeft = FLICK;
  state.deadline = performance.now() + FLICK * 1000;
  overlay.style.display = 'none'; $('startBtn').blur(); $('result').hidden = true; clearPlay(); spawn(); hud();
  clearInterval(tickTimer);
  tickTimer = setInterval(() => {
    state.timeLeft = L.remainingSeconds(state.deadline, performance.now());
    if (state.timeLeft <= 0) { state.phase === 'flick' ? startRecall() : finish(); }
    hud();
  }, 100);
}
function spawn() {
  clearTimeout(decoyTimer);
  board.querySelectorAll('.target,.decoy').forEach(e => e.remove()); // keep .flash feedback visible
  const t = L.spawnTarget(rand, state.difficulty); state.target = t; state.spawnedAt = performance.now();
  const el = document.createElement('button');
  const size = Math.max(34, t.r * board.clientWidth * 2);
  el.className = t.decoy ? 'decoy' : 'target'; el.tabIndex = -1; el.textContent = t.decoy ? '✕' : '';
  el.style.left = L.clampCenter(t.x * board.clientWidth, size, board.clientWidth) + 'px';
  el.style.top = L.clampCenter(t.y * board.clientHeight, size, board.clientHeight) + 'px';
  el.style.width = el.style.height = size + 'px';
  el.setAttribute('aria-label', t.decoy ? 'decoy, do not tap' : 'target');
  // pointerdown (like miss/recall guesses), not click: reaction is measured at
  // press, and a press-drag-release can't count a miss AND a hit.
  el.onpointerdown = ev => { if (ev.button > 0) return; ev.stopPropagation(); el.blur(); hitTarget(t); };
  el.onclick = ev => { ev.stopPropagation(); el.blur(); hitTarget(t); }; // keyboard/programmatic; stale guard in hitTarget
  board.appendChild(el);
  if (t.decoy) decoyTimer = setTimeout(() => {
    if (state.phase === 'flick' && state.target === t && L.decoyExpired(state.spawnedAt, performance.now())) spawn();
  }, L.DECOY_LIFETIME_MS);
}
function hitTarget(t) {
  if (state.phase !== 'flick' || t !== state.target) return; // stale element / double-fire
  state.attempts++;
  if (t.decoy) { state.score = Math.max(0, state.score + L.DECOY_PENALTY); state.streak = 0; flash(t.x, t.y, L.DECOY_PENALTY, '#fbbf24'); }
  else {
    const ms = performance.now() - state.spawnedAt; state.reactions.push(ms); state.hits++; state.streak++;
    const pts = L.flickPoints(ms, state.streak); state.score += pts;
    if (L.shouldRaiseDifficulty(state.hits)) state.difficulty++;
    flash(t.x, t.y, '+' + pts, '#7CFC9A');
  }
  hud(); spawn();
}
board.addEventListener('pointerdown', ev => {
  if (ev.button > 0) return; // right/middle click is not a guess
  if (state.phase === 'flick' && !ev.target.closest('.target,.decoy')) {
    state.attempts++; state.streak = 0; state.score = Math.max(0, state.score + L.MISS_PENALTY);
    const r = board.getBoundingClientRect();
    flash((ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height, L.MISS_PENALTY, '#f87171');
    hud();
  } else if (state.phase === 'recall-guess') {
    const r = board.getBoundingClientRect();
    guess((ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height);
  }
});
function startRecall() {
  state.phase = 'recall'; state.timeLeft = RECALL; state.deadline = performance.now() + RECALL * 1000; clearPlay(); hud(); recallRound();
}
function recallRound() {
  if (state.phase !== 'recall' && state.phase !== 'recall-guess') return;
  state.phase = 'recall'; state.recallRound++;
  const token = ++roundToken;
  const count = Math.min(3 + Math.floor(state.recallRound / 2), 5);
  state.markers = L.recallMarkers(rand, count); clearPlay();
  state.guessesLeft = L.recallGuessBudget(state.markers.length);
  state.phaseLabel = 'MEMORISE ' + state.markers.length + ' SPOTS!';
  state.markers.forEach((m, i) => {
    const el = document.createElement('div'); el.className = 'marker'; el.textContent = i + 1;
    el.style.left = m.x * 100 + '%'; el.style.top = m.y * 100 + '%'; board.appendChild(el);
  });
  setTimeout(() => {
    if (token !== roundToken || state.phase !== 'recall') return;
    clearPlay(); state.phase = 'recall-guess'; state.phaseLabel = 'WHERE? ' + state.markers.length + ' spots · ' + state.guessesLeft + ' guesses';
  }, 3000);
}
function guess(x, y) {
  if (state.phase !== 'recall-guess' || state.guessesLeft <= 0 || !state.markers.length) return;
  state.guessesLeft--; state.attempts++;
  const near = L.nearestMarker(state.markers, x, y);
  const pts = near ? L.recallPoints(near.distance, 0.09) : 0;
  if (pts > 0) {
    const m = state.markers[near.index]; m.found = true; state.hits++; state.score += pts;
    const el = document.createElement('div'); el.className = 'marker found'; el.textContent = '✓';
    el.style.left = m.x * 100 + '%'; el.style.top = m.y * 100 + '%'; board.appendChild(el);
    flash(x, y, L.recallLabel(pts) + ' +' + pts, '#7CFC9A');
  } else { state.score = Math.max(0, state.score + L.RECALL_MISS_PENALTY); flash(x, y, 'MISS ' + L.RECALL_MISS_PENALTY, '#f87171'); }
  const left = state.markers.filter(m => !m.found).length;
  state.phaseLabel = 'WHERE? ' + left + ' spots · ' + state.guessesLeft + ' guesses';
  if (left === 0 || state.guessesLeft <= 0) {
    state.phase = 'recall'; const token = roundToken;
    state.phaseLabel = left === 0 ? 'ALL FOUND!' : 'OUT OF GUESSES';
    if (left > 0) state.markers.filter(m => !m.found).forEach(m => { const el = document.createElement('div'); el.className = 'marker missed'; el.textContent = '✕'; el.style.left = m.x * 100 + '%'; el.style.top = m.y * 100 + '%'; board.appendChild(el); });
    setTimeout(() => { if (token === roundToken) recallRound(); }, left === 0 ? 600 : 1000);
  }
  hud();
}
function finish() {
  roundToken++; clearInterval(tickTimer); state.phase = 'done'; state.phaseLabel = ''; clearPlay(); hud();
  const acc = L.accuracy(state.hits, state.attempts);
  $('rank').textContent = `${state.score} pts — ${L.boothRank(state.score)}`;
  $('stats').textContent = `Accuracy ${acc}% · avg flick reaction ${L.avg(state.reactions)}ms · ${state.hits} hits`;
  $('saveBtn').textContent='Save score'; $('initials').value='AAA'; $('result').hidden = false; $('initials').focus(); $('initials').select();
  let n = 10; $('resetIn').textContent = n;
  clearInterval(resetTimer);
  resetTimer = setInterval(() => { $('resetIn').textContent = --n; if (n <= 0) reset(); }, 1000);
}
function reset() {
  roundToken++; clearInterval(resetTimer); clearInterval(tickTimer); state = fresh(); clearPlay();
  $('result').hidden = true; overlay.style.display = 'flex';
  $('ovTitle').textContent = 'Think you have pro reflexes?'; hud(); renderBoard();
}
$('saveBtn').onclick = () => {
  if (state.saved) return; state.saved = true;
  const list = loadBoard();
  saveBoard(L.addLeaderboard(list,
    { name: $('initials').value, score: state.score, acc: L.accuracy(state.hits, state.attempts), date: new Date().toISOString().slice(0, 10) }));
  renderBoard(); $('saveBtn').textContent = 'Saved ✓';
};
$('startBtn').onclick = start;
document.addEventListener('keydown', e => { if (e.code === 'Space' && (state.phase === 'attract' || state.phase === 'done')) { const tg = e.target; if (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.isContentEditable) return; e.preventDefault(); start(); } });
renderBoard(); hud();
