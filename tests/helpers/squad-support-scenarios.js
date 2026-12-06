// CP4-D scenarios evaluated in the game page (test fixtures only). Uses window.__sim (CP4-C stepping helper).
(() => {
  const S = window.__sim, c = () => __cf, R = (v, n = 2) => +v.toFixed(n);
  const mulberry = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const th = (x, y) => c().terrainHeight(x, y);
  // Ground truth for "would the bolt reach the target": dense (0.5 m) sampling, bolt dies below terrain + 0.12.
  const truthBlocked = (ax, ay, az, bx, by, bz) => { const d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d / 0.5); for (let i = 1; i < n; i++) { const t = i / n; if (az + (bz - az) * t < th(ax + (bx - ax) * t, ay + (by - ay) * t) + 0.12) return true; } return false; };
  const oldAuthorized = (ax, ay, az, bx, by, bz) => !window.__cp4blocks(ax, ay, az, bx, by, bz, 0.1, null) && window.__cp4los(ax, ay, bx, by, 0.6);
  const aimZ = type => type === 'boss' ? 2.4 : type === 'drone' ? 1.2 : 0.8;
  const P = {};
  // ---- classify random lanes in the real terrain ---------------------------------------------------------
  P.scanLanes = (seed, count, cx, cy, spread) => {
    S.setup({ boxes: [], player: [cx, cy], yaw: 0, squad: [[cx, cy], [cx + 1, cy], [cx + 2, cy]], command: 'hold', seed });
    const rng = mulberry(seed), lanes = { clear: [], defect: [], blocked: [] }, counts = { total: 0, oldAuthorized: 0, trulyBlocked: 0, defect: 0, falseBlock: 0, elevatedDefect: 0 };
    for (let i = 0; i < count; i++) {
      const ax = cx + (rng() - .5) * spread, ay = cy + (rng() - .5) * spread, ang = rng() * Math.PI * 2, d = 14 + rng() * 32;
      const bx = ax + Math.cos(ang) * d, by = ay + Math.sin(ang) * d, az = th(ax, ay) + 1.25, bz = th(bx, by) + aimZ('brute');
      if (bx < 6 || by < 6 || bx > 700 || by > 700) continue;
      counts.total++;
      const old = oldAuthorized(ax, ay, az, bx, by, bz), truth = truthBlocked(ax, ay, az, bx, by, bz);
      if (old) counts.oldAuthorized++; if (truth) counts.trulyBlocked++;
      const lane = { ax: R(ax), ay: R(ay), bx: R(bx), by: R(by), dz: R(bz - az) };
      if (old && truth) { counts.defect++; if (bz - az > 2.5) counts.elevatedDefect++; if (lanes.defect.length < 12) lanes.defect.push(lane); }
      else if (old && !truth) { if (lanes.clear.length < 12) lanes.clear.push(lane); }
      else if (!old && truth) { if (lanes.blocked.length < 12) lanes.blocked.push(lane); }
    }
    S.end();
    return { lanes, counts };
  };
  // ---- fire one shot over a lane; report ammunition, shots and damage ------------------------------------
  function arena(lane, who, wallBoxes) {
    S.setup({ boxes: wallBoxes || [], player: [lane.ax, lane.ay], yaw: Math.atan2(lane.by - lane.ay, lane.bx - lane.ax), squad: [[lane.ax, lane.ay], [lane.ax - 30, lane.ay - 30], [lane.ax - 33, lane.ay - 30]], command: 'hold', seed: 3 });
    const m = c().squad[who];
    if (who !== 0) { m.pos.set(lane.ax, lane.ay); m.z = th(lane.ax, lane.ay); m.holdPos.set(lane.ax, lane.ay); c().squad[0].pos.set(lane.ax - 30, lane.ay - 30); c().squad[0].holdPos.set(lane.ax - 30, lane.ay - 30); }
    const e = c().spawnTestEnemy('brute', lane.bx - lane.ax, lane.by - lane.ay); e.hp = e.maxHp = 1e6; e.speed = 0; e.attackT = e.spitT = e.specialT = 1e9;
    return { m, e };
  }
  P.shootOnce = (lane, who, wall) => {
    const { m, e } = arena(lane, who, wall);
    m.target = e; m.fireT = 0; m.reactionT = 0; m.reloading = false;
    // CP4-G-R2: this isolated LOS probe starts with a deliberately aligned shooter.
    m.angle=-Math.atan2(e.pos.y-m.pos.y,e.pos.x-m.pos.x);const rifle=m.mesh.getObjectByName('squadRifle');
    if(rifle)rifle.rotation.y=-Math.atan2(e.z+aimZ(e.type)-m.z-1.25,Math.hypot(e.pos.x-m.pos.x,e.pos.y-m.pos.y));
    const mag0 = m.mag, shots0 = c().shots.length, hp0 = e.hp;
    // Isolate LOS authorization from renderer UUID RNG consumption and pellet spread.
    const shotRandom=Math.random;Math.random=()=>.5;try{m.shoot();}finally{Math.random=shotRandom;}
    const spawned = c().shots.length - shots0;
    for (let i = 0; i < 90; i++) window.__cp4updShots(1 / 60);
    const row = { member: m.def.name, magSpent: mag0 - m.mag, shotsSpawned: spawned, damage: R(hp0 - e.hp, 1), blockedCount: m.fireMem?.blocked ?? null };
    c().clearTestEnemies(); S.end();
    return row;
  };
  // ---- continuous combat across a defect lane ---------------------------------------------------------------
  P.sustained = (lane, who, command, seconds) => {
    const { m, e } = arena(lane, who);
    c().commandSquad(command); c().setNoAggro(false);
    const mags0 = c().squad.map(x => x.mag), res0 = c().squad.map(x => x.reserve);
    const blocked0 = m.fireMem?.blocked ?? 0;   // the counter is cumulative per squad member; report this run's attempts
    let engagedTicks = 0, shotsSeen = 0, hp0 = e.hp, moved = 0, last = { x: m.pos.x, y: m.pos.y };
    const T = S.track(), trace = [];
    S.step(Math.round(seconds * 60), (tick) => {
      if (tick % 30 === 0) trace.push([R(m.pos.x, 1), R(m.pos.y, 1), m.target === e ? 1 : 0, m.fireMem?.blocked ?? -1, m.mag, R(m.combatSpot.x, 1), R(m.combatSpot.y, 1), m.aiMode[0]]);
      if (m.target === e) engagedTicks++;
      shotsSeen = Math.max(shotsSeen, c().shots.length);
      window.__cp4updShots(1 / 60);
      moved += Math.hypot(m.pos.x - last.x, m.pos.y - last.y); last = { x: m.pos.x, y: m.pos.y };
    }, T);
    const row = { member: m.def.name, command, magSpent: mags0[who] - m.mag, reservesSpent: res0[who] - m.reserve, damage: R(hp0 - e.hp, 1), engagedTicks, blocked: m.fireMem ? m.fireMem.blocked - blocked0 : null, moved: R(moved), maxStep: R(T.maxStep, 3), inSolid: T.inSolid,
      trace, shotsPerDamage: hp0 - e.hp > 0 ? R((mags0[who] - m.mag) / (hp0 - e.hp), 3) : null };
    c().clearTestEnemies(); S.end();
    return row;
  };
  P.wallBox = (lane, height) => {
    const mx = (lane.ax + lane.bx) / 2, my = (lane.ay + lane.by) / 2;
    return [[mx - 1.5, my - 12, mx + 1.5, my + 12]];
  };
  window.__scnD = P; window.__laneTools = { truthBlocked, oldAuthorized };
})();
