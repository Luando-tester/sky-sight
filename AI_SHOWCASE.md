# AI-Powered Workflow Story — Sky Sight (draft, honest)

I am a manual QA tester, not a game developer. My AI workflow was built
around that: AI writes, I verify like a tester.

1. **Rules first.** Before any code, the official rules were checked line by
   line (eligibility for Vietnam/solo, Category 3 requirements, JetBrains
   tooling rule, video/repo/license requirements) and turned into a build
   brief with a schedule that avoided my other January deadlines.
2. **Concept from QA thinking.** Booth games fail on queue flow, not graphics:
   slow starts, confusing controls, dirty state between players. So the spec
   was: one tap to start, 90 seconds hard cap, shape-coded decoys, offline
   leaderboard, 10-second auto-reset. AI proposed the flick+recall pairing;
   I kept it because recall (map awareness) is a real pro skill aim trainers
   ignore.
3. **Pure logic + tests.** Scoring, spawning, marker placement and leaderboard
   live in a DOM-free module with unit tests, so balance changes are verified
   by running tests, not by eyeballing. AI drafted the code; every claim in
   the README (offline, 90s, penalties) is covered by a test or a manual run.
4. **No fabricated evidence.** The JetBrains `.idea`/`.junie` files will come
   from my own licensed WebStorm/Junie session before submission. AI was
   explicitly told not to fake IDE evidence — the same rule I apply to test
   reports: evidence you did not produce is not evidence.

What AI did: research, scaffolding, code drafts, test drafts, copy drafts.
What I did: concept approval, rules/eligibility decisions, QA verification,
final submission. Estimated build time saved: days of boilerplate; the QA
checks were not skipped to save time.

27/12/2026 Kiro CLI review/polish round added recall anti-spam guess budget, corrupted-leaderboard safety and booth state hygiene; unit tests grew 9 to 32 and pass; WebStorm/Junie session remains entrant own, no fabricated .idea/.junie.
