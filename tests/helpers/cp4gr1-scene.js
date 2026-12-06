// Test-only controlled scene. Injected into the product module by openSession.
(() => {
    const A = window.__anim = { e: null, ally: null, t: 0, events: [], notes: [], manual: true, forcedBurst: 3 };
    const shot0 = spawnEnemyShot, acid0 = spawnAcid;
    const stamp = () => A.manual ? A.t : LJS.time - A.liveStart;
    const emitted = (s, kind) => { if (A.e) A.events.push({ t: stamp(), kind, pos: s.position.toArray(), vel: s.vel.toArray(), damage: s.dmg }); return s; };
    spawnEnemyShot = function (...args) { return emitted(shot0(...args), args[4].kind); };
    spawnAcid = function (...args) { return emitted(acid0(...args), 'acid'); };
    if (typeof noteInfestedRelease === 'function') { const note0 = noteInfestedRelease; noteInfestedRelease = function (e, kind, shot) { note0(e, kind, shot); if (e === A.e) A.notes.push({ t: stamp(), kind, serial: e.cgReleaseSerial }); }; }
    const roll0 = rollDroneBurst; rollDroneBurst = () => {const size=A.forcedBurst||1+(A.cycle++%3);return roll0(() => size===1?.2:size===2?.7:.95)};
    A.clearShots = () => { for (const s of [...enemyShots, ...acid]) s.removeSelf(); };
    A.setup = (type, burst = 3) => {
        __cf.pause(true); __cf.clearTestEnemies(); A.clearShots();
        if (typeof clearInfestedActionFx === 'function') clearInfestedActionFx();
        __cf.setNoSpawn(true); __cf.setNoAggro(true); __cf.setInvulnerable(true); __cf.suppressAbilityAutonomy(1e6);
        player.pos.set(416, 420); player.zPos = terrainHeight(416, 420); squadMembers.forEach((m, i) => { m.pos.set(460 + i * 4, 450); m.holdPos.set(m.pos.x, m.pos.y); });
        const e = __cf.spawnTestEnemy(type, -16, 0); e.skySpawnT = 0; e.skySpawnDur = 0; e.unburrowing = false; e.ambient = false; e.speed = 0; e.hp = e.maxHp = 1e6; e.shield = 0;
        e.pos.set(400, 420); e.z = terrainHeight(400, 420) + (type === 'drone' ? 3.2 : type === 'screecher' ? 6 : 0); e.angle = 0; e.specialT = type === 'support' ? .4 : 1e9;
        e.attackT = 0; e.spitT = 0; e.attackWindupT = 0; e.attackVictim = null; e.canSeeTarget = true; e.reactionT = 0; e.focus = e.target = player; e.observedFocus = player; e.lastSeen = { x: 416, y: 420 }; e.memoryT = 10; e.losT = 1e9;
        e.animT=e.hoverPhase=0;e.cgSpeedMul=undefined;
        e.mesh.scale.setScalar(e.finalScale); e.syncMesh(); A.e = e; A.ally = null; A.t = 0; A.manual = true; A.events = []; A.notes = []; A.forcedBurst = burst;A.cycle=0;
        if (type === 'support') { const ally = A.ally = __cf.spawnTestEnemy('skitter', -17, 6); ally.skySpawnT = 0; ally.unburrowing = false; ally.speed = 0; ally.hp = 50; ally.maxHp = 1000; ally.attackT = 1e9; ally.z = terrainHeight(ally.pos.x, ally.pos.y); ally.syncMesh(); }
        let seed=43731;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
        // Same normal combat-distance composition and neutral inspection lights before/after.
        const z = e.z; __cf.setCoverPose([409, 407, z + 4.1, 400, 420, z + 1.25]);
        return A.snap();
    };
    const tuple = p => p ? { pos: p.position.toArray(), rot: p.rotation.toArray().slice(0, 3), scale: p.scale.toArray() } : null;
    A.snap = () => {
        const e = A.e, ud = e.mesh.userData, p = ud.parts, aura = p.aura;
        e.syncMesh(); e.mesh.updateMatrixWorld(true);
        const normal = aura ? new THREE.Vector3(0, 0, 1).transformDirection(aura.matrixWorld).toArray() : null;
        return { t: A.t, type: e.type, events: A.events.length, releases: e.cgReleaseSerial || 0, age: e.cgReleaseAge, ant:e.cgAnt,scythes:ud.scythes.map(s=>s.rotation.y),windup: e.attackWindupT, cooldown: e.attackT, special: e.specialT,
            root: tuple(ud.detail), head: tuple(p.head), sac: tuple(p.sac), cannon: tuple(p.cannon), maw: tuple(p.maw), crown: tuple(p.fronds), aura: tuple(aura), auraNormal: normal,
            allyHp: A.ally?.hp, rotor: ud.rotors?.children[0].rotation.z, legs: ud.legs.map(l => l.rotation.toArray().slice(0, 3)), meshCount: (() => { let n = 0; ud.detail.traverse(m => n += !!m.isMesh); return n; })() };
    };
    A.step = (n, dt = 1 / 60, walking = false) => {
        for (let i = 0; i < n; i++) {
            A.t += dt; const e = A.e;
            if (e.type === 'support') {
                const hp = A.ally?.hp; e.update(); if (A.ally && A.ally.hp > hp) A.events.push({ t: A.t, kind: 'heal', damage: hp - A.ally.hp });
            } else { e.updateAttack(dt, player, 1); animateInfestedVisuals(e, walking, dt); e.syncMesh(); }
            for (const s of [...enemyShots, ...acid]) s.update(dt);
            if (typeof updateInfestedActionFx === 'function') updateInfestedActionFx(dt);
        }
        return A.snap();
    };
    A.anim = (n, dt = 1 / 60, walking = false) => { for (let i = 0; i < n; i++) { animateInfestedVisuals(A.e, walking, dt); if (typeof updateInfestedActionFx === 'function') updateInfestedActionFx(dt); } return A.snap(); };
    A.live = () => { A.manual = false; A.liveStart = LJS.time; __cf.setNoAggro(false); __cf.commandSquad('hold'); __cf.pause(false); };
    A.supportBlocked = mode => {
        if (mode === 'full') A.ally.hp = A.ally.maxHp;
        if (mode === 'far') A.ally.pos.set(450, 420);
        if (mode === 'dead') A.ally.dead = true;
        if (mode === 'los') { const s = addSolid(398, 422, 402, 424, 12); A.blocker = s; }
    };
    A.clearBlocker = () => { if (A.blocker) { A.blocker.disabled = true; A.blocker = null; } };
    A.fx = () => typeof infestedActionFx === 'undefined' ? null : { count: infestedActionFx.mesh.count, visible: infestedActionFx.mesh.visible, flashes: infestedActionFx.flashes.filter(f => f.age < .085 && !f.owner?.dead).length };
    A.capacity = () => {
        const c=__cf;c.pause(true);c.clearTestEnemies();clearInfestedActionFx();const pool=infestedActionFx,geo=pool.mesh.geometry,mat=pool.mesh.material;
        for(let i=0;i<72;i++){const e=c.spawnTestEnemy('drone',8+(i%8),Math.floor(i/8));e.skySpawnT=0;e.fireDroneShot(c.player)}
        const active=pool.flashes.filter(f=>f.age<.085).length;c.clearTestEnemies();updateInfestedActionFx(.1);
        return {active,slots:pool.flashes.length,sameGeo:geo===pool.mesh.geometry,sameMat:mat===pool.mesh.material,remaining:pool.flashes.filter(f=>f.age<.085).length};
    };
    A.renderer = () => threeJS.renderer;
    A.light = () => { scene.add(new THREE.HemisphereLight(0xc6dcff, 0x554660, 1.3)); const l = new THREE.DirectionalLight(0xd8e7ff, 2.1); l.position.set(410, 405, 50); scene.add(l); };
})();
