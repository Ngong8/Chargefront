# Milestone 4.3 local release candidate — 9 November 2026

This is an automated-validation release candidate for manual Edge and Firefox playtesting. It is **not final gameplay acceptance**. No Milestone 4.4 or CP5 work is included.

Starting branch: `milestone-4.3`. Parent: `a8ec528e45f813223972b2f1836e6564424c96f1`. The original index was empty. Existing stash, evidence trees and archives are preserved.

## Product integrity

No product source was changed during RC preparation. `chargefront.html` and the four new modules retain their CP4-E hashes. All 14 baseline source modules remain unchanged. The integrated preservation test proves the exact reviewed navigation, portal/facing, visibility/minimap, formation/arbitration/evasion, fire authorization and ammunition/inventory changes through the nested CP4-B/B-P/C/D boundary chain. It also proves accepted CP3-E audio regions unchanged and runs the audio behavioral assertions on the integrated source. All 19 product files match the existing release manifest.

## Firefox harness correction

Inspection corrected CP4-E's diagnosis: `campaign-economy.mjs` and `audio-unlock.mjs` did not contain a literal `firefox-1538` path. Their configured older Playwright package resolved that missing revision. The harnesses now explicitly use `firefox.executablePath()` from the package supplied through the existing `PLAYWRIGHT_PACKAGE` convention and reject a missing executable with a clear dependency error. Standard `PLAYWRIGHT_BROWSERS_PATH` can select an installed cache. They never scan revision directories or substitute another browser.

The tests ran using the existing Playwright Core 1.65.0 installation and its installed Firefox 159.0, with the installed cache explicitly selected because the Windows sandbox redirects the default cache. These environment choices are not committed configuration. Edge launch options, Firefox autoplay preferences, isolation, profile lifetime and gameplay/audio assertions are unchanged. Audio evidence now accepts `CF_ARTIFACT_DIR` and refuses to overwrite an existing output directory. One sandbox-denied Firefox launch was preserved locally; the four successful checks ran outside that sandbox with the original harness assertions.

The actual LF clean-room preflight found one further test portability defect: layer anchoring hashed LF snapshots against receipt hashes recorded with CRLF. The four relevant inputs were verified as uniformly CRLF in the original tree. `m43-integrated-preservation.mjs` now reconstructs that exact receipt-time CRLF representation before comparing the original hash pins, from either LF or CRLF checkouts. Snapshot contents, receipt pins, nested boundary checks and behavioral assertions are unchanged. The independent baseline and LF-normalized release-manifest checks remain in force. The initial LF failure is retained locally as a diagnostic.

## Commit audit

`candidate-audit.tsv` (original reference: `_playtest/m43/cp4/rc-20261109/candidate-audit.tsv`) classifies every one of the original 208 paths after reading its contents and checking for credential markers and binary artifacts: A gameplay 5, B tests/helpers 37, C reports/compact evidence 74, D fixture inputs 14, E excluded historical artifacts 78. The 130 retained original paths are supplemented by the two tracked harness fixes and this RC's reviewed documentation, reproduction scripts and compact validation receipts.

All 14 fixtures remain; their consumers and the optional experiment assertions are mapped in `fixture-dependencies.md` (original reference: `_playtest/m43/cp4/rc-20261109/fixture-dependencies.md`). Removed from the proposal, but preserved locally: initial failing-test logs, browser logs, machine-state snapshots, superseded staging proposals, evidence-generation utilities and a 3.6 MB modeled ledger. No ZIP, screenshot, browser profile, full benchmark archive, credential or unrelated file is staged. Historical reports and indexes retain links to local-only evidence; they describe their original checkpoint rather than the final staging selection.

The broader dependency audit also found two untracked cached engine modules imported by the committed browser runners: `cp3/e-a/runtime/three.js` and `littlejs.js`. Those exact existing files and their MIT notice are now included as additional required fixtures (about 1.46 MiB), preventing hidden local-only browser source dependencies. No production import or engine version changed. The final inventory contains **159 files**.

The clean-room staged whitespace check found two historical formatting issues: one empty EOF line in the original CP4-B-P report and one space before a tab in the original Three.js fixture. Two exact-path `.gitattributes` whitespace exceptions preserve those files byte-identically. They do not change text normalization, production code, behavioral assertions or whitespace checking elsewhere.

The complete final scope is `staging-inventory.md` (original reference: `_playtest/m43/cp4/rc-20261109/staging-inventory.md`), with the exact Git pathspec in `final-commit.pathspec.txt` (original reference: `_playtest/m43/cp4/rc-20261109/final-commit.pathspec.txt`).

## Validation

- `node tests/m43-suite.mjs --out=<fresh directory>`: 21 direct passes, 6 historical gates superseded only at their documented statements; no unexpected failure or unclassified Node test.
- `node tests/m43-integrated-preservation.mjs`: all six sections pass, including source boundaries, layer anchoring, CP3-E audio and release manifest.
- Original CP4-E preservation algorithm: passed against E-start and all five earlier manifests, with its output redirected to a fresh receipt so the original receipt was untouched.
- Campaign economy: Edge and Firefox pass, 10 states each. Audio unlock: Edge and Firefox pass, first-click and first-key scenarios with real autoplay policy. Fresh receipts are under `browser-final/`; `browser-summary.json` binds them to unchanged product hashes and the final harness hashes.
- Negative dependency checks: both harnesses explicitly reject a deliberately absent Firefox cache; no fallback occurs.
- The two added engine fixtures import successfully in both Edge and Firefox from the isolated clean-room checkout, reporting Three.js 160 and LittleJS 1.18.25.
- Reused evidence re-audited against unchanged final-source hashes: CP4-D final-v3 12/12, regression-v2 18/18 and CP4-E final 20/20 pass. Prior comparison receipts are not represented as final-source evidence. No multi-hour browser matrix was repeated because only test harnesses changed.
- Clean-room verification uses an isolated clone at the parent, overlays the explicit proposal, stages it in the clone and exports actual Git index text under explicit CRLF and LF settings before executing the Node suite. Both modes pass with the complete 158-file source/fixture proposal; the final 159-file overlay adds only the two exact-path whitespace attributes and is separately checked with the full suite and staged whitespace check. The existing CP4-E temporary line-ending view is retained; historical raw-byte gates are unchanged, and content is independently pinned by the baseline and release manifest. See `cleanroom-v2.json` and its two mode logs.

Reproduce the focused browser checks from the repository root after supplying a compatible `PLAYWRIGHT_PACKAGE` and, where needed, `PLAYWRIGHT_BROWSERS_PATH`. Use a new evidence root when rerunning the bundled RC scripts; each script's dated directory identifies this run. The repository's other historical browser runners retain their existing environment overrides and were not changed in this focused repair.

## Manual acceptance still required

Use normal Edge and Firefox profiles. Follow the full checklist in `MILESTONE-4.3-CP4-E.md`, section 7: M2–M4 doorway/prop navigation and visibility; Firefox frame pacing; HOLD/ASSIST/SPREAD and revive behavior; T/H selection and prompt feel; firing on rough terrain; locker/crafting/cache and Continue inventories; Endless waves 20–40 supplier workload; audio listening; full Campaign and a 10+ wave Endless session. These are outstanding human checks, including CP4-B-P, CP4-C and CP4-D acceptance.

The local RC commit is authorized only after the final clean-room, explicit staging and preservation checks pass. Nothing is pushed, merged or tagged.
