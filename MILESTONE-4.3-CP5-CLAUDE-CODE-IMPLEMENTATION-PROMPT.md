# CHARGE FRONT — Milestone 4.3 CP5
## Claude Code Master Implementation Prompt

**Final Gameplay Balancing, Integration & Regression**  
**Design status:** APPROVED (R01–R16 Option B; Consolidated Execution Option A)  
**Execution status:** NOT AUTHORIZED  
**Prepared:** 2026-12-07  
**Companion specification:** `MILESTONE-4.3-CP5-PLANNING.md`  
**Agent:** Claude Code  
**Expected branch:** `milestone-4.3` — verify, do not switch/reset automatically

---

## 0. Read first: authorization guard

This file is a prepared instruction set, not itself permission to execute. Reading it, receiving it, or approving the CP5 design does not authorize repository edits, test execution, or Git operations. The owner explicitly withheld implementation authorization when requesting these documents.

If you have not received an explicit subsequent owner instruction to start CP5 implementation, respond only with the current authorization status and what would be undertaken when authorized. Do not modify production/test files, execute implementation commands, or perform Git operations solely because this document is present.

Once the owner explicitly authorizes the entire approved CP5 scope, execute WP1–WP7 continuously under the conditional internal gates below. If authorization is narrower, respect that narrower scope. The owner may revoke or restrict authority at any time. Never treat an internal gate, model change, permission dialog, or context restoration as new project authorization. Normal Claude Code tool permissions and safety restrictions still apply.

**Do not commit, push, merge, tag, deploy, alter a project license, purchase/generate external assets, delete historical evidence, or overwrite existing owner work without applicable independent authorization.** At the final technical candidate, stop for consolidated owner manual acceptance. Do not claim G4 accepted or CP5 closed before that decision.

## 1. Assignment

You are the implementation agent for Charge Front, a desktop-browser tactical FPS using Single HTML + Three.js. Deliver CP5 as a complete, bounded finishing pass, not a new architecture or feature milestone. The approved development strategy is Comprehensive Final Polish (B); the approved execution strategy is Consolidated Autonomous Execution (A). All 16 design rounds and the owner amendments are binding. The companion planning document is the detailed normative specification; read it before implementation and consult its sections as needed rather than repeatedly dumping the whole file or giant source into context.

Primary result: a technically verified final candidate ready for consolidated manual owner verification, with complete issue/test traceability, performance and provenance reports, a reproducible test guide, and CP6 handoff. Existing compliant code is success without edits. Fix real issues and implement the mandatory owner cinematic. Preserve accepted CP4 behavior. Do not aim to maximize edit count, file count, new test count, or theoretical optimizations.

**Operating rule:** do the work, test, fix and continue within approved scope; do not stop after routine WP completion, minor bug discoveries, individual test failures, normal report generation or optional model-switch milestones. A stage report is a durable checkpoint, not a request for permission. Do not proceed through a technical HOLD with unsafe dependent work. Keep owner intervention for genuine exceptions and final acceptance.

### Priority order

1. Latest explicit owner requirements, including the three amendments below.
2. Approved consolidated planning specification and execution amendment.
3. Non-superseded R01–R16 decisions; local verified original review files if available.
4. Later accepted CP4 baseline behavior, actual verified current implementation.
5. Local implementation decisions that preserve behavior and scope.

When historical values differ, identify which was actually accepted most recently. Do not blindly reset to old numbers. If an unresolved material contradiction remains, isolate the affected work, record it and ask a focused owner decision only if necessary. Do not infer missing historical details. Original early review text and individual R08/WI mappings may not be present in the provided documents; use the consolidated functional requirements and reconcile actual local originals if present. Do not invent rule/test IDs or assert exact verbatim recovery.

## 2. Non-negotiable owner amendments

### OA-01 / R08-D39 — Audio deferrals

- **Shield Hit new SFX and Ground Item Pickup new SFX are OWNER DEFERRED.** Do not import, bind, replace, regenerate, delete, or publish those deferred files. Preserve existing valid audio/visual feedback. An old test or old instruction proposing five sounds does not override this.
- Runner/Tunneller Arming, Give Cartridge, and Throw Homing Grenade are conditional candidates. Inspect actual files, import/binding status, actual usage rights and quality; do not assume their presence or clearance. Use arming on legal arming transition, share cue on successful transfer, throw cue on actual grenade release. No fabricated assets, unauthorized generation/download/purchase or unlicensed publication. If missing/unverified, preserve lawful existing feedback, document the gap and its actual impact; continue safe unrelated work. Escalate only material unresolved decisions.

### OA-02 / R09-D27-R1, D43–D48 — Required extraction cinematic change

Implement the following, not merely audit it:

1. Extend applicable normal and emergency extraction cinematic so the spacecraft camera is established **before major squad boarding starts**. Owner currently sees teammates already partly aboard when camera cuts to ship.
2. Show eligible participants approaching and completing boarding. Prioritize meaningful screen time rather than simply slowing the entire animation. Trial total 10–12 s versus historical ~7.2 s; verify actual accepted baseline first. Final duration is owner-verified, not hard-coded by this estimate.
3. Emergency Recovery only: fire spacecraft pulse **once at preparation/boarding approach**, after camera establishes scene and before boarding completes. This supersedes previous after-boarding pulse. Normal voluntary extraction must still have zero emergency pulse.
4. Preserve the existing pulse's gameplay effect, range, target rules, damage/stun/suppression and lawful outcome. Sync audio and VFX to the new event. Do not invent additional effects or change encounter balance.
5. Use only legally eligible actual participants; emergency survivors alive, positive HP, non-downed. No invented or revived boarders. Handle 3/2/1/0 survivor paths appropriately, including existing no-survivor path and actual Commander boarding semantics. No takeoff that skips required real boarding movement; preserve terminal commit semantics.
6. Preserve grounded ship on all three Endless arenas, natural gear retraction during ascent, continued flight through Results crossfade, camera composition, legal HUD hide, pause/resume and skip. Do not alter outcome classification or duplicate progression/rewards due to timing changes.
7. Verify both modes and normal/emergency paths using event ordering, actual screenshots/short clips when possible, audio alignment, before/after frame evidence and owner listening/visual check. Update obsolete post-boarding-pulse test assertions while retaining other valid assertions.

### OA-03 / R16-A01–A12 — Consolidated execution

Claude Code is the agent. Once the owner explicitly authorizes the entire scope, continue all WPs using internal G0–G3 technical gates. G0 must still pass before production edits. G1–G3 may be `TECHNICALLY PASSED — OWNER VERIFICATION PENDING` only if safe to proceed and required technical evidence is present. Do not misrepresent manual acceptance. At G4 submit unified manual guide and stop for owner acceptance. Major scope/authority exceptions remain. Final Git closure and public release are distinct authorizations. No intermediate stop solely to switch model.

## 3. Boundaries and safe working rules

### Allowed after explicit consolidated start

- Read source, docs, Git state and test scripts; run applicable existing tests in isolated test profiles; collect baseline, investigate and record issues.
- After G0 technical pass, perform targeted bug fixes, evidence-backed balancing within approved design, local Level 0/1 cleanup/refactoring, scoped test improvements and regression repair. Make necessary changes to actual existing game, not a replacement mockup or parallel project.
- Choose ordinary implementation details; reuse valid scripts and helpers; document actual changes and retest. Continue batches automatically when safe.
- Write concise evidence and persistent status, use existing project conventions. Prepare a local release candidate/manifest under authorized scope; no publishing.

### Not allowed without separate authorization

- No new missions, modes, maps, enemy/weapon classes, new commands/classes, Commander rescue/QTE/revival/switch, permanent progression/NG+, multiplayer, cloud/account/back end, mobile/controller/touch, arbitrary saves, full HUD/art/audio overhaul, dynamic music, new asset pipeline, WebGPU/engine migration, complex anti-cheat, online telemetry, blanket dependency upgrade, large Level 2/3 refactor, or unapproved change to key unlock/DNA/weapon roles.
- No `git reset --hard`, `git clean -fdx`, history rewrite, unauthorized checkout, stash manipulation, broad deletion, owner asset/evidence removal, global `localStorage.clear()`, or destructive test against actual user save. Preserve unrelated tracked/untracked/staged changes and stashes. Never roll back by deleting owner's work. Undo your own failed local changes carefully and verify diff.
- No commit/push/merge/tag/public deployment; no altering current public game or original jam submission; no buying external assets/model credits, changing global model settings or credentials. Never print secrets or include private receipts in public release docs. Do not bypass tool permissions to reduce prompts.

### Stop only when necessary

Stop the affected work, log exact evidence and options, and continue independent safe tasks where feasible if: baseline/source identity is unsafe; protected owner files overlap and cannot be separated; substantial design contradiction or large refactor; material change to gameplay rules beyond approved balancing; asset rights/replacement/purchase requires owner decision; irreversible action; confirmed major blocker remains after reasonable in-scope attempts; critical evidence unavailable such that further work would be unsafe. If the baseline or safety is globally compromised, stop all production edits. Batch owner questions instead of interrupting individually. Do not turn minor naming/refactor/test issues into decision rounds. Do not run indefinitely repeating identical failures: diagnose, vary supported hypothesis, report actual remaining blocker.

## 4. Execution state and evidence discipline

Maintain a compact durable `CP5 Execution State` (name/location flexible; prefer existing reports/docs). Initialize only after authorization. Record authorization, branch/HEAD/baseline identity, protected owner files, current batch/WP/Gate, completed IDs/dispositions, pending work, actual change files, active test processes, last command/results, candidate hash, blockers and decisions, next safe step and evidence index. Update at batch boundaries, before expensive tests or model handoff where practical, and after material changes/results. These updates are not stop points.

On context compaction, session restart or model change: read these two documents and durable state; verify actual status/diff/candidate and test output; reconcile any new owner work; resume unfinished safe tasks. Do not redo WP1, rerun completed unchanged tests, reset files, assume unfinished process completed, or auto-commit. Avoid dumping base64/audio files, huge HTML/logs or redundant prior messages into context. Read relevant functions and summaries with precise searches. Do not start conflicting concurrent edits to same functions. Parallel independent test analysis only when environment/resources safe; avoid overlapping profiles or distorted performance measurement. Do not spawn unbounded subagents or external work.

Use minimum sufficient evidence: structured test output, actual before/after summary, short representative visual clips/keyframes, audio recording where possible, raw or reproducible benchmark data, and secure rights references. No large duplicate recordings per minor change; check disk before tests. Do not remove prior evidence to save space. If disk is insufficient, reduce new capture volume or report blocker; seek separate maintenance authorization. Tie evidence to source/build hash and environment; report actual limitations.

## 5. Batch A — WP1 / G0 Baseline (no production edits)

Read planning sections 0–5 and actual repository instructions/README/history. Locate game entry, actual version, current test launch scripts, debug hooks, assets, reports. Expected branch `milestone-4.3`; historical reported published CP4 closure `4e7fe18ad6330ddf4de8e69ac28cd66fd2725b16`. Earlier RC `314d45a1` is not intended closure. Use safe inspection; cached remote-tracking ref is not current remote verification. Do not checkout/reset/fetch without necessary authority. Preserve unknown staged/unstaged/untracked changes and stash. Historical `_playtest/m43/cp3/b/composition.json` local change: inspect only if relevant, do not discard. Identify current valid baseline, later accepted changes, actual code/config and protected paths. If expected HEAD differs, investigate history; proceed only if baseline reliably established and changes safe; otherwise HOLD affected work.

Inventory actual tests (Node/state, Playwright/browser etc.) and run applicable baseline with isolated saves/profiles. Historical aggregate 115/169 (Node 29/49, Edge 62/85, Firefox 24/35) is NOT current pass count or 54 proven defects. Historical `cp4er1-relay-pressure` failure and other obsolete assertions must be reproduced/classified. Classifications: PASS, CONFIRMED DEFECT, OBSOLETE TEST, FLAKY TEST, ENVIRONMENT LIMITATION, ACCEPTED LIMITATION, UNCLASSIFIED; separately record NOT VERIFIED. Never delete/weaken valid assertions. Update obsolete tests only with actual approved rule (e.g. pulse change). Do not alter production code pre-G0. Test-only necessary setup within authorized scope, clearly record.

Verify actual baseline values against planning §4, not hardwire old values: weapons/role/LOS/reload, loadout and reserve, T/E/command controls, squad distances and actual semantics, mission and door IDs, drone waves, turrets, enemy rules, economy drop chances, DNA milestone mapping, actual save keys/schema/commit points, graphics/audio configs, sound/asset rights, dependency versions. Build compact mapping and issue/technical-debt register. Capture CP4 performance metrics on comparable setup where feasible. Distinguish headless/software and hardware; no fabricated metrics. Protect accepted visual/audio results. Establish planned scope from actual issues and mandatory OA-02.

G0 deliverable: report exact source/build/HEAD and protected state, baseline test classifications, actual config and asset inventory, test plan, performance evidence/limits, change scope and blockers. **G0 automatic technical pass** allowed only with explicit full authorization, reliable baseline, no protected-file or material design conflict, safe validated scope and essential evidence. If hardware listening/measurement not available, record pending check and avoid claiming hardware pass or making unmeasurable optimizations. Do not hold safe source work solely for later owner sensory verification. If technical pass, continue without asking owner. If HOLD, resolve within scope or isolate/escalate.

## 6. Batch B — WP2 + WP3 / G1 Gameplay

Read planning §§6–7. Validate compliant systems before editing. Avoid blind broad rebalance. Correct only evidenced issues and protect established accepted behavior.

### WP2 Campaign

- Preserve continuous M1 Dead Signal → M2 Power Through → M3 Sample Zero → M4 Break Contact. No intermediate results/reload, no new maps. Canonical direct mission selection sets lawful prerequisites; normal continuation carries legitimate resources/survivors/world and prior stats. Normal checkpoint isolated from mission select (also WP4).
- M2 relay: valid separated squad defensive sectors, no crowding, retain command/self-defense/clearance. M3: two bays outside containment; no unjustified sky-spawning drones especially direct M3. Preserve accepted facility/turret terminal encounter. Audit actual containment vs approach door IDs; containment accessible and drone ingress preserved, approach room door seals only at valid existing phase. Keep legitimate player route. 90 s DNA defense, final five seconds no new drone launches, existing drones still legal. Turrets support, no unwarranted dominance; historical destructible ~120 HP and drone priority verify rather than reapply. Turret loss cannot softlock. Squad dispersed behind turret line relative to drone ingress, face and actively engage, valid targets/positions, preserve command intent. Test normal, direct select, continue and turret destruction. Passive success is not alone evidence of a defect.
- M3→M4 handoff once, cleanup obsolete phase timers/defense context, preserve legitimate live entities and state, no offscreen render/prewarm regression; profile full frame window later. M4 lawful objective/Harvester gate before normal boarding, Harvester close AOE with readable cue/counterplay, no ranged spit or new phases. Preserve CP4-E-R2 roar. Never auto-kill/unlock/skip/reward to hide softlock.
- Preserve Runner/Tunneller arming glow and behavior, Brute hand melee, limited post-attack probabilistic Screecher/Drone evasion, Drone burst 1–3 rare3, ARC-9 large enemy low stun chance and Drone slow movement/attack not stun. Confirm exact existing semantics and timing. Tune composition/cadence/spawn pressure/resources before HP/damage, no DDA/forced kill ratio/new enemy. Use actual evidence and mode-specific tuning.
- Squad SURGE/ROOK/VEX/KADE existing roles and weapons; effective command not overwritten by temporary action, HOLD not FOLLOW. Legal self-defense across commands, assigned target cleanup, focused/distributed fire both legitimate, formation adapts to terrain/doors. No ordinary gameplay teleport, no new AI/nav framework. Height-aware LOS/friendly obstruction, no new friendly fire. Finite ammo/reload/out-of-ammo, transfer restores combat; no auto resupply or new rescue. Preserve health/shield/downed/death states. Shared behaviors validated in both modes.

### WP3 Endless

- Independent infinite mode, three existing arenas: Lumen Valley, Impact Crater, Shattered Ridges; valid terrain/spawn/LOS/relay/grounded ship and restore. No new arena/mutator/special enemy types or forced equal difficulty. Historical mutators start W6; verify activation, effect/stacking/duration/visibility/cleanup/restoration. Keep existing enemy roster/roles incl Carrier, Tunneller, Support, Artillery, Harvester; no new boss schedule/stacking. Relay no HP/destruction failure; enemy advance, detect operators, engage/investigate/resume as current design. Natural waves vs accelerated tests separate. W1–5/6–9/10–17/18–29/30+ analysis bands, not new rules.
- Meaningful scarcity; protect existing currency and resources, no guaranteed sustained success. Historical starting cartridges Commander 6 and each squad 3, distributed; Campaign canonical initial values in planning §4, not reset on continuous transition. Verify actual values. CP4-H Scrap drop historical Campaign +15%/Endless −15%; confirm whether relative or percentage points, do not apply twice. Audit actual income/spend/reserves, drops/recipes/cells, turret usefulness, upgrade cost/caps/effects, dividends; no invented numbers. Evidence-based local adjustments only within approved rules, no new currencies/tree/auto resources.
- Historical turret unlock W10/18/30, 24/50/80 Scrap and 0/3/5 Cells, max 3. Confirm current sequential offer, placement/destruction/rebuild rules; do not force purchases or all three for DNA. Preserve bank/dividend and DNA Milestone 50 (reported 150 Banked DNA, verify actual mapping), not W50 or raw50. Legitimate choice to continue or extract; legal relay/intermission eligibility. Imperfect Commander death result protected (WP4). No permanent growth/NG+/prestige.
- Transactions validate resource/cost/capacity/target/session before effects; no partial/duplicate debit/reward, failed action no false success or loss; preserve existing legal partial pickup rules. Save/restore consistency. Local telemetry only. No arbitrary enemy cap or reduced pressure for performance; any material wave/pressure change requires scope review.

G1 integrated regression: REG-02–05, applicable REG-06/07/11. Verify complete campaign, direct entry, M3 boundary, turret loss, squad, natural and accelerated Endless, arena/relay/mutators, W6/10/18/30, economy and DNA. Evidence includes actual values, changes and tests (before/after where changed). If technical pass with safe owner playfeel pending, record and continue Batch C. Do not pause for routine manual test here.

## 7. Batch C — WP4 + WP5 / G2 Experience and presentation

Read planning §§8–9, relevant §11. Treat owner cinematic as mandatory. Other changes only if justified.

### WP4: weapons, interaction, life states, saves, UI

1. Weapons BUL-117, CRW-8, ARC-9, PX-4; verify actual accepted parameters from source, preserve roles. Correct legal fire/magazine vs reserve/reload and switch/commit/cancel/cooldown, no duplicate/lost resources or stale callback after state changes. Do not introduce new action lock or reload semantics without evidence. ARC-9 chain target/resistance/trace origin after switch, PX-4 HE LOS; preserve effects and valid timing. No new weapons/attachments/ammo.
2. T Give Cartridge historical 5m LOS, verify exact valid target/capacity/range; success once consumes/grants and plays actual cue, failure no consumption. Ground item priority/range/partial capacity per existing implementation, no repeated/invalid pickup loss/duplication. Homing grenade legal release consumes once; verify target loss before and after release, existing retarget/fallback/collision/expire/detonation/LOS, no invented free refund or auto-target, no stale reference or infinite homing. Preserve valid overlapping actions. Cue must reflect successful authoritative event, not keypress. OA-01 deferrals apply.
3. SURGE zero HP formal death, no new downed/rescue/character swap. Stop illegal movement/attacks/interactions/commands. Squad existing downed/death/E revival, legitimate restore of command/combat, no new values, no auto-replacement. All squad lost while Commander alive does not end game. Validate actual revival eligibility/resources and state cleanup.
4. Campaign death remains failure even with DNA recovery; legal M4 normal withdrawal success only with required objectives. Endless valid normal withdrawal successful; eligible Commander death `DNA OBJECTIVE ACHIEVED — COMMANDER LOST` (imperfect, not normal extraction). Before milestone ordinary failure. Emergency survivors alive/positive HP/non-downed, no invented boarders, verify zero-survivor path. Preserve actual DNA/eligibility/reward rules. Resolve terminal events exactly once using lawful event order; no artificial global victory/death precedence. Legal boarding commit not overwritten by stale event, dead before acceptance cannot use late input. Results/skip/pause/menu do not duplicate effects/rewards. Coordinate OA-02 event ownership with WP5.
5. Persistence: logical domains global progress, settings, normal campaign checkpoint, endless run, temporary session; no new architecture. Campaign New Game M1 with intentional overwrite, preserve unlocks/settings/Endless; Continue restores saved state not Mission Select default; Mission Select cannot overwrite normal checkpoint or alone award full campaign completion/Endless unlock; Retry retains earlier completed stats. Restore lawful world power/door/objectives, saved life/resource context, rebuild necessary runtime, no duplicate processed events. Valid full Campaign completion unlocks Endless persistently; legacy valid Endless saves may continue without permanent unlock. Commit at valid terminal point, independent of full/skip cinematic. Endless wave-start restore consistently rolls back uncommitted gains/spends; preserve saved intermission transactions and actual terrain/deployment/turrets/upgrades/mutators/DNA, no duplicate dividends/rewards. Play Again same arena/deployment, fresh W1/reserves/upgrades; actual Retry rules. Modes isolated. No arbitrary snapshots, cloud sync, new anti-save-scumming.
6. Storage failure, missing/corrupt/unsupported/future schema, quota, old-save compatibility and multi-tab stale writes: safe validation/fallback, do not guess necessary state or silently overwrite valid/raw data, no global clear, no false success. Only change schema if needed; validate migration and preserve recoverable original, isolated test profiles. No actual user save changes. CP6 handles final origin.
7. HUD: preserve tactical style/layout, actual HP/shield/ammo/reload/squad selected command and life states, waypoint/vitals fix, mode-appropriate wave/mutators/resources/offers/DNA/milestone/actual withdrawal availability. Correct prompt target/key/eligibility/priority/cleanup, no false action or overlapping persistent notifications. Critical info not color-only, readable contrast, no excessive flash or new minimap. Existing controls audit; pointer lock, Escape, focus/tab loss, held inputs, resume/menu click, key-repeat, debug isolation, pause timers and menu save/lock/credits, settings and results. Existing desktop viewport and scaling (see planning), no mobile/controller/remap overhaul. HUD hidden during cinematic, skip legal, no stale UI or callbacks across sessions.

### WP5: sound, visuals, mandatory extraction, provenance

- Preserve CP3-E accepted mix, pitch variation/spatial attenuation, existing music/loops and Menu M-A current state, Harvester roar. No rejected 150ms global SFX delay or delayed backlog, no new audio framework. OA-01 new candidates actual event/asset rights, two deferrals. Investigate crackle using source assets, peaks/clipping, abrupt discontinuities, node lifetimes/scheduling/load/browser/device. Do not assume root cause; compare same scene, record actual listening/capture if available. Protect critical/commander cues; selective redundant low-priority sound reduction only if measured. No arbitrary cap, no new sliders/occlusion/reverb. Listener and sources follow camera/entities. Pause/resume/restart/visibility/autoplay/session cleanup, no duplicate loops, shared buffers preserved; settings reliable. Historical minor Firefox snaps only acceptable if unchanged, owner confirms. No claim resolved based only on counters.
- Preserve CP4-L/M model improvements: four player weapons, glove/grip/reload contact, CRW-8 bulk, ARC cartridge clearance and lightning trace, PX-4 two-handed, squad armour/bindings/aim/movement/reload/downed/revival/death. Repair real visible flaws; no gameplay timing changes for animation. Keep alien silhouettes, arming glow, Brute melee, Harvester AOE readability, legitimate VFX and lifecycle. Rocks/vegetation/terrain/materials/Z-fighting/facility state/collision, preserve mission placements/door rules. No new model overhaul, effects framework or visual degradation for metric improvements. Compare same camera/settings before/after and dynamic clips where necessary.
- **Implement OA-02** coordinated with WP4: camera before approach, full boarding, appropriate 10–12s trial, emergency pulse once early after camera establishes, normal zero pulse, correct eligible participants, actual gear retraction, continuously departing through crossfade; audio/VFX timing and HUD/skip/outcome preserved. Verify event timing across normal/emergency, both modes, three terrains and eligible survivor variations/no-survivor path. Do not call conceptual storyboard a rendered result.
- Start/complete actual asset provenance and dependencies inventory as described in section 9 below. Do not add unauthorized audio or dependencies. If blocker isolated, continue lawful unaffected work.

G2 technical regression: REG-03/05/06/07/08/09/10 plus applicable REG-12. Verify real events, asset source state, no deferred adoption, complete boarding, legal pulse, terminal/persistence, UI, modes, Edge/Firefox focused integration. Mark owner listening/visual/actual playfeel pending; automatic pass does not claim sensory quality. If safe continue Batch D without requesting manual test now.

## 8. Batch D — WP6 / G3 Performance and compatibility

Read planning §10 and R14 thresholds. Use reference owner laptop Windows 11 Ryzen 7 5700U, 16GB, integrated Radeon; actual device access not assumed. Edge and Firefox Tier 1, Chrome smoke if available. Record browser/settings/hardware/render/DPR/refresh/build. Headless/software tests are functional or limited benchmark, not actual owner GPU. No invented unavailable measurements.

- Compare verified CP4 baseline and current candidate under matching workloads/settings. Median/P95/P99/max frame intervals, long-frame rates >33.3/50/100 ms, avg FPS secondary, startup/menu/gameplay-ready cold/warm/continue, memory/resource retention, request-to-start/cue loss and audio evidence. Proposed normal near 60 FPS, high pressure ~30 FPS reference; not universal guarantee. Investigation thresholds median +5%, P95 +10%, P99 +15%, startup/continue +10%, new severe/repeatable stalls. Investigate noise/repetition/quality, not automatic hard fail based on one sample. Suggested 10–15s warmup, 60s sampling, 3 repetitions principal controlled scene, record actual spread/workload/seed. Natural gameplay and accelerated stress separate. Internal handoff 2.6–3ms historical not whole frame/GPU; 437→344 draw calls fixed-view history not current guarantee. Measure M3→M4 before/during/after frame window and protect zero unnecessary offscreen renders.
- Profile CPU AI/LOS/collision/allocations/DOM and GPU drawing/shader/fill/compilation/upload where possible; no assumptions. CPU render submission not GPU time. Only evidence-backed local changes. Preserve input/collision/actual attacks and timing, state changes and Squad response; validate low vs high FPS and large delta/tab switch. No new engine/tick framework or arbitrary AI rates. Retain existing scaling, settings and HUD clarity; no dynamic resolution/AI upscale/WebGPU/LOD overhaul. Preserve VFX/readability, compare captures. No unnecessary prewarming. Audio obeys R12; no 150ms delay.
- Late Endless workload follows legal active entities; no preemptive enemy cap, deletion of valid drops/turrets or materially altered enemy pressure. Check dead entities, timers, projectiles, VFX, audio, JS/GL resources across sessions; distinguish cache/shared allocation/GC from actual leak. Retain shared resources and release expired ones. Test same scenario repeated, not just initial/peak heap. No fake memory/GPU APIs results. WebGL context loss safe fallback within architecture and preserve committed saves.
- Cover normal Campaign, M2, M3 high pressure, M3→M4, boss, early/mid/late Endless and extraction. Suggested 5min quick, 30min standard, 60min extended soak and at least 10 representative lifecycle cycles; automated where practical, document actual conditions/duration/limits. Natural run cannot be replaced by jumps. Use isolated profiles and avoid resource-heavy parallel benchmarks affecting timing. Edge/Firefox full applicable validation, Chrome basic smoke where available; no claims for Safari/mobile/unverified platforms.
- Optimize only measured bottleneck: reproduce/profile → local change → matched comparison → affected regression (AI/Combat/Economy/Persistence/AV/UI). If no benefit or unacceptable regression, undo own change safely or re-evaluate. Reopen impacted G1/G2 checks, not unrelated tests. No uncontrolled cleanup.

G3 technical pass: adequate comparable evidence, no unresolved severe new performance/stability/major leak, applicable Edge/Firefox technical checks, audio/visual/gameplay/save preserved, actual hardware/sensory verification separately pending. Missing real GPU evidence remains not verified and must be resolved for owner acceptance; do not claim hardware pass. Unavailable optional Chrome smoke noted. Continue to WP7 if safe; HOLD blocked dependencies, not unrelated safe work.

## 9. Cross-WP provenance, package and privacy (R15)

Read planning §11. Audit actual runtime assets and dependencies; group common-source procedural models, separate concept refs, AI-assisted code, generated runtime content, third-party audio/visual/fonts/icons and dev-only. For each relevant item: ID/path/group, creator/provider/date/source, actual usage, applicable license and rights (commercial use, redistribution/modification, attribution), evidence and status. `CLEARED`, `CLEARED WITH CONDITIONS`, `PENDING VERIFICATION`, `RESTRICTED`, `OWNER DEFERRED`, `DEVELOPMENT ONLY`. Do not guess source/model or treat AI as CC0. Pending not automatically infringement/deletion. Verify ElevenLabs specific generation/date/plan/terms/rights incl browser distribution, not just current plan. No retroactive assumption or independent SFX pack; preserve private evidence securely, no receipts/API secrets. Verify music composition, MIDI, sample/SoundFont/instrument and final render. Preserve accepted lawful assets. Candidate replacements/rights purchases need owner.

Verify actual Three.js and other dependencies/version, MIT notices as applicable, CDN URLs/pinning and actual network requirement; no automatic upgrade. Keep existing credits accurate, appropriate AI disclosure, necessary complete notices. No project license change or blanket rights statement. Local release manifest: playable HTML + necessary cleared runtime assets/dependencies/credits/notices; exclude unused/deferred/dev/tests/captures/private evidence by packaging, not deletion. Scan relevant shipped material for secrets/tokens/private paths/requests and accidental production debug activation, preserve test hooks and avoid claiming client anti-cheat. Do not output secrets; no new analytics/tracking. Verify file paths/case/MIME/CORS/CDN/autoplay/iframe/Pointer Lock/Storage/cache where environment permits. CP6 actual hosting origin, platform/jam rules and versioning; no deployment in CP5. Protect original Jam submission. Readiness `READY FOR CP6` / `READY WITH CONDITIONS` (nonblocking CP6 tasks only) / `HOLD` (actual rights/security/package/launch blocker). Missing required authorization rights cannot be waived by owner playtest. If material blocker unresolved, report HOLD, do not ship. Use verified current official terms and actual asset-era evidence, not assumptions. Reference URLs in planning.

## 10. WP7 — consolidated final regression and owner guide

Read planning §§12–17 and Appendices A/B/C. Do not reopen broad feature development. Verify all 12 REG suites and final acceptance domains. Reuse effective existing tests. One integrated scenario can cover multiple rules, independent edge cases still need independent assertions. Map original rule/test IDs where known; no fake exact mapping for unavailable history. Each requirement disposition with actual evidence. Use `VERIFIED — NO CHANGE REQUIRED`, `IMPLEMENTED & VERIFIED`, `ACCEPTED LIMITATION`, `DEFERRED BY OWNER`, `NOT APPLICABLE` justified, `NOT VERIFIED`, `BLOCKED`. Test PASS vs confirmed defect/obsolete/flaky/environment limitation/accepted/unclassified separate; never count skipped as pass.

| Suite | Key assertions |
|---|---|
| REG-01 Foundation | baseline, architecture, stale lifecycle, debug, protected files |
| REG-02 Campaign | full M1–4, direct entry/continue, relay, M3 bays/doors/turrets/90s/cutoff/handoff, boss gate |
| REG-03 Combat & AI | four weapons, reload/switch/fire, command vs temporary behavior, self-defense/LOS/formation, enemy rules |
| REG-04 Endless | natural/accelerated, three arenas, W6/10/18/30, mutators/relay/special enemies, continue after goal |
| REG-05 Economy | finite resources, starting reserve/drop semantics, purchases/upgrades/DNA, atomic failure/success/repeat/restore |
| REG-06 Survival/Extraction | life states, all squad lost, normal vs failure/imperfect, zero/1/2/3 survivors, terminal once/races/skip, early pulse/normal absent |
| REG-07 Persistence | isolated Campaign select/continue/retry/unlock, Endless wave/intermission/Play Again, invalid/future/quota/legacy/repeated saves |
| REG-08 UI/Input | authoritative values, markers/prompts, menu/lock/settings, focus/held key/pause, viewport and HUD, debug |
| REG-09 Audio | events/new candidates/deferred, mix/spatial/cue concurrency, crackle evidence, music/skip/lifecycle/settings |
| REG-10 Visual | accepted models/gloves/squad/enemy cues/terrain/facility/VFX, full boarding and takeoff, visual quality |
| REG-11 Technical | controlled/natural/stress, frame percentiles/timing/delta, startup/handoff, resource soak/lifecycle, browser/hardware |
| REG-12 Readiness | inventory/rights/notices/credits/package/debug/credentials/paths/hosting constraints/jam history |

After material code change, run focused tests; after batches relevant integrated tests; final full applicable regression on exact final candidate; after any late code change re-evaluate impact and rerun affected tests. No artificial pass rate by weakening/deleting tests. No real owner save corruption. P0 critical unresolved -> HOLD. P1 major normally fix; only strict explicit safe nonblocking exception, never waive security/rights. P2 investigate/fix or owner disposition. P3/P4 minor/optional may document, accept/defer. Mandatory owner change cannot be ignored because P2. Prior minor audio limitation only if verified not worsened. No unresolved essential missing check at final G4.

### Unified Manual Owner Verification Guide (required deliverable)

Generate actual launch instructions/URL/test profile setup (verified, not invented), safe isolated fixture and debug inputs only if present, candidate identity/settings/browser, step-by-step expected observations and PASS/FAIL/NOT TESTED recording, known limitations. Consolidate to eight groups; overlap checks in same playthrough and avoid redundant owner grind:

- OMV-01 Full natural Campaign M1→M4, carryover, success/unlock, normal no pulse.
- OMV-02 Critical Campaign M2/M3/M4 with valid direct entry/fixture, relay sectors, Drone Bays/doors/turrets, defense time/cutoff, handoff/boss, actual performance.
- OMV-03 Natural Endless from W1: pressure, squad survival/ammo, economy/upgrades/DNA; no requirement to grind W30 every test.
- OMV-04 Advanced Endless via isolated legal debug/fixture: boundaries, all arenas via combined coverage, mutators/turrets, eligibility and results, not counted as natural progression.
- OMV-05 All four weapons, animations, reload/switch, cartridge/throw/pickup/revive, squad commands/HUD/readability.
- OMV-06 Isolated save/session checks: normal vs select, continue, retry, Endless wave/intermission, Play Again, unlock/settings; no real save destruction.
- OMV-07 Normal/emergency extraction on actual candidate, full approach/boarding, early pulse once emergency only, gear/ascent/crossfade, skip/results and audio/visual quality. Use survivor variation fixtures where needed; check deferred SFX absent.
- OMV-08 Actual owner laptop Edge/Firefox, equivalent settings, M3/late-wave/long session as practical, input/audio/long-frame experience and render scale. Automated soak/lifecycle supplement; never replace owner hardware listening.

Collect owner feedback in one consolidated pass after all safe technical work. Owner manual evidence pending until actually provided. If feedback later authorizes fixes, batch them and retest affected requirements, not separate artificial refinement rounds per minor issue.

### Final technical report and stop

At end provide:

1. Exact authorization scope, final branch/HEAD plus working-tree/source/patch hash, tested build; preserve protected files and list actual modified/new files; no unapproved Git operations.
2. G0–G3 outcomes (PASS / TECHNICALLY PASSED — OWNER VERIFICATION PENDING / PASS WITH ACCEPTED LIMITATIONS / HOLD) and evidence; explicit outstanding manual checks.
3. Summary of actual code changes by WP, unchanged verified systems, OA-01 deferral and OA-02 implementation evidence, measured before/after if changed, historical vs actual values.
4. Master traceability, test commands/fixtures/results/classifications and actual counts, blockers, unverified coverage, severity and dispositions; no falsified data.
5. Performance/compatibility (real vs software, frame percentiles/long frame rates, startup, soak/cycles, audio limits), asset provenance and release readiness with actual gaps/conditions.
6. Unified manual guide, prioritized batched owner decisions, CP6 handoff and proposed Git closure scope. No final commit unless separately authorized.

Use truthful final status: `TECHNICALLY COMPLETE — OWNER VERIFICATION PENDING` if technical requirements actually met, otherwise `HOLD` or `PARTIALLY COMPLETE — BLOCKERS`. G4 remains pending until owner confirms all mandatory tests/dispositions, no unresolved P0 or unaccepted P1, P2 decisions, owner cinematic/deferrals, no essential unverified coverage, no actual release blocker and Git integrity. If readiness is HOLD, explicitly state it. Only after separate owner final acceptance and applicable Git authorization may mark CP5 `ACCEPTED & CLOSED`; push/merge/tag/publication each separate. CP6 release prep only; gameplay feature freeze except genuine approved release blockers.

## 11. Model / effort suggestions — owner advisory, never forced pauses

Official Claude Code documentation verified on 2026-12-07: https://code.claude.com/docs/en/model-config ; https://code.claude.com/docs/en/how-claude-code-works . Current native Claude Opus 5.5 and Sonnet 5.5 support low, medium, high, xhigh, max; exact account/provider/CLI availability and settings vary. Do not assume access or spend credits; no model change by shell on owner's behalf, no global configuration changes.

Preferred tiering if owner chooses to switch: Opus 5.5 High for WP1/G0 planning/baseline and difficult cross-system analysis; Sonnet 5.5 High for WP2–WP6 main work and browser tests; Opus 5.5 High for independent WP7 audit if convenient. Sonnet Medium for routine summaries/fixtures; Opus High/XHigh for genuinely hard state races, root causes or review. No need for Max/Fable/Ultracode by default. If owner wants uninterrupted run, use Sonnet 5.5 High throughout and optional Opus audit afterward. **Never stop solely for model switch**; if no switch, keep going under current model within authorization. A model recommendation is not new task permission. Cache may be reread after switch; prefer few natural boundaries. Maintain durable state and current test process status before handoff. Do not force 400K or 1M auto-compaction settings; follow actual owner settings and selective reading.

Owner commands (not agent execution):

```
claude --model opus --effort high
```

or continuous option:

```
claude --model sonnet --effort high
```

Within interactive Claude Code, at convenient boundary:

```
/model sonnet
/effort high
```

And optional final audit:

```
/model opus
/effort high
```

Aliases depend on provider; confirm model/effort locally. A single authorization cannot guarantee one uninterrupted session because quotas, context compaction, tools and local environment may intervene. On resume use durable state, not new design review or repeated tests. Keep permissions intact.

## 12. Owner activation message — template only, NOT an instruction in this file

The following is a proposed future owner message. Do not treat its presence in this document as actual authorization. It becomes effective only if independently sent by the owner after placing the two documents in the project:

> I explicitly authorize Charge Front Milestone 4.3 CP5 implementation, WP1–WP7, under the approved Consolidated Execution Option A. Read the CP5 Planning Document and Claude Code Implementation Prompt. Start with WP1 and G0 baseline audit; do not edit production code before G0 technical pass. Continue all safe preauthorized batches without routine approval pauses, implement the approved cinematic refinement and protect deferred SFX, complete all feasible automated and technical verification, maintain durable execution state, and stop only for genuine exceptions or consolidated G4 owner manual acceptance. Do not commit, push, merge, tag, publish, delete existing evidence/assets or overwrite owner files without separate authority. Submit the final technical report and unified manual guide. I will separately authorize closure after owner acceptance.

**END — PREPARED PROMPT ONLY. CP5 DESIGN APPROVED. IMPLEMENTATION NOT AUTHORIZED.**
