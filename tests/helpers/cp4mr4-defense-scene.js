/* CP4-M-R4 squad self-defence playtest staging. Runs in the production module scope via the loopback review server;
   real game loop, real attacks and shots. Loaded after cp4l-review-scene.js (__lLoad). */
const Q = { log: null };
{
    const shoot = SquadMember.prototype.shoot, hit = SquadMember.prototype.takeDamage;
    SquadMember.prototype.shoot = function () { const m = this.mag; shoot.call(this); if (Q.log && this.mag < m) { Q.log.m[this.slot].shots++; Q.log.m[this.slot].fireAt.push(LJS.time - Q.log.t0); } };
    SquadMember.prototype.takeDamage = function (d) { if (Q.log) Q.log.m[this.slot].hits++; return hit.call(this, d); };
}
const qCenter = () => mode === 'endless' ? ENDLESS_RELAY_POS : relays[0].pos;
/* An outward direction from the relay that stays open and sighted out to 80 m. */
function qDir() {
    const c = qCenter(); let best = null;
    for (let i = 0; i < 64; i++) {
        const a = i / 64 * Math.PI * 2; let bad = 0, prev = null;
        for (let d = 8; d <= 84; d += 2) for (const s of [-4, 0, 4]) {
            const x = c.x + Math.cos(a) * d - Math.sin(a) * s, y = c.y + Math.sin(a) * d + Math.cos(a) * s;
            if (isInsideSolid(x, y, .6)) bad += 3;
            if (s === 0) { if (prev && !hasLOS(prev.x, prev.y, x, y, .6)) bad++; prev = { x, y }; if (!hasLOS(c.x + Math.cos(a) * Math.max(8, d - 20), c.y + Math.sin(a) * Math.max(8, d - 20), x, y, .6)) bad++; }
        }
        if (!best || bad < best.bad) best = { a, bad };
    }
    return best;
}
const qAt = (d, s = 0) => { const c = qCenter(), a = Q.dir.a; return { x: c.x + Math.cos(a) * d - Math.sin(a) * s, y: c.y + Math.sin(a) * d + Math.cos(a) * s }; };
function qPut(actor, p) { actor.pos.set(p.x, p.y); const z = terrainHeight(p.x, p.y); if (actor === player) { player.zPos = z; player.zVel = 0; } else { actor.z = z; actor.holdPos?.set(p.x, p.y); } }
window.qStartEndless = () => { __lLoad(['rifle', 'scatter']); __cf.suppressAbilityAutonomy(1e6); __cf.setNoAggro(false); Q.dir = qDir(); return Q.dir; };
window.qStartCampaign = () => { __cf.setNoSpawn(true); __cf.setInvulnerable(true); __cf.clearTestEnemies(); __cf.suppressAbilityAutonomy(1e6); Q.dir = qDir(); return { dir: Q.dir, mission: activeMissionId, relays: relays.map(r => r.R.name) }; };
window.qDefense = on => {
    if (mode === 'endless') { if (on && !endlessRun.waveActive) startEndlessWave(); if (!on) endlessRun.waveActive = false; if (on) { endlessRun.budgetLeft = 1; endlessRun.spawnT = 1e6; } }
    else { const r = relays[0]; if (on) { r.powered = false; r.offline = false; if (!r.powering) startDefense(r); r.defenseT = 1e6; hordeSpawnT = 1e6; } else { r.powering = false; phase = P.MOVE_R1; } }
};
window.qStage = c => {
    __cf.clearTestEnemies(); relayDefense.reset(); squadFormation.reset(); qDefense(c.defense !== false);
    __cf.setInvulnerable(true); if (c.playerHp !== undefined) player.hp = player.maxHp * c.playerHp; else { player.hp = player.maxHp; }
    encounterDirector.recoveryT = 0;
    qPut(player, qAt(c.player)); player.lastMoveYaw = Q.dir.a; player.yaw = Q.dir.a; player.lastSpeed = 0;
    for (const [i, m] of squadMembers.entries()) {
        qPut(m, qAt(c.squad, (i - 1) * 3.2));
        m.maxHp = m.hp = 1e6; m.downed = false; m.mag = m.magSize = m.def.magSize; m.reserve = 4; m.reloading = false;
        m.target = null; m.engageTarget = null; m.engageT = 0; m.breakT = 0; m.commitT = 0; m.targetT = 0; m.lastSeenTarget = null; m.evadeT = 0; m.evadePos = null;
        m.fireMem = ChargefrontSquadSupport.newFireMemory(); m.arb = squadArbiter.create(); m.aiMode = 'FOLLOW'; m.tacticalT = 0;
    }
    squadCommand = 'assist'; applySquadCommand(c.command || 'assist');
};
/* Enemies appear after the squad has settled into its mode; they are durable so the fight lasts the whole window. */
window.qContact = c => {
    __cf.setNoAggro(!!c.unaware);
    if (!c.stay) for (const [i, m] of squadMembers.entries()) { if (c.replace !== false) qPut(m, qAt(c.squad, (i - 1) * 3.2)); }
    const list = c.enemyAt !== undefined ? [{ p: qAt(c.enemyAt, c.lat || 0), m: c.focus === 'near' ? [...squadMembers].sort((a, b) => Math.hypot(a.pos.x - qAt(c.enemyAt).x, a.pos.y - qAt(c.enemyAt).y) - Math.hypot(b.pos.x - qAt(c.enemyAt).x, b.pos.y - qAt(c.enemyAt).y))[0] : squadMembers[c.focus ?? 1] }] : squadMembers.map(m => ({ p: { x: m.pos.x + Math.cos(Q.dir.a) * 4, y: m.pos.y + Math.sin(Q.dir.a) * 4 }, m }));
    for (const { p, m } of list) {
        const e = __cf.spawnTestEnemy(c.type || 'brute', 3, 3);
        e.pos.set(p.x, p.y); e.z = terrainHeight(p.x, p.y); e.mesh.position.set(p.x, p.y, e.z); e.hp = e.maxHp = 1e7; e.shield = 0; e.focus = m; e.aggroT = 1e6;
        if (c.pin) e.speed = 0;
    }
    Q.start = squadMembers.map(m => ({ x: m.pos.x, y: m.pos.y }));
    Q.targets = [...enemies];
    const blank = () => ({ moved: 0, approach: 0, shots: 0, hits: 0, fireAt: [], samples: 0, target: 0, breaking: 0, modes: {}, minEnemy: 1e9, enemyToAnchor: [], playerDist: [], los: 0 });
    Q.log = { t0: LJS.time, m: squadMembers.map(blank) };
    clearInterval(Q.timer);
    Q.timer = setInterval(() => {
        for (const m of squadMembers) {
            const r = Q.log.m[m.slot]; r.samples++; if (m.target) r.target++; if (m.breakT > 0) r.breaking++;
            r.modes[m.aiMode] = (r.modes[m.aiMode] || 0) + 1;
            let near = null, nd = 1e9; for (const e of enemies) { const d = Math.hypot(e.pos.x - m.pos.x, e.pos.y - m.pos.y); if (d < nd) { nd = d; near = e; } }
            if (near) { r.minEnemy = Math.min(r.minEnemy, nd); if (hasLOS(m.pos.x, m.pos.y, near.pos.x, near.pos.y, .6)) r.los++;
                const c2 = qCenter(); r.enemyToAnchor.push([Math.hypot(near.pos.x - c2.x, near.pos.y - c2.y), Math.hypot(near.pos.x - player.pos.x, near.pos.y - player.pos.y), nd]); }
            r.moved = Math.max(r.moved, Math.hypot(m.pos.x - Q.start[m.slot].x, m.pos.y - Q.start[m.slot].y));
            if (Q.targets[0]) r.approach = Math.max(r.approach, Math.hypot(Q.targets[0].pos.x - Q.start[m.slot].x, Q.targets[0].pos.y - Q.start[m.slot].y) - Math.hypot(Q.targets[0].pos.x - m.pos.x, Q.targets[0].pos.y - m.pos.y));
            r.playerDist.push(Math.hypot(m.pos.x - player.pos.x, m.pos.y - player.pos.y));
        }
    }, 100);
};
window.qResult = () => {
    clearInterval(Q.timer); const log = Q.log; Q.log = null;
    const mid = a => a.length ? +a.slice().sort((x, y) => x - y)[a.length >> 1].toFixed(1) : null;
    return { pressure: encounterDirector.pressure, enemies: enemies.length, seconds: +(LJS.time - log.t0).toFixed(1), squad: log.m.map((r, i) => {
        let gap = 0, last = r.fireAt[0] ?? 0; for (const t of r.fireAt) { gap = Math.max(gap, t - last); last = t; }
        return { name: squadMembers[i].def.name, range: squadMembers[i].def.range, moved: +r.moved.toFixed(2), approach: +r.approach.toFixed(2), reserve: squadMembers[i].reserve, shots: r.shots, hits: r.hits, firstShot: r.fireAt.length ? +r.fireAt[0].toFixed(1) : null, longestGap: +gap.toFixed(1),
            targetPct: Math.round(100 * r.target / r.samples), breakPct: Math.round(100 * r.breaking / r.samples), modes: r.modes, losPct: Math.round(100 * r.los / r.samples),
            nearestEnemy: mid(r.enemyToAnchor.map(v => v[2])), enemyToRelay: mid(r.enemyToAnchor.map(v => v[0])), enemyToPlayer: mid(r.enemyToAnchor.map(v => v[1])), squadToPlayer: mid(r.playerDist), mag: squadMembers[i].mag };
    }) };
};

/* Natural fight: real spawns for the running defense; the player only stands at a fixed distance from the relay. */
window.qNatural = c => {
    qStage({ player: c.player, squad: c.player, command: c.command });
    __cf.setNoSpawn(false);
    for (const m of squadMembers) { m.maxHp = m.hp = m.def.hp; m.shield = m.maxShield; }
    if (mode === 'endless') { endlessRun.budgetLeft = endlessPlan().queue.length; endlessRun.spawnT = .5; }
    else { const r = relays[0]; r.budgetLeft = r.R.budget; r.spawnIndex = 0; hordeSpawnT = .5; }
    const blank = () => ({ shots: 0, hits: 0, fireAt: [], lastHit: -1e9, lastShot: -1e9, underFire: 0, silent: 0, downs: 0, wasDown: false });
    Q.log = { t0: LJS.time, m: squadMembers.map(blank) };
    clearInterval(Q.timer);
    const prevHits = [0, 0, 0], prevShots = [0, 0, 0];
    Q.timer = setInterval(() => {
        if (player.hp < player.maxHp * .9) player.hp = player.maxHp;
        for (const m of squadMembers) {
            const r = Q.log.m[m.slot], t = LJS.time;
            if (r.hits > prevHits[m.slot]) r.lastHit = t; if (r.shots > prevShots[m.slot]) r.lastShot = t;
            prevHits[m.slot] = r.hits; prevShots[m.slot] = r.shots;
            if (m.downed) { if (!r.wasDown) r.downs++; r.wasDown = true; continue; }
            r.wasDown = false;
            /* "under fire": hit in the last 3 s, has ammunition, and some hostile is sighted inside weapon range */
            if (t - r.lastHit > 3 || (m.mag <= 0 && m.reserve <= 0)) continue;
            if (!enemies.some(e => !e.dead && !e.dying && !e.unburrowing && Math.hypot(e.pos.x - m.pos.x, e.pos.y - m.pos.y) <= m.def.range && hasLOS(m.pos.x, m.pos.y, e.pos.x, e.pos.y, .6))) continue;
            r.underFire++; if (t - r.lastShot > 3 && !m.reloading) r.silent++;
        }
    }, 100);
};
window.qNaturalResult = () => {
    clearInterval(Q.timer); const log = Q.log; Q.log = null; __cf.setNoSpawn(true);
    return { seconds: +(LJS.time - log.t0).toFixed(1), kills: undefined, squad: log.m.map((r, i) => ({ name: squadMembers[i].def.name, shots: r.shots, hits: r.hits, underFire: r.underFire / 10, silent: r.silent / 10, downs: r.downs, mag: squadMembers[i].mag, reserve: squadMembers[i].reserve })) };
};
