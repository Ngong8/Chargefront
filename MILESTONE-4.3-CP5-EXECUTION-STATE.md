# Charge Front · Milestone 4.3 CP5 — Execution State

Durable resume record (planning §15). Update at batch boundaries and after material changes. Not an approval pause.

## Authorization
- Owner activation message received 2026-12-07: CP5 WP1–WP7 under Consolidated Execution Option A.
- Exclusions: no commit / push / merge / tag / release / deployment; no deletion of evidence or owner assets; no destructive Git; no CP6 work; no original jam submission changes.
- Authoritative documents (root, SHA-256 verified against the attachments):
  - `MILESTONE-4.3-CP5-PLANNING.md` 53d463273a15e7a7e2811fb60c7c98e2bffa57db9c9f65529ef82a289290296d
  - `MILESTONE-4.3-CP5-CLAUDE-CODE-IMPLEMENTATION-PROMPT.md` 5e8de34a528ff90bb411b14326323e215f1b805a9ab1dc8d594a9233433422f9
  - Placed at root (every milestone document lives there; no `docs/` folder).

## Source identity
- Branch `milestone-4.3`, HEAD `4e7fe18ad6330ddf4de8e69ac28cd66fd2725b16` (= CP4 closure). `stash@{0}` untouched.
- Baseline `chargefront.html` SHA-256 `551dff80…01b1ee` (frozen copy `_playtest/m43/cp5/baseline-src/`).
- **Final candidate** `chargefront.html` SHA-256 `afc4fc49ab79cceb478ed97350591d402c65c2204878a6977cc5d5955bdfb13b`; patch `_playtest/m43/cp5/final/chargefront.patch` SHA-256 `ed3ad669…6844`; `src/` unchanged (hashes in `_playtest/m43/cp5/final/production-sha256.txt`).
- Protected: `_playtest/m43/cp3/b/composition.json` (pre-existing change, untouched), all untracked evidence, zips, `Images/`, `debug.log`, stash.
- Note: Node suite `cp4h-economy*` regenerates tracked `_playtest/m43/cp4/h-20261115/economy.json` with identical bytes (LF). Do not "fix" its line endings (a CRLF conversion created a diff once; reverted to the committed bytes `1ee27137…`).

## Position
- **CP5 — TECHNICALLY COMPLETE — OWNER VERIFICATION PENDING** (2026-12-07). G0 passed; G1–G3 technically passed, owner verification pending; G4 = owner manual pass with the guide.
- Final regression on the final candidate: Node 29/49 (= baseline), Edge 59/85, Firefox 22/35, Chrome smoke 4/4; every difference from the baseline re-run alone and against the baseline build (report §10). No CP5-attributable failure.
- Next: wait for owner G4 feedback; batch any fixes; retest affected suites; Git closure only with separate authorization.

## Production changes (chargefront.html only)
1. OA-02 extraction storyboard (`ENDING_TIMING`, `endingSchedule`, `endingBoardProgress`, camera-side staging, pulse 2.45 s, lift after last boarder, `endingInfo` fields).
2. Squad evasion spacing (endpoint/segment checks, in-flight guard).
3. Separation keep-right for head-on crossings.
4. `Acid` / `EnemyShot` geometry disposal (leak).

## Test / tooling changes
- `tests/helpers/cp4d-session.mjs` (`CF_SOURCE_HTML`), `tests/cp4j-endings.mjs` (R09-D27-R1 + OA-02 checks).
- `_playtest/m43/cp5/tools/`: `run-suites.mjs` + manifests, `oa02-keyframes.mjs`, `relay-crowding-diagnose.mjs`, `m3-first-use-diagnose.mjs`, `geometry-growth-diagnose.mjs`, `soak-lifecycle.mjs`, `startup-probe.mjs`.
- Docs: `MILESTONE-4.3-CP5.md` (report), `MILESTONE-4.3-CP5-OWNER-VERIFICATION-GUIDE.md`, this file, README CP5 note.

## Test environment
- `node _playtest/m43/cp5/tools/run-suites.mjs <manifest> <runDir> <edge|firefox|node> [--timeout=s]`.
- PLAYWRIGHT_PACKAGE = `C:/Users/User/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs`; PLAYWRIGHT_BROWSERS_PATH = scratch junction folder (`firefox-1538` → `firefox-1572`); recreate if the scratchpad is cleared.
- Two browsers at once is fine; more makes timing suites flaky (`cp4mr4-defense` ~870 s under load).

## Evidence index
baseline/ · candidate-runs/ · oa02/ · wp2/ · wp6/ · final/ · receipts/ (all under `_playtest/m43/cp5/`).

## Blockers / owner decisions
None blocking technical completion. Batched decisions D-1…D-5 in the report §13. Release readiness HOLD on rights (owner actions).
