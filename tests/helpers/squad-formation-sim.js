// CP4-C test fixture, evaluated inside the game page (never shipped with the product).
// Drives real SquadMember.update() at a fixed 60 Hz with a deterministic clock while the
// engine is paused. Only navigation/formation clocks are replaced; positions, collision,
// targeting, ammunition and abilities use the product code unchanged.
(() => {
  const S = { t: 0, f: 0, active: false, kept: null, rng: null, rngSeed: 1, rand0: Math.random };
  const dt = 1 / 60;
  const mulberry = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const box = (x0, y0, x1, y1) => ({ x0, y0, x1, y1, topY: 9, bottomY: -100 });
  S.box = box;
  S.live = () => { S.active = false; Math.random = S.rand0; };
  S.begin = (seed = 1) => {
    const nav = window.__cp4nav, form = window.__cp4f;
    S.t = 1000; S.f = 1e6; S.active = true;
    if (!nav.__o) { nav.__o = nav.steer; nav.steer = (a, g, t, fr, d) => nav.__o(a, g, S.active ? S.t : t, S.active ? S.f : fr, d); }
    if (form && !form.__o) { form.__o = form.resolve; form.resolve = (t, fr, ...r) => form.__o(S.active ? S.t : t, S.active ? S.f : fr, ...r); }
    nav.reset(); form?.reset?.();
    Math.random = mulberry(seed);
  };
  S.end = () => { S.active = false; Math.random = S.rand0; if (S.kept) { const all = __cf.solidsForTest(); all.length = 0; all.push(...S.kept); S.kept = null; } };
  S.setup = ({ boxes = [], player = [400, 420], yaw = 0, squad = [], command = 'assist', seed = 1 }) => {
    const c = __cf;
    c.pause(true);
    const all = c.solidsForTest();
    if (!S.kept) S.kept = all.slice();
    all.length = 0; for (const b of boxes) all.push(box(...b));
    c.setNoSpawn(true); c.setNoAggro(true); c.clearTestEnemies(); c.suppressAbilityAutonomy(1e6);
    c.player.pos.x = player[0]; c.player.pos.y = player[1]; c.player.zPos = c.terrainHeight(player[0], player[1]);
    c.player.yaw = yaw; c.player.lastMoveYaw = yaw; c.player.lastSpeed = 5.2; c.player.debugImmortal = true;
    c.squad.forEach((m, i) => {
      // scenarios may mock per-instance methods or tweak the role definition; undo before each fixture
      delete m.acquireTarget; delete m.incomingThreat; if (m.__defOrig) { m.def = m.__defOrig; delete m.__defOrig; }
      const p = squad[i] || [player[0] - 4 - i, player[1]];
      m.pos.set(p[0], p[1]); m.z = c.terrainHeight(p[0], p[1]); m.holdPos.set(p[0], p[1]);
      m.squadNav = null; m.target = null; m.lastSeenTarget = null; m.engageTarget = null; m.lastSeenT = 0;
      m.engageT = 0; m.breakT = 0; m.evadeT = 0; m.evadeCd = 0.5; m.evadePos = null; m.commitT = 0; m.reactionT = 0; m.repositionT = 0;
      m.downed = false; m.hp = m.maxHp; m.shield = m.maxShield; m.mesh.rotation.x = 0; m.aiMode = 'FOLLOW'; m.tacticalT = 0.1 + m.slot * 0.05;
      m.mag = m.magSize; m.reloading = false; m.targetT = 0.2; m.fireT = 0.4;
      for (const k of ['regroup', 'regroupT', 'modeHoldT', 'evadeDebt']) if (k in m) m[k] = k === 'regroup' ? false : 0;
    });
    c.commandSquad(command);
    window.__cp4nav.reset(); window.__cp4f?.reset?.();
    S.begin(seed);
    S.trk = null;
  };
  S.track = () => ({ ticks: 0, maxStep: 0, inSolid: 0, minPair: Infinity, crowdT: 0, stall: [0, 0, 0], stallMax: 0, plansStart: window.__cp4nav.stats().plans, last: null, swapSign: null, swaps: 0, firstFormed: null, evadeTicks: [0, 0, 0], samples: [] });
  // advance n ticks. hook(tick, t) runs before member updates (player motion, events).
  S.step = (n, hook, trk) => {
    const c = __cf, T = trk || (S.trk = S.trk || S.track());
    for (let i = 0; i < n; i++) {
      S.t += dt; S.f++;
      if (hook) hook(T.ticks, S.t - 1000);
      const before = c.squad.map(m => [m.pos.x, m.pos.y]);
      for (const m of c.squad) m.update();
      T.ticks++;
      const live = c.squad.filter(m => !m.downed);
      c.squad.forEach((m, k) => {
        const step = Math.hypot(m.pos.x - before[k][0], m.pos.y - before[k][1]);
        if (!m.downed && step > T.maxStep) T.maxStep = step;
        if (!m.downed && c.insideSolid(m.pos.x, m.pos.y)) T.inSolid++;
        if (m.evadeT > 0) T.evadeTicks[k]++;
        const spot = m.formationSpot();
        const far = !m.downed && Math.hypot(spot.x - m.pos.x, spot.y - m.pos.y) > 6;
        if (far && step < 0.003) { T.stall[k] += dt; T.stallMax = Math.max(T.stallMax, T.stall[k]); } else T.stall[k] = 0;
      });
      let crowd = false;
      for (let a = 0; a < live.length; a++) for (let b = a + 1; b < live.length; b++) {
        const d = Math.hypot(live[a].pos.x - live[b].pos.x, live[a].pos.y - live[b].pos.y);
        T.minPair = Math.min(T.minPair, d); if (d < 1.3) crowd = true;
      }
      T.crowdT = crowd ? T.crowdT + dt : 0; T.crowdMax = Math.max(T.crowdMax || 0, T.crowdT);
      // left/right swap of slot0 vs slot1 relative to travel direction
      const fy = c.player.lastMoveYaw, rx = Math.cos(fy + Math.PI / 2), ry = Math.sin(fy + Math.PI / 2);
      const s0 = c.squad[0], s1 = c.squad[1];
      if (!s0.downed && !s1.downed) {
        const side = Math.sign((s0.pos.x - s1.pos.x) * rx + (s0.pos.y - s1.pos.y) * ry);
        if (side && T.swapSign !== null && side !== T.swapSign && Math.hypot(s0.pos.x - s1.pos.x, s0.pos.y - s1.pos.y) > 1.5) T.swaps++;
        if (side) T.swapSign = side;
      }
    }
    return T;
  };
  S.formed = (tol = 2) => __cf.squad.every(m => m.downed || (() => { const s = m.formationSpot(); return Math.hypot(s.x - m.pos.x, s.y - m.pos.y) <= tol; })());
  S.snap = () => __cf.squad.map(m => { const s = m.formationSpot(); return { n: m.def.name, p: [+m.pos.x.toFixed(2), +m.pos.y.toFixed(2)], spot: [+s.x.toFixed(2), +s.y.toFixed(2)], mode: m.aiMode, down: m.downed, tgt: !!m.target, evade: m.evadeT > 0 }; });
  S.walkPlayer = (speed, yaw) => { const p = __cf.player; p.lastMoveYaw = yaw; p.lastSpeed = speed; p.yaw = yaw; p.pos.x += Math.cos(yaw) * speed * dt; p.pos.y += Math.sin(yaw) * speed * dt; p.zPos = __cf.terrainHeight(p.pos.x, p.pos.y); };
  S.dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  window.__sim = S;
})();
