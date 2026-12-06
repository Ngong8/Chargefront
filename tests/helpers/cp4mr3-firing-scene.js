/* CP4-M-R3 muzzle-origin measurements. Runs in the production module's scope via the loopback review server.
   fireWeapon is wrapped so every accepted trigger pull (mouse or test) records the equipped weapon's animated socket
   at that instant, independently of the code under test. */
window.__rounds = [];
{
    const original = fireWeapon;
    fireWeapon = function () {
        const w = player.weapon, model = viewModel.userData.weaponModels[w.id];
        viewModel.updateWorldMatrix(true, true);
        const vec = v => v.toArray();
        const socket = vec(model.userData.muzzleSocket.getWorldPosition(new THREE.Vector3()));
        const emitters = model.userData.emitterOffsets?.map(o => vec(model.localToWorld(new THREE.Vector3().fromArray(o))));
        const forward = vec(camera.getWorldDirection(new THREE.Vector3())), eye = camera.position.toArray();
        const before = new Set(shots), mag = w.mag, arcs = new Set(electricArcs), arcId = arcTraceSequence;
        original.apply(this, arguments);
        if (w.mag === mag) return;
        const fresh = shots.filter(s => !before.has(s));
        window.__rounds.push({
            id: w.id, socket, emitters, forward, eye, ads: player.adsBlend, sprint: player.sprintBlend, grounded: player.grounded,
            kick: player.weaponKick, state: player.viewmodelState, swap: player.swapT, visible: model.visible,
            flash: vec(muzzleFlash.getWorldPosition(new THREE.Vector3())),
            emitterFlash: emitterFlash.visible,
            shots: fresh.map(s => ({ muzzle: [s.mx, s.my, s.mz], at: [s.x, s.y, s.z], dir: [s.dx, s.dy, s.dz], origin: [s.ox, s.oy, s.oz],
                life: s.life, speed: s.speed, range: s.range, dmg: s.dmg, style: s.style, splash: s.splash, emerge: s.emerge,
                tail: (s.bolt.position.x - s.mx) * s.dx + (s.bolt.position.y - s.my) * s.dy + (s.bolt.position.z - s.mz) * s.dz - 0.07 * s.bolt.scale.z })),
            arc: w.kind === 'arc' && lastArcHit && arcTraceSequence !== arcId ? structuredClone(lastArcHit) : null,
            trace: electricArcs.filter(a => !arcs.has(a)).map(a => ({ kind: a.kind, from: Array.from(a.ribbon.points.slice(0, 3)), to: Array.from(a.ribbon.points.slice(15, 18)) })),
            round: lastPlayerRound ? structuredClone(lastPlayerRound) : null,
        });
    };
}
window.r3Ready = () => gameplayFade < .006 && player.swapT === 0;
/* waitForFunction runs in page scope; the game state lives in module scope. */
window.r3S = () => ({ fireT: playerCombat.fireT, grounded: player.grounded, ads: player.adsBlend, sprint: player.sprintBlend, swap: player.swapT });
window.r3Arena = pair => {
    __lLoad(pair);
    __cf.suppressAbilityAutonomy(1e6); __cf.setHud(false);
    for (const [i, m] of squadMembers.entries()) { m.pos.set(player.pos.x - 6, player.pos.y - 3 + i * 3); m.mag = 0; m.reserve = 0; }
    issueCommand('hold');
};
/* A flat, open firing lane near the Endless spawn: the player stands at one end looking along +x. */
window.r3Stand = () => {
    let best = null;
    for (let ox = -40; ox <= 40; ox += 4) for (let oy = -40; oy <= 40; oy += 4) {
        const x = ENDLESS_SPAWN.x + ox, y = ENDLESS_SPAWN.y + oy, z = terrainHeight(x, y);
        let worst = 0;
        for (let d = -2; d <= 34; d += 1) for (const s of [-1, 0, 1]) worst = Math.max(worst, Math.abs(terrainHeight(x + d, y + s) - z));
        const blocked = SOLIDS.some(s => !s.disabled && s.x1 > x - 3 && s.x0 < x + 36 && s.y1 > y - 3 && s.y0 < y + 3);
        if (!blocked && (!best || worst < best.worst)) best = { x, y, worst };
    }
    window.r3Lane = best;
    return best;
};
window.r3Reset = () => {
    __cf.clearTestEnemies();
    for (const s of window.r3Walls || []) SOLIDS.splice(SOLIDS.indexOf(s), 1);
    window.r3Walls = []; solidGridCount = -1;
    for (const s of shots) { scene.remove(s.bolt); scene.remove(s.glow); shotPool.push(s); } shots.length = 0;
    for (const a of electricArcs) { scene.remove(a.line); electricArcPool.push(a); } electricArcs.length = 0;
    player.pos.set(r3Lane.x, r3Lane.y); player.zPos = terrainHeight(r3Lane.x, r3Lane.y); player.zVel = 0; player.grounded = true;
    player.yaw = 0; player.pitch = 0; player.weaponKick = player.weaponPitch = player.weaponRoll = player.kick = player.armRecoilLag = 0;
    player.swayX = player.swayY = player.swayRoll = player.swayPosX = player.swayPosY = 0; player.moveBlend = player.moveBobX = player.moveBobY = 0;
    player.adsBlend = player.sprintBlend = 0; player.critChance = 0; player.muzzleT = 0;
    const w = player.weapon; w.mag = w.magSize; w.reloading = false; playerCombat.fireT = 0;
    window.__rounds.length = 0;
    movePlayer(1 / 60);
};
window.r3Enemy = (distance, side = 0, aim = true) => {
    const e = __cf.spawnTestEnemy('brute', distance, side);
    e.hp = e.maxHp = 1e6; e.shield = 0; e.speed = 0; e.z = terrainHeight(e.pos.x, e.pos.y); e.mesh.position.set(e.pos.x, e.pos.y, e.z);
    if (aim) {
        const dx = e.pos.x - player.pos.x, dy = e.pos.y - player.pos.y;
        player.yaw = Math.atan2(dy, dx); player.pitch = Math.atan2(e.z + .8 - (player.zPos + player.eye), Math.hypot(dx, dy));
        movePlayer(1 / 60);
    }
    return e;
};
window.r3Wall = (dx0, dy0, dx1, dy1, top, bottom = -2) => {
    const z = player.zPos + player.eye;
    const s = addSolid(player.pos.x + dx0, player.pos.y + dy0, player.pos.x + dx1, player.pos.y + dy1, z + top, z + bottom);
    (window.r3Walls ??= []).push(s); solidGridCount = -1;
};
/* One zero-spread trigger pull from the current pose, then fly every projectile to its end without moving anything else. */
window.r3Fire = (seconds = 2.4) => {
    const random = Math.random; Math.random = () => .5;
    const before = enemies.map(e => e.hp);
    try { playerCombat.fireT = 0; fireWeapon(); } finally { Math.random = random; }
    const immediate = enemies.map((e, i) => +(before[i] - e.hp).toFixed(4));
    const record = window.__rounds.at(-1), paths = shots.map(s => ({ s, last: null }));
    for (let i = 0; i < seconds * 60 && shots.length; i++) {
        updateShots(1 / 60);
        for (const p of paths) if (shots.includes(p.s)) p.last = [p.s.x, p.s.y, p.s.z];
    }
    return { record, immediate, damage: enemies.map((e, i) => +(before[i] - e.hp).toFixed(4)), live: shots.length,
        ends: paths.map(p => p.last && Math.hypot(p.last[0] - record.eye[0], p.last[1] - record.eye[1], p.last[2] - record.eye[2])) };
};
window.r3Case = (name, config = {}) => {
    r3Reset();
    if (config.pitch !== undefined) { player.pitch = config.pitch; movePlayer(1 / 60); }
    for (const [d, side, aim] of config.enemies || []) r3Enemy(d, side, aim);
    for (const wall of config.walls || []) r3Wall(...wall);
    const eye = camera.position, f = camera.getWorldDirection(new THREE.Vector3());
    const sight = enemies.length ? playerAimContact(eye, f.x, f.y, f.z, 150).kind : null;
    const result = r3Fire();
    return { name, sight, ...result };
};
window.r3Record = () => {
    const frame = document.createElement('canvas'), source = threeJS.renderer.domElement;
    frame.width = source.width; frame.height = source.height;
    const ctx = frame.getContext('2d'), stream = frame.captureStream(30), chunks = [];
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8', videoBitsPerSecond: 4000000 });
    let raf;
    const draw = () => { ctx.drawImage(source, 0, 0, frame.width, frame.height); ctx.drawImage(LJS.mainCanvas, 0, 0, frame.width, frame.height); raf = requestAnimationFrame(draw); };
    recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    window.r3FinishRecording = () => new Promise(resolve => {
        recorder.onstop = () => {
            cancelAnimationFrame(raf); stream.getTracks().forEach(t => t.stop());
            const reader = new FileReader(); reader.onload = () => resolve(reader.result.split(',')[1]); reader.readAsDataURL(new Blob(chunks, { type: 'video/webm' }));
        };
        recorder.stop();
    });
    draw(); recorder.start();
};
/* Clip staging: open lane, a few durable targets, level aim at the middle one. */
window.r3Range = () => {
    r3Reset();
    r3Enemy(17, 3.2, false); r3Enemy(19, -3.4, false); r3Enemy(16, 0);
    __cf.setHud(true); player.weapon.mag = player.weapon.magSize; window.__rounds.length = 0;
};
window.r3Prime = () => { playerCombat.active.mag = playerCombat.active.magSize; return __rounds.length; };
/* A seeded, spread-active CRW-8 discharge: the eight pellet rays before muzzle convergence. */
window.r3Spread = () => {
    r3Reset(); player.pitch = .4; movePlayer(1 / 60);
    const random = Math.random; let seed = 7; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const rays = [], original = firePlayerRound;
    firePlayerRound = function (w, dx, dy, dz) { rays.push([dx, dy, dz]); return original.apply(this, arguments); };
    const spread = player.weapon.spread, yaw = player.yaw, pitch = player.pitch;
    try { playerCombat.fireT = 0; fireWeapon(); } finally { Math.random = random; firePlayerRound = original; }
    return { rays, spread, yaw, pitch, record: __rounds.at(-1) };
};
window.r3Cluster = pellets => {
    r3Reset(); player.pitch = .4; movePlayer(1 / 60);
    const usual = player.weapon.pellets; player.weapon.pellets = pellets;
    const result = r3Fire(.05); player.weapon.pellets = usual;
    return result.record;
};
/* One staged discharge held on screen for a still. */
window.r3Hold = () => {
    r3Range();
    const random = Math.random; Math.random = () => .5;
    try { playerCombat.fireT = 0; fireWeapon(); } finally { Math.random = random; }
    muzzleFlash.material.opacity = 1; muzzleLight.intensity = player.muzzlePower; __cf.pause(true);
};
window.r3Release = () => { __cf.pause(false); __cf.setHud(false); };
