# Sky Sight — Flick & Recall

A 90-second event-booth mini game that tests two real pro-player skills:
**flick aim** and **utility-position recall**. Built for the Cloud9 x JetBrains
hackathon, Category 3 — Event Mini Game. All assets original.

**Play:** https://luando-tester.github.io/sky-sight/ (works fully offline after load)

## How a booth run works (no tutorial needed)
1. **Flick (45s)** — round targets appear; tap them as fast as you can.
   Faster reactions + streaks score more. `✕` decoys (shape-coded, not just
   colour — colour-blind friendly) cost 75 pts if tapped, but vanish after
   ~0.9s if ignored; empty taps cost 15.
2. **Recall (45s)** — an abstract map shows 3–5 utility spots for 3 seconds,
   then hides them. Tap where they were; closer = more points (PERFECT/GOOD/CLOSE). You get spots+2 guesses per round — a miss costs 25 pts, and unfound spots are revealed, so spam-tapping does not work. Rounds repeat
   with more spots until time runs out.
3. **Score screen** — points, accuracy, average flick reaction, Booth rank
   (S/A/B/C/D), 3-letter tag entry, **local offline leaderboard** (localStorage,
   top 10), then **auto-reset to attract mode after 10s** for the next player.

Mouse, touch and keyboard (Space to start). Zero dependencies, no build step,
no network calls — booth Wi-Fi can be down and the game still runs all day.

## Run / test
```bash
# play locally
python3 -m http.server 8000   # then open http://localhost:8000
# shorter demo rounds: ?flick=10&recall=10
# tests (Node 18+)
node --test tests/logic.test.js
```

## Architecture
- `logic.js` — pure scoring/spawn/leaderboard logic, shared by UI and tests
  (UMD, no DOM). Reaction-time scoring tiers, decoy/miss penalties,
  distance-based recall scoring, separated marker placement, seeded RNG.
- `game.js` — booth state machine: attract → flick → recall → score → auto-reset.
- `index.html` / `style.css` — single screen, large tap targets, high contrast.

## Tooling (honest status)
Core built 21/12/2026 with AI assistance (see `AI_SHOWCASE.md`).
JetBrains requirement: the entrant's licensed WebStorm/Junie session and the
genuine `.idea`/`.junie` project files are added by the entrant before
submission — they are intentionally **not** fabricated in this repo history.

## License
MIT — see `LICENSE`.
