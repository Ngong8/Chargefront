// CP4-C deterministic scenarios (evaluated in the game page). Each returns metrics only; the
// Node runner owns the assertions so the same scenario can be recorded against the pre-change
// build. Uses window.__sim from squad-formation-sim.js. Geometry: all authored solids are removed
// and replaced by explicit boxes so every wall is known; terrain, collision and AI are the product's.
(() => {
  const S = window.__sim, c = () => __cf, R = (v, n = 2) => +v.toFixed(n);
  const scatter = [[372, 398], [368, 420], [374, 441]];
  const corridorBoxes = [[430, 412, 480, 418], [430, 422, 480, 428]];
  const doorBoxes = [[430, 400, 432, 418.5], [430, 421.5, 432, 440]];
  // Walk the player east from `x0` at 5.2 m/s until `x1`, then stand `rest` seconds.
  function walkAndRest({ boxes, x0 = 400, x1 = 441, rest = 8, squad = scatter, y = 420, settle = 0, command = 'assist', exitX = null, extra = null }) {
    S.setup({ boxes, player: [x0, y], yaw: 0, squad, command });
    const T = S.track(), start = c().player.pos.x;
    const out = { formedAt: null, exitAt: null, minSpotGap: Infinity, compressedTicks: 0, widthSamples: [], slotInSolidTicks: 0, widest: 0, regroupAt: null };
    const total = Math.round((settle + (x1 - x0) / 5.2 + rest) * 60), walkFrom = settle * 60;
    S.step(total, (tick, t) => {
      const p = c().player;
      if (tick >= walkFrom && p.pos.x < x1) S.walkPlayer(5.2, 0);
      else if (tick >= walkFrom) { p.lastSpeed = 0; }
    }, T);
    // metrics are sampled after the fact for simplicity; per-tick facts come from the tracker
    return { T, out, snap: S.snap() };
  }

  const P = {};
  // ----- 1 open-area recovery -------------------------------------------------------------
  P.openRecovery = () => {
    S.setup({ boxes: [], player: [400, 420], yaw: 0, squad: scatter, command: 'assist' });
    const T = S.track(); let formedAt = null, slotSolid = 0, spotJump = 0, lastSpots = null, t0 = performance.now();
    S.step(60 * 20, (tick, t) => {
      const walking = tick < 60 * 8;
      if (walking) S.walkPlayer(5.2, 0); else c().player.lastSpeed = 5.2;
      const spots = c().squad.map(m => m.formationSpot());
      for (const s of spots) if (c().insideSolid(s.x, s.y)) slotSolid++;
      if (lastSpots) for (let i = 0; i < 3; i++) spotJump = Math.max(spotJump, S.dist(spots[i], lastSpots[i]) - (walking ? 5.2 / 60 : 0));
      lastSpots = spots;
      if (formedAt === null && tick > 60 && S.formed(2.2)) formedAt = R(t);
    }, T);
    const p = c().player.pos, stats = window.__cp4nav.stats();
    return { formedAt, swaps: T.swaps, maxStep: R(T.maxStep, 3), inSolid: T.inSolid, slotSolid, spotJump: R(spotJump, 3), plans: stats.plans - T.plansStart, stallMax: R(T.stallMax), minPair: R(T.minPair), final: S.snap(), player: [R(p.x), R(p.y)] };
  };
  // ----- 2/3 corridor and doorway: compress, pass, expand -----------------------------------
  function passage(boxes, y, exitX, label) {
    S.setup({ boxes, player: [405, y], yaw: 0, squad: [[392, y - 6], [388, y], [392, y + 6]], command: 'assist' });
    const T = S.track(); let exitAt = null, slotSolid = 0, inPassMinPair = Infinity, widthAfter = null, expandedAt = null, exitTime = null, compressed = 0, maxLateral = 0;
    const settle = 60 * 5, walkTicks = Math.round((exitX + 22 - 405) / 5.2 * 60), rest = 60 * 10;
    const rawLateral = 5.6; let widthAtExit = null;
    S.step(settle + walkTicks + rest, (tick, t) => {
      const p = c().player;
      if (tick >= settle && p.pos.x < exitX + 22) S.walkPlayer(5.2, 0); else if (tick >= settle) p.lastSpeed = 0;
      const spots = c().squad.map(m => m.formationSpot());
      for (const s of spots) if (c().insideSolid(s.x, s.y)) slotSolid++;
      const lateral = Math.abs((spots[0].x - spots[1].x) * Math.cos(Math.PI / 2) + (spots[0].y - spots[1].y) * Math.sin(Math.PI / 2));
      if (lateral < rawLateral * 0.6) compressed++;
      const xs = c().squad.map(m => m.pos.x);
      if (exitAt === null && xs.every(x => x > exitX + 3)) exitAt = R(t);
      const inside = c().squad.filter(m => m.pos.x > 429 && m.pos.x < 481 && Math.abs(m.pos.y - y) < 4);
      for (let a = 0; a < inside.length; a++) for (let b = a + 1; b < inside.length; b++) inPassMinPair = Math.min(inPassMinPair, S.dist(inside[a].pos, inside[b].pos));
      if (exitTime === null && p.pos.x > exitX + 4) { exitTime = t; widthAtExit = lateral; }
      if (exitTime !== null && expandedAt === null && lateral >= rawLateral * 0.9) expandedAt = R(t - exitTime);
      maxLateral = Math.max(maxLateral, lateral);
    }, T);
    return { label, exitAt, slotSolid, compressedTicks: compressed, expandedAfterExit: expandedAt, maxLateral: R(maxLateral), widthAtExit: widthAtExit === null ? null : R(widthAtExit),
      crowdMax: R(T.crowdMax || 0), minPairInPassage: R(inPassMinPair === Infinity ? 99 : inPassMinPair), stallMax: R(T.stallMax), swaps: T.swaps, maxStep: R(T.maxStep, 3), inSolid: T.inSolid,
      plans: window.__cp4nav.stats().plans - T.plansStart, final: S.snap() };
  }
  P.corridor = () => passage(corridorBoxes, 420, 480, 'corridor');
  P.doorway = () => passage(doorBoxes, 420, 432, 'doorway');
  P.corridorNarrow = () => passage([[430, 412, 480, 418.8], [430, 421.2, 480, 428]], 420, 480, 'corridorNarrow');
  P.doorwayNarrow = () => passage([[430, 400, 432, 418.8], [430, 421.2, 432, 440]], 420, 432, 'doorwayNarrow');
  // ----- 7 combat to follow ----------------------------------------------------------------
  function enemyAt(dx, dy) { const e = c().spawnTestEnemy('brute', dx, dy); e.hp = e.maxHp = 1e9; e.speed = 0; e.attackT = 1e9; e.spitT = 1e9; e.specialT = 1e9; e.aggroT = 0; return e; }
  P.combatToFollow = () => {
    S.setup({ boxes: [], player: [400, 420], yaw: 0, squad: [[394, 416], [394, 424], [391, 420]], command: 'assist' });
    c().setNoAggro(false);
    const T = S.track(), out = {};
    const e = enemyAt(26, 0); e.speed = 0;
    let engagedTicks = 0, modes = new Set(), modeChanges = 0, lastMode = [null, null, null];
    S.step(60 * 6, () => { c().squad.forEach((m, i) => { if (m.target) engagedTicks++; if (lastMode[i] !== m.aiMode) { if (lastMode[i]) modeChanges++; lastMode[i] = m.aiMode; } }); }, T);
    out.engagedTicks = engagedTicks; out.engagedSnap = S.snap();
    out.spacingAtEngage = c().squad.map(m => R(S.dist(m.pos, e.pos)));
    // lost target: remove enemy, then the player leaves
    c().clearTestEnemies();
    let tRegroup = null, step0 = T.ticks;
    S.step(60 * 25, (tick, t) => {
      const walking = tick - step0 > 60 * 1 && tick - step0 < 60 * 1 + 60 * 8;
      if (walking) S.walkPlayer(5.2, 0); else if (tick - step0 >= 60 * 9) c().player.lastSpeed = 0;
      if (tRegroup === null && tick - step0 > 60 * 9 && S.formed(2.5)) tRegroup = R((tick - step0) / 60 - 9);
    }, T);
    out.regroupAfterStop = tRegroup; out.modesEnd = c().squad.map(m => m.aiMode); out.maxStep = R(T.maxStep, 3); out.inSolid = T.inSolid; out.modeChanges = modeChanges;
    out.final = S.snap(); out.plans = window.__cp4nav.stats().plans - T.plansStart; out.lastSeenCleared = c().squad.every(m => !m.lastSeenTarget);
    return out;
  };
  P.playerLeavesDuringEngagement = () => {
    S.setup({ boxes: [], player: [400, 420], yaw: 0, squad: [[394, 416], [394, 424], [391, 420]], command: 'assist' });
    c().setNoAggro(false);
    const T = S.track(), e = enemyAt(24, 0);
    S.step(60 * 4, null, T);
    const engagedBefore = c().squad.filter(m => m.target).length;
    let tAllNear = null, farthest = 0, disengagedAt = [null, null, null], step0 = T.ticks;
    S.step(60 * 40, (tick, t) => {
      const s = tick - step0;
      if (s < 60 * 20) S.walkPlayer(5.2, Math.PI);      // away from the enemy (west)
      else c().player.lastSpeed = 0;
      c().squad.forEach((m, i) => { if (disengagedAt[i] === null && !m.target && s > 10) disengagedAt[i] = R(s / 60); });
      const d = c().squad.map(m => S.dist(m.pos, c().player.pos));
      farthest = Math.max(farthest, ...d);
      if (tAllNear === null && s > 60 * 2 && d.every(v => v < 9)) tAllNear = R(s / 60);
    }, T);
    return { engagedBefore, tAllNear, farthest: R(farthest), disengagedAt, final: S.snap(), maxStep: R(T.maxStep, 3), inSolid: T.inSolid, stallMax: R(T.stallMax) };
  };
  P.pursuitMemory = () => {
    S.setup({ boxes: [], player: [400, 420], yaw: 0, squad: [[394, 416], [394, 424], [391, 420]], command: 'assist' });
    const T = S.track(), m = c().squad[2];
    // an obsolete last-seen position 35 m north of the squad; pursuit must expire (2.5 s) then regroup
    m.lastSeenTarget = { x: m.pos.x, y: m.pos.y + 35 }; m.lastSeenT = 2.5;
    let ended = null, maxAway = 0;
    S.step(60 * 12, (tick, t) => { if (ended === null && !m.lastSeenTarget) ended = R(t); maxAway = Math.max(maxAway, m.pos.y - 420); }, T);
    const out = { pursuitEndedAt: ended, maxNorth: R(maxAway), formedAfter: S.formed(2.5), final: S.snap() };
    // player moves away while pursuit memory is live: pursuit must not drag the member away from the player
    S.setup({ boxes: [], player: [400, 420], yaw: 0, squad: [[394, 416], [394, 424], [391, 420]], command: 'assist' });
    const m2 = c().squad[2]; m2.lastSeenTarget = { x: m2.pos.x - 30, y: m2.pos.y }; m2.lastSeenT = 2.5;
    const T2 = S.track(); let maxD = 0;
    S.step(60 * 6, (tick) => { S.walkPlayer(5.2, 0); maxD = Math.max(maxD, S.dist(m2.pos, c().player.pos)); }, T2);
    out.playerAwayMaxDist = R(maxD); out.playerAwayFinalDist = R(S.dist(m2.pos, c().player.pos));
    return out;
  };
  // ----- 8 evasion / tether -----------------------------------------------------------------
  P.evasionTether = () => {
    const res = {};
    // (a) a persistent hazard beside a straggler 75 m behind the player (beyond the 58 m limit)
    S.setup({ boxes: [], player: [400, 420], yaw: 0, squad: [[394, 416], [330, 420], [391, 420]], command: 'assist', seed: 5 });
    const m = c().squad[1]; m.incomingThreat = () => ({ x: m.pos.x + 3.2, y: m.pos.y + 0.6 }); m.__defOrig = m.def; m.def = Object.freeze({ ...m.def, combat: { ...m.def.combat, evadeChance: 1 } });
    const d0 = S.dist(m.pos, c().player.pos), T = S.track();
    S.step(60 * 12, () => { c().player.lastSpeed = 0; }, T);
    res.tetherFarProgress = R(d0 - S.dist(m.pos, c().player.pos)); res.tetherFarEvadeTicks = T.evadeTicks[1]; res.tetherFarFinal = R(S.dist(m.pos, c().player.pos));
    // (b) hazard continuously present near a member inside range: evasion duty cycle must stay bounded
    S.setup({ boxes: [], player: [400, 420], yaw: 0, squad: [[394, 416], [394, 424], [391, 420]], command: 'assist', seed: 9 });
    const v = c().squad[1]; v.incomingThreat = () => ({ x: v.pos.x + 2.5, y: v.pos.y }); v.__defOrig = v.def; v.def = Object.freeze({ ...v.def, combat: { ...v.def.combat, evadeChance: 1 } });
    const T2 = S.track(); S.step(60 * 20, () => { c().player.lastSpeed = 0; }, T2);
    res.dutyCycle = R(T2.evadeTicks[1] / T2.ticks, 3);
    // (c) evasion with a cached detour route: planning must not restart after every evasion
    S.setup({ boxes: [[420, 408, 424, 432]], player: [440, 420], yaw: 0, squad: [[410, 420], [410, 424], [410, 416]], command: 'assist', seed: 11 });
    const w = c().squad[0]; let on = false; w.incomingThreat = () => on ? { x: w.pos.x - 2, y: w.pos.y } : null;
    w.__defOrig = w.def; w.def = Object.freeze({ ...w.def, combat: { ...w.def.combat, evadeChance: 1 } });
    const T3 = S.track(), stats0 = window.__cp4nav.stats().plans;
    S.step(60 * 22, (tick, t) => { c().player.lastSpeed = 0; on = (tick % 90) > 40 && (tick % 90) < 52; }, T3);
    res.detourPlans = window.__cp4nav.stats().plans - stats0; res.detourEvades = T3.evadeTicks[0]; res.detourInSolid = T3.inSolid;
    res.detourArrived = S.dist(w.pos, w.formationSpot()) < 5; res.detourEnd = [R(w.pos.x), R(w.pos.y), R(w.formationSpot().x), R(w.formationSpot().y)];
    return res;
  };
  // ----- 9 down/revive under HOLD --------------------------------------------------------------
  P.holdRevive = () => {
    S.setup({ boxes: [], player: [400, 420], yaw: 0, squad: [[394, 416], [394, 424], [391, 420]], command: 'assist' });
    const T = S.track(), m = c().squad[1];
    // The squad follows the player 40 m east (the spawn-time holdPos stays behind), then member 1 falls.
    S.step(60 * 8, () => S.walkPlayer(5.2, 0), T);
    c().player.lastSpeed = 0;
    S.step(60 * 4, null, T);
    const fell = { x: m.pos.x, y: m.pos.y };
    m.hp = 0; m.downed = true;
    window.__cp4cmd('hold');                       // the real command handler used by the native 6 key
    const anchorAtHold = { x: m.holdPos.x, y: m.holdPos.y };
    S.step(60 * 3, null, T);
    const holdBefore = c().squad.map(s => [R(s.pos.x), R(s.pos.y)]);
    // the commander walks to the downed member and revives them; the squad stays under HOLD
    c().player.pos.x = fell.x + 1.5; c().player.pos.y = fell.y;
    m.revive();
    const reviveAt = { x: m.pos.x, y: m.pos.y };
    let maxDeparture = 0;
    S.step(60 * 14, () => { maxDeparture = Math.max(maxDeparture, S.dist(m.pos, reviveAt)); }, T);
    return { fell: { x: R(fell.x), y: R(fell.y) }, anchorAtHold: { x: R(anchorAtHold.x), y: R(anchorAtHold.y) }, staleDistance: R(S.dist(anchorAtHold, fell)),
      endPos: [R(m.pos.x), R(m.pos.y)], maxDeparture: R(maxDeparture), anchorAfter: [R(m.holdPos.x), R(m.holdPos.y)], others: c().squad.map(s => [R(s.pos.x), R(s.pos.y)]),
      holdBefore, mode: m.aiMode, maxStep: R(T.maxStep, 3), inSolid: T.inSolid };
  };
  // ----- mode flicker: a target that appears/disappears must not oscillate state or formation ----
  P.modeFlicker = () => {
    S.setup({ boxes: [], player: [400, 420], yaw: 0, squad: [[396.6, 417.2], [396.6, 422.8], [393.2, 420]], command: 'assist' });
    c().setNoAggro(false);
    const e = enemyAt(30, 0), T = S.track();
    for (const m of c().squad) m.acquireTarget = function () { this.target = Math.floor(S.t * 3.3) % 2 ? e : null; };
    let changes = [0, 0, 0], last = [null, null, null], lastSpots = null, spotJump = 0, spotTravel = 0;
    S.step(60 * 12, () => {
      c().squad.forEach((m, i) => { if (last[i] && last[i] !== m.aiMode) changes[i]++; last[i] = m.aiMode; });
      const spots = c().squad.map(m => m.formationSpot());
      if (lastSpots) for (let i = 0; i < 3; i++) { const d = S.dist(spots[i], lastSpots[i]); spotJump = Math.max(spotJump, d); spotTravel += d; }
      lastSpots = spots;
    }, T);
    return { modeChanges: changes, spotJump: R(spotJump, 3), spotTravel: R(spotTravel), maxStep: R(T.maxStep, 3), inSolid: T.inSolid, final: S.snap() };
  };
  // ----- 10 role spacing (Campaign defaults / Endless weapons) -----------------------------------
  P.roleSpacing = (enemyDist = 30) => {
    S.setup({ boxes: [], player: [400, 420], yaw: 0, squad: [[394, 416], [394, 424], [391, 420]], command: 'assist' });
    c().setNoAggro(false);
    const e = enemyAt(enemyDist, 0), T = S.track();
    const trace = [], sum = [0, 0, 0], n = [0, 0, 0];
    S.step(60 * 14, (tick) => { c().squad.forEach((m, i) => { if (m.target && !m.reloading && m.engageT > 4) { sum[i] += S.dist(m.pos, e.pos); n[i]++; } }); if (tick % 60 === 0) trace.push(c().squad.map(m => [R(m.pos.x, 1), R(m.pos.y, 1), m.aiMode[0], m.target ? 1 : 0, m.evadeT > 0 ? 1 : 0, m.reloading ? 1 : 0])); }, T);
    const dist = c().squad.map(m => R(S.dist(m.pos, e.pos))), pref = c().squad.map(m => m.def.combat.preferredRange);
    return { mode: c().mode, names: c().squad.map(m => m.def.name), preferred: pref, distance: dist, weapon: c().squad.map(m => m.def.weapon || null), engagedMean: sum.map((v, i) => n[i] ? R(v / n[i]) : null), engagedTicks: n, trace, engaged: c().squad.map(m => !!m.target), mags: c().squad.map(m => m.mag), maxStep: R(T.maxStep, 3), inSolid: T.inSolid };
  };
  // ----- role-aware combat spot: preferred spot blocked by a pillar ------------------------------
  P.combatSpotBlocked = () => {
    S.setup({ boxes: [[417, 411, 420, 414.7]], player: [400, 420], yaw: 0, squad: [[394, 406], [394, 430], [391, 420]], command: 'assist' });
    c().setNoAggro(false);
    const e = enemyAt(30, 0), T = S.track(); let losTicks = 0;
    S.step(60 * 6, () => { if (c().squad[0].target) losTicks++; }, T);
    const rook = c().squad[0];
    return { rookDistance: R(S.dist(rook.pos, e.pos)), rookTargetTicks: losTicks, rookMag: rook.mag, rookSpot: [R(rook.combatSpot.x), R(rook.combatSpot.y)], inSolid: T.inSolid, maxStep: R(T.maxStep, 3) };
  };
  // ----- regroup after a defended objective ends -------------------------------------------------
  P.defenseRegroup = () => {
    const NAMES = ['PREVIEW', 'DEPLOY', 'MOVE_R1', 'DEFEND_R1', 'MOVE_R2', 'DEFEND_R2', 'MOVE_R3', 'DEFEND_R3', 'MOVE_FAC', 'SEARCH', 'FINALE', 'DONE', 'DEAD', 'ENDLESS', 'M1_MOVE_FAC', 'M1_INVESTIGATE', 'M1_RESTORE_POWER', 'M1_COMMAND', 'M2_CONFIRM', 'M3_ENTER_LAB', 'M3_REACH_SECURITY', 'M3_OVERRIDE', 'M3_REACH_SAMPLE', 'M3_STABILIZE', 'M4_BREAK_CONTACT', 'M4_REACH_LZ', 'M4_CALL_EXTRACTION', 'M4_HOLD_LZ', 'M4_BOARD', 'M4_DEPART'];
    const prev = NAMES.indexOf(c().phaseName);
    try {
      S.setup({ boxes: [], player: [400, 420], yaw: 0, squad: [[394, 416], [394, 424], [391, 420]], command: 'assist' });
      c().setPhase(NAMES.indexOf('FINALE'));
      const oo = window.__cp4obj(), o = oo && { x: oo.x, y: oo.y }; if (!o) return { error: 'no objective anchor' };
      const p = c().player; p.pos.x = o.x + 30; p.pos.y = o.y; p.zPos = c().terrainHeight(p.pos.x, p.pos.y); p.lastMoveYaw = 0;
      c().squad.forEach((m, i) => { m.pos.set(o.x + 7 * Math.cos(0.45 + i * 2.1), o.y + 7 * Math.sin(0.45 + i * 2.1)); m.z = c().terrainHeight(m.pos.x, m.pos.y); m.squadNav = null; });
      const T = S.track(), modes = [new Set(), new Set(), new Set()]; let defendSeen = false, formedAt = null, regroupSeen = false, recoverSeen = false, walkStart = null;
      S.step(60 * 6, () => c().squad.forEach((m, i) => { modes[i].add(m.aiMode); if (m.aiMode === 'DEFEND_OBJECTIVE') defendSeen = true; }), T);
      c().setPhase(prev);                                   // the defense ends...
      const start = T.ticks;                                // ...and the commander moves on
      S.step(60 * 26, (tick, t) => {
        const s = tick - start;
        if (s < 60 * 9) S.walkPlayer(5.2, 0); else p.lastSpeed = 0;
        c().squad.forEach((m, i) => { modes[i].add(m.aiMode); if (m.arb?.regroup) regroupSeen = true; if (m.aiMode === 'RECOVER') recoverSeen = true; });
        if (formedAt === null && s > 60 * 9 && S.formed(2.5)) formedAt = R(s / 60 - 9);
      }, T);
      return { defendSeen, regroupSeen, recoverSeen, modesSeen: modes.map(m => [...m]), formedAfterStop: formedAt, finalModes: c().squad.map(m => m.aiMode), maxStep: R(T.maxStep, 3), inSolid: T.inSolid, info: c().formationInfo?.().members };
    } finally { c().setPhase(prev); }
  };
  // ----- HOLD -> ASSIST with separation: regroup latch and bounded route planning ------------------
  P.holdToAssistOpen = () => {
    S.setup({ boxes: [], player: [400, 420], yaw: 0, squad: [[394, 416], [394, 424], [391, 420]], command: 'hold' });
    const T = S.track(); let tNear = null, modes = [new Set(), new Set(), new Set()];
    window.__cp4cmd('hold');
    S.step(60 * 2, () => {}, T);
    c().player.pos.x += 60; c().player.lastMoveYaw = 0;
    const holdDrift = c().squad.map(m => R(S.dist(m.pos, m.holdPos)));
    window.__cp4cmd('assist');
    const t0 = T.ticks, plans0 = window.__cp4nav.stats().plans;
    S.step(60 * 25, (tick, t) => {
      c().squad.forEach((m, i) => modes[i].add(m.aiMode));
      if (tNear === null && c().squad.every(m => S.dist(m.pos, c().player.pos) < 9)) tNear = R((tick - t0) / 60);
    }, T);
    return { holdDrift, regroupS: tNear, modesSeen: modes.map(m => [...m]), plans: window.__cp4nav.stats().plans - plans0, maxStep: R(T.maxStep, 3), inSolid: T.inSolid, final: S.snap() };
  };
  // ----- down -> revive under ASSIST: formation recovery ------------------------------------------
  P.reviveAssist = () => {
    S.setup({ boxes: [], player: [400, 420], yaw: 0, squad: [[394, 416], [394, 424], [391, 420]], command: 'assist' });
    const T = S.track(), m = c().squad[1];
    S.step(60 * 4, () => S.walkPlayer(5.2, 0), T);
    m.hp = 0; m.downed = true; const fell = { x: m.pos.x, y: m.pos.y };
    S.step(60 * 8, () => S.walkPlayer(5.2, 0), T);                    // the rest of the squad moves on 40 m
    const gap = S.dist(m.pos, c().player.pos);
    m.revive(); let formedAt = null, regroupSeen = false, recoverSeen = false; const t0 = T.ticks, modes = new Set();
    S.step(60 * 25, (tick) => { const s = tick - t0; if (s < 60 * 3) S.walkPlayer(5.2, 0); else c().player.lastSpeed = 0;
      modes.add(m.aiMode); if (m.arb?.regroup) regroupSeen = true; if (m.aiMode === 'RECOVER') recoverSeen = true;
      const sp = m.formationSpot(); if (formedAt === null && S.dist(sp, m.pos) < 2.5) formedAt = R(s / 60); }, T);
    return { gapAtRevive: R(gap), fell: [R(fell.x), R(fell.y)], formedAfterRevive: formedAt, regroupSeen, recoverSeen, modesSeen: [...modes], finalMode: m.aiMode, holdAnchor: [R(m.holdPos.x), R(m.holdPos.y)], maxStep: R(T.maxStep, 3), inSolid: T.inSolid, final: S.snap() };
  };
  // ----- combat begins while following, then ends while the squad is spread out ---------------------
  P.combatDuringFollow = () => {
    S.setup({ boxes: [], player: [400, 420], yaw: 0, squad: [[396.6, 417.2], [396.6, 422.8], [393.2, 420]], command: 'assist' });
    c().setNoAggro(false);
    const T = S.track(); let e = null, spawned = false, engaged = false, endedAt = null, formedAt = null; const changes = [0, 0, 0], last = [null, null, null];
    S.step(60 * 24, (tick, t) => {
      if (t < 12) S.walkPlayer(5.2, 0); else if (t < 13) c().player.lastSpeed = 5.2; else if (t < 17) S.walkPlayer(5.2, 0); else c().player.lastSpeed = 0;
      if (!spawned && t > 3) { spawned = true; e = enemyAt(c().player.pos.x - 400 + 28, 0); }
      if (e && c().squad.some(m => m.target)) engaged = true;
      if (e && t > 8) { c().clearTestEnemies(); e = null; endedAt = t; }
      c().squad.forEach((m, i) => { if (last[i] && last[i] !== m.aiMode) changes[i]++; last[i] = m.aiMode; });
      if (endedAt !== null && formedAt === null && t > 17 && S.formed(2.5)) formedAt = R(t - 17);
    }, T);
    return { engaged, endedAt: endedAt && R(endedAt), formedAfterStop: formedAt, modeChanges: changes, finalModes: c().squad.map(m => m.aiMode), maxStep: R(T.maxStep, 3), inSolid: T.inSolid, plans: window.__cp4nav.stats().plans - T.plansStart, stallMax: R(T.stallMax) };
  };
  // ----- player reverses direction: no swapping through the commander, bounded detour ---------------
  P.reversal = () => {
    S.setup({ boxes: [], player: [400, 420], yaw: 0, squad: [[396.6, 417.2], [396.6, 422.8], [393.2, 420]], command: 'assist' });
    const T = S.track(); let minPlayer = Infinity, formedAt = null, path = [0, 0, 0], last = null;
    const P0 = c().squad.map(m => [m.pos.x, m.pos.y]); last = P0;
    S.step(60 * 30, (tick, t) => {
      if (t < 6) S.walkPlayer(5.2, 0); else if (t < 12) S.walkPlayer(5.2, Math.PI); else if (t < 17) S.walkPlayer(5.2, 0); else c().player.lastSpeed = 0;
      if (t > 6) c().squad.forEach((m, i) => { minPlayer = Math.min(minPlayer, S.dist(m.pos, c().player.pos)); });
      c().squad.forEach((m, i) => { path[i] += S.dist(m.pos, { x: last[i][0], y: last[i][1] }); });
      last = c().squad.map(m => [m.pos.x, m.pos.y]);
      if (formedAt === null && t > 17 && S.formed(2.5)) formedAt = R(t - 17);
    }, T);
    return { minPlayerDist: R(minPlayer), memberPath: path.map(v => R(v, 1)), swaps: T.swaps, formedAfterStop: formedAt, maxStep: R(T.maxStep, 3), inSolid: T.inSolid, stallMax: R(T.stallMax), plans: window.__cp4nav.stats().plans - T.plansStart };
  };
  window.__scn = P; window.__scnBoxes = { corridorBoxes, doorBoxes };
})();
