# Cloud9 x JetBrains — Devpost submission draft (Sky Sight)
Deadline 13/01/2027 02:00 VN · Category 3 Event Mini Game · audit 08/01, submit early ~08/01

## Project name
Sky Sight — Flick & Recall

## Tagline
A 90-second booth game that tests flick aim and utility-position recall — offline, one tap to start, auto-resets for the next player.

## Links
- Play: https://luando-tester.github.io/sky-sight/
- Repo: https://github.com/Luando-tester/sky-sight
- Video (<3 min, public YouTube): TODO — record one full 90s run + leaderboard + reset

## About (draft)
Event booths have a queue problem: games that take minutes to explain lose
the line. Sky Sight is built for the queue. One tap starts a hard-capped
90-second run. Round 1 (Flick) spawns round targets and shape-coded ✕ decoys
— reaction speed and streaks score, decoys and empty taps penalise. Round 2
(Recall) flashes 3–5 utility positions on an abstract map for 3 seconds,
then hides them; tapping closer to the true spot scores more. The score
screen shows points, accuracy, average flick reaction and a Booth rank,
saves a 3-letter tag to a local offline leaderboard, and auto-resets to
attract mode after 10 seconds so the next player starts clean.

It showcases two skills pro players actually train — flick aim and map
awareness — instead of being another generic aim trainer. It runs fully
offline with zero dependencies, so booth Wi-Fi is never a single point of
failure. All assets are original.

## Methodology / tooling (draft — finalise after WebStorm session)
Built with JetBrains WebStorm + Junie (licensed All Products Pack) alongside
AI assistance; see AI_SHOWCASE.md in the repo for the honest workflow story.
Pure scoring logic is unit-tested (node --test). TODO before submit: open the
project in WebStorm/Junie, commit genuine .idea/.junie, describe that session
here truthfully.

## Checklist before submit
- [ ] Luân opens project in WebStorm/Junie once; commit .idea/.junie
- [ ] Video <3 min public on YouTube (full run + leaderboard + reset)
- [ ] Live link + repo public, MIT license present
- [ ] Re-score vs 5 criteria at 08/01 audit; fix weakest
- [ ] Submit ~08/01, well before 13/01 02:00 VN deadline
