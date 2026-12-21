'use strict';
const L = window.SkyLogic;
const $ = id => document.getElementById(id);
const board = $('board'), overlay = $('overlay');
const params = new URLSearchParams(location.search);
const FLICK = +(params.get('flick') || L.FLICK_SECONDS), RECALL = +(params.get('recall') || L.RECALL_SECONDS);
let state, tickTimer, resetTimer;

function fresh() { return { phase: 'attract', score: 0, hits: 0, attempts: 0, reactions: [], streak: 0, difficulty: 0, target: null, spawnedAt: 0, markers: [], recallRound: 0, timeLeft: FLICK + RECALL, saved: false }; }
state = fresh();
const rand = Math.random;

function renderBoard() {
  const list = JSON.parse(localStorage.getItem('skySightBoard') || '[]');
  $('boardList').innerHTML = list.length ? list.map(e => `<li><b>${e.name}</b> — ${e.score} pts <small>(${e.acc}% acc)</small></li>`).join('') : '<li>No scores yet — be first.</li>';
}
function hud() { $('phase').textContent = state.phase.toUpperCase(); $('timer').textContent = Math.max(0, Math.ceil(state.timeLeft)); $('score').textContent = state.score; }
function clearPlay() { board.querySelectorAll('.target,.decoy,.marker,.flash').forEach(e => e.remove()); }
function flash(x, y, text, color) {
  const f = document.createElement('div'); f.className = 'flash'; f.textContent = text; f.style.color = color;
  f.style.left = x * 100 + '%'; f.style.top = y * 100 + '%'; board.appendChild(f); setTimeout(() => f.remove(), 720);
}
function start() {
  clearTimeout(resetTimer); state = fresh(); state.phase = 'flick'; state.timeLeft = FLICK;
  overlay.style.display = 'none'; $('result').hidden = true; clearPlay(); spawn(); hud();
  clearInterval(tickTimer);
  tickTimer = setInterval(() => {
    state.timeLeft -= 0.1;
    if (state.timeLeft <= 0) { state.phase === 'flick' ? startRecall() : finish(); }
    hud();
  }, 100);
}
function spawn() {
  clearPlay();
  const t = L.spawnTarget(rand, state.difficulty); state.target = t; state.spawnedAt = performance.now();
  const el = document.createElement('button');
  const size = Math.max(34, t.r * board.clientWidth * 2);
  el.className = t.decoy ? 'decoy' : 'target'; el.textContent = t.decoy ? '✕' : '';
  el.style.left = t.x * 100 + '%'; el.style.top = t.y * 100 + '%'; el.style.width = el.style.height = size + 'px';
  el.setAttribute('aria-label', t.decoy ? 'decoy, do not tap' : 'target');
  el.onclick = ev => { ev.stopPropagation(); hitTarget(t); };
  board.appendChild(el);
}
function hitTarget(t) {
  state.attempts++;
  if (t.decoy) { state.score = Math.max(0, state.score + L.DECOY_PENALTY); state.streak = 0; flash(t.x, t.y, L.DECOY_PENALTY, '#fbbf24'); }
  else {
    const ms = performance.now() - state.spawnedAt; state.reactions.push(ms); state.hits++; state.streak++;
    const pts = L.flickPoints(ms, state.streak); state.score += pts;
    if (state.hits % 6 === 0) state.difficulty++;
    flash(t.x, t.y, '+' + pts, '#7CFC9A');
  }
  hud(); spawn();
}
board.addEventListener('pointerdown', ev => {
  if (state.phase === 'flick' && !ev.target.closest('.target,.decoy')) {
    state.attempts++; state.streak = 0; state.score = Math.max(0, state.score + L.MISS_PENALTY); hud();
  } else if (state.phase === 'recall-guess') {
    const r = board.getBoundingClientRect();
    guess((ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height);
  }
});
function startRecall() {
  state.phase = 'recall'; state.timeLeft = RECALL; clearPlay(); hud(); recallRound();
}
function recallRound() {
  if (state.phase !== 'recall' && state.phase !== 'recall-guess') return;
  state.phase = 'recall'; state.recallRound++;
  const count = Math.min(3 + Math.floor(state.recallRound / 2), 5);
  state.markers = L.recallMarkers(rand, count); clearPlay();
  $('phase').textContent = 'MEMORISE!';
  state.markers.forEach((m, i) => {
    const el = document.createElement('div'); el.className = 'marker'; el.textContent = i + 1;
    el.style.left = m.x * 100 + '%'; el.style.top = m.y * 100 + '%'; board.appendChild(el);
  });
  setTimeout(() => {
    if (state.phase !== 'recall') return;
    clearPlay(); state.phase = 'recall-guess'; $('phase').textContent = 'WHERE WERE THEY?';
  }, 3000);
}
function guess(x, y) {
  state.attempts++;
  const near = L.nearestMarker(state.markers, x, y);
  const pts = near ? L.recallPoints(near.distance, 0.09) : 0;
  if (pts > 0) {
    state.markers[near.index].found = true; state.hits++; state.score += pts;
    const m = state.markers[near.index];
    const el = document.createElement('div'); el.className = 'marker found'; el.textContent = '✓';
    el.style.left = m.x * 100 + '%'; el.style.top = m.y * 100 + '%'; board.appendChild(el);
    flash(x, y, '+' + pts, '#7CFC9A');
  } else flash(x, y, 'MISS', '#f87171');
  hud();
  if (state.markers.every(m => m.found)) setTimeout(recallRound, 600);
}
function finish() {
  clearInterval(tickTimer); state.phase = 'done'; clearPlay(); hud();
  const acc = L.accuracy(state.hits, state.attempts);
  $('rank').textContent = `${state.score} pts — ${L.boothRank(state.score)}`;
  $('stats').textContent = `Accuracy ${acc}% · avg flick reaction ${L.avg(state.reactions)}ms · ${state.hits} hits`;
  $('result').hidden = false; $('initials').focus(); $('initials').select();
  let n = 10; $('resetIn').textContent = n;
  clearInterval(resetTimer);
  resetTimer = setInterval(() => { $('resetIn').textContent = --n; if (n <= 0) reset(); }, 1000);
}
function reset() {
  clearInterval(resetTimer); clearInterval(tickTimer); state = fresh(); clearPlay();
  $('result').hidden = true; overlay.style.display = 'flex';
  $('ovTitle').textContent = 'Think you have pro reflexes?'; hud(); renderBoard();
}
$('saveBtn').onclick = () => {
  if (state.saved) return; state.saved = true;
  const list = JSON.parse(localStorage.getItem('skySightBoard') || '[]');
  localStorage.setItem('skySightBoard', JSON.stringify(L.addLeaderboard(list,
    { name: $('initials').value, score: state.score, acc: L.accuracy(state.hits, state.attempts), date: new Date().toISOString().slice(0, 10) })));
  renderBoard(); $('saveBtn').textContent = 'Saved ✓';
};
$('startBtn').onclick = start;
document.addEventListener('keydown', e => { if (e.code === 'Space' && (state.phase === 'attract' || state.phase === 'done')) { e.preventDefault(); start(); } });
renderBoard(); hud();
