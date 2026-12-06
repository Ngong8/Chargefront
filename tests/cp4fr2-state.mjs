// CP4-F-R2 runtime verification: Medic Pulse medikit cost, ESG craft yield, ability/plasma/acid SFX routing, relocated turret + drone bay.
// Edge by default, `firefox` for Firefox. Fresh CF_ARTIFACT_DIR required (PLAYWRIGHT_PACKAGE for the Playwright install).
import assert from 'node:assert/strict';
import {openSession} from './helpers/cp4d-session.mjs';
const expose = `window.__x={pc:playerCombat,get P(){return player},get craft(){return craft},get squad(){return squadMembers},ab:(m,src,t)=>executeOperatorAbility(m,src,t),act:(i,src,t)=>activateSquadAbility(i,src,t),
 craftGrenade:()=>craftGrenade(),cap:()=>grenadeCap(),plasma:(x,y,z)=>explodePlasmaShot({x,y,z,ox:x,oy:y,oz:z,px:x,py:y,pz:z,color:0xff7818,splash:6.5,dmg:74,range:110,owner:'player'}),get mode(){return mode},get coord(){return squadAbilityCoordination},los:(a,b,c,d)=>hasLOS(a,b,c,d,0.6)};
window.__au=[];{const b=playFileSfx;
 playFileSfx=function(k,v,p,x,y){if(sfxRemap&&Object.prototype.hasOwnProperty.call(sfxRemap,k))k=sfxRemap[k];if(!k)return b.apply(this,arguments);window.__au.push({k,vol:+((v||0)*(SFX_TRIM[k]??1)).toFixed(3),d:x===undefined?null:+Math.hypot(player.pos.x-x,player.pos.y-y).toFixed(1)});return b.apply(this,arguments);};}`;
const S = await openSession({tag: 'fr2-state', expose}), {page} = S;
const keys = () => page.evaluate(() => { const k = window.__au.map((e) => e.k + (e.d != null ? '@' + e.d : '')); window.__au.length = 0; return k; });
const rt = (ms) => page.waitForTimeout(ms);
const shot = (n) => page.screenshot({path: S.out + '/' + n + '.png'});
const view = (c) => page.evaluate((a) => { const f = __cf; f.setHud(false); f.hideViewmodel(true); f.setCoverPose(a); }, c);
try {
    await S.boot(); await S.startCampaign();
    await page.evaluate(() => { const c = __cf; c.startMission('sample_zero', 'mission_select'); c.skipIntro(); c.setNoSpawn(true); c.setNoAggro(true); c.setInvulnerable(true); c.clearTestEnemies(); c.suppressAbilityAutonomy(0); });
    await rt(1500);

    // ---- 1. Medic Pulse: exactly one medikit
    const medic = await page.evaluate(() => {
        const c = __cf, X = __x, vex = X.squad[1], out = {};
        const reset = () => { vex.abilityCd = 0; for (const a of [X.P, ...X.squad]) { a.hp = a.maxHp; a.shield = a.maxShield; a.downed = false; } for (const m of X.squad) { m.pos.x = X.P.pos.x + 2; m.pos.y = X.P.pos.y + 2; } };
        reset(); X.craft.medkits = 3; X.P.hp = 40; window.__au.length = 0;
        out.ok = X.act(1, 'manual'); out.afterOk = {medkits: X.craft.medkits, cd: vex.abilityCd, hp: X.P.hp, keys: window.__au.map((e) => e.k)};
        out.again = X.act(1, 'manual'); out.afterCooldown = {medkits: X.craft.medkits, cd: vex.abilityCd};
        reset(); X.craft.medkits = 0; X.P.hp = 40; window.__au.length = 0;
        out.noKit = X.act(1, 'manual'); out.afterNoKit = {medkits: X.craft.medkits, cd: vex.abilityCd, hp: X.P.hp, keys: window.__au.map((e) => e.k)};
        out.noKitAuto = X.act(1, 'autonomous');
        reset(); X.craft.medkits = 3; window.__au.length = 0;
        out.healthy = X.act(1, 'manual'); out.afterHealthy = {medkits: X.craft.medkits, cd: vex.abilityCd, keys: window.__au.map((e) => e.k)};
        reset(); X.craft.medkits = 2; X.squad[0].hp = 30; X.coord.suppressionT = 0; window.__au.length = 0;
        out.auto = X.act(1, 'autonomous'); out.afterAuto = {medkits: X.craft.medkits, cd: vex.abilityCd, rookHp: X.squad[0].hp};
        return out;
    });
    S.rec('medic_pulse', medic, (r) => {
        assert.equal(r.ok, true); assert.equal(r.afterOk.medkits, 2); assert.equal(r.afterOk.cd, 24); assert(r.afterOk.hp > 40); assert(r.afterOk.keys.includes('abilityMedic'));
        assert.equal(r.again, false); assert.equal(r.afterCooldown.medkits, 2);
        assert.equal(r.noKit, false); assert.equal(r.afterNoKit.medkits, 0); assert.equal(r.afterNoKit.cd, 0); assert.equal(r.afterNoKit.hp, 40); assert(!r.afterNoKit.keys.includes('abilityMedic')); assert.equal(r.noKitAuto, false);
        assert.equal(r.healthy, false); assert.equal(r.afterHealthy.medkits, 3); assert.equal(r.afterHealthy.cd, 0); assert(!r.afterHealthy.keys.includes('abilityMedic'));
        assert.equal(r.auto, true); assert.equal(r.afterAuto.medkits, 1); assert(r.afterAuto.rookHp > 30);
    });
    // Save / Continue keeps the spent medikit
    const saved = await page.evaluate(() => { __x.craft.medkits = 2; __cf.checkpoint(); return __cf.createCheckpointForTest(); });
    await page.evaluate(() => { __x.craft.medkits = 0; });
    await page.evaluate((c) => __cf.restoreCheckpointForTest(c), saved); await rt(800);
    S.rec('medic_checkpoint', await page.evaluate(() => ({medkits: __x.craft.medkits, cd: __x.squad[1].abilityCd})), (r) => assert.equal(r.medkits, 2));

    // ---- 2. ESG yield
    const esg = async () => page.evaluate(() => {
        const X = __x, o = {}; const cap = X.cap();
        X.craft.powerCells = 1; X.P.grenades = 1; X.craftGrenade(); o.normal = {g: X.P.grenades, p: X.craft.powerCells};
        X.craft.powerCells = 1; X.P.grenades = cap - 1; X.craftGrenade(); o.oneRoom = {g: X.P.grenades, p: X.craft.powerCells, cap};
        X.craft.powerCells = 1; X.P.grenades = cap; X.craftGrenade(); o.full = {g: X.P.grenades, p: X.craft.powerCells};
        X.craft.powerCells = 0; X.P.grenades = 0; X.craftGrenade(); o.noCell = {g: X.P.grenades, p: X.craft.powerCells};
        X.craft.powerCells = 3; X.P.grenades = 0; X.craftGrenade(); X.craftGrenade(); o.twice = {g: X.P.grenades, p: X.craft.powerCells};
        o.mode = X.mode; return o;
    });
    S.rec('esg_campaign', await esg(), (r) => { assert.deepEqual(r.normal, {g: 2, p: 0}); assert.deepEqual([r.oneRoom.g, r.oneRoom.p], [r.oneRoom.cap, 0]); assert.deepEqual(r.full, {g: r.oneRoom.cap, p: 1}); assert.deepEqual(r.noCell, {g: 0, p: 0}); assert.deepEqual(r.twice, {g: 2, p: 1}); });

    // Endless Horde: same yield
    const savedCampaign = null; await page.evaluate(() => { __cf.startEndlessMode(); }); await rt(2000);
    S.rec('esg_endless', await esg(), (r) => { assert.equal(r.mode, 'endless'); assert.deepEqual(r.normal, {g: 2, p: 0}); assert.deepEqual([r.oneRoom.g, r.oneRoom.p], [r.oneRoom.cap, 0]); assert.deepEqual(r.full, {g: r.oneRoom.cap, p: 1}); assert.deepEqual(r.noCell, {g: 0, p: 0}); assert.deepEqual(r.twice, {g: 2, p: 1}); });
    await page.evaluate(() => { const c = __cf; c.startMission('sample_zero', 'mission_select'); c.skipIntro(); c.setNoSpawn(true); c.setNoAggro(true); c.setInvulnerable(true); c.clearTestEnemies(); }); await rt(1500);
    await page.evaluate(() => { const X = __x; X.P.pos.set(200, 560); X.squad.forEach((m, i) => { m.pos.set(198 - i * 2, 562); m.z = __cf.terrainHeight(m.pos.x, m.pos.y); m.squadNav = null; }); });
    await rt(600);
    // ---- 3. ability SFX routing (only on real activation)
    const abil = await page.evaluate(() => {
        const c = __cf, X = __x, o = {}; c.clearTestEnemies();
        const reset = () => { for (const m of [X.P, ...X.squad]) { m.abilityCd = 0; m.hp = m.maxHp; } };
        reset(); window.__au.length = 0; o.bulwark = X.act(0, 'manual'); o.bulwarkKeys = window.__au.map((e) => e.k + '@' + e.d);
        window.__au.length = 0; o.bulwarkAgain = X.act(0, 'manual'); o.bulwarkAgainKeys = window.__au.map((e) => e.k);
        reset(); window.__au.length = 0; o.designateNone = X.act(2, 'manual'); o.designateNoneKeys = window.__au.map((e) => e.k);
        const e = c.spawnTestEnemy('skitter', 12, 0); o.dbg = {pos: [e.pos.x, e.pos.y], me: [X.squad[2].pos.x, X.squad[2].pos.y], los: X.los(X.squad[2].pos.x, X.squad[2].pos.y, e.pos.x, e.pos.y), type: e.type, player: [X.P.pos.x, X.P.pos.y]}; e.skySpawnT = 0; e.unburrowing = false; e.hp = e.maxHp = 400; e.shield = 0; e.speed = 0; e.attackT = 999; e.markedT = 0;
        reset(); window.__au.length = 0; o.designate = X.act(2, 'manual', e); o.designateKeys = window.__au.map((x) => x.k);
        reset(); window.__au.length = 0; o.surge = X.ab(X.P, 'manual', null); o.surgeKeys = window.__au.map((x) => x.k); o.commanderAbility = X.P.abilityCd;
        c.clearTestEnemies(); return o;
    });
    S.rec('ability_sfx', abil, (r) => {
        assert(r.bulwark && r.bulwarkKeys.some((k) => k.startsWith('abilityBulwark@'))); assert(!r.bulwarkAgain && !r.bulwarkAgainKeys.includes('abilityBulwark'));
        assert(!r.designateNone && !r.designateNoneKeys.includes('abilityDesignate')); assert(r.designate && r.designateKeys.includes('abilityDesignate'));
        if (r.commanderAbility > 0) assert(r.surge && r.surgeKeys.includes('abilitySurge'));
    });

    // ---- 4. plasma explosion
    S.rec('plasma_burst', await page.evaluate(() => { window.__au.length = 0; __x.plasma(__cf.player.pos.x + 20, __cf.player.pos.y, 1); return window.__au.map((e) => e.k + '@' + e.d + ':' + e.vol); }), (r) => { assert(r.some((k) => k.startsWith('plasmaBurst@'))); assert(!r.some((k) => k.startsWith('explode'))); });

    // ---- 5. acid spit positional
    await page.evaluate(() => { const c = __cf; c.pause(true); c.clearTestEnemies(); c.setNoAggro(false); const e = c.spawnTestEnemy('spitter', 16, 0); e.skySpawnT = 0; e.unburrowing = false; e.hp = e.maxHp = 1e6; e.spitT = 0; e.attackT = 0; window.__au.length = 0; c.pause(false); });
    await rt(4000);
    S.rec('acid_spit', await keys(), (r) => { const s = r.filter((k) => k.startsWith('acidSpit')); assert(s.length >= 1, 'no spit: ' + r.slice(0, 12)); assert(s.every((k) => k.includes('@')), 'spit not positional: ' + s); });
    await page.evaluate(() => { __cf.clearTestEnemies(); __cf.setNoAggro(true); });

    // ---- 6. relocated turret + bays (coordinates, clearance, launch vectors)
    const geo = await page.evaluate(() => {
        const info = __cf.droneBayInfo(), t2 = __cf.labTurret2Info(), door = [410, 752];
        const m3 = info.slots.filter((s) => s.system === 'm3');
        return {t2pos: t2.pos, t2ToDoor: Math.hypot(t2.pos[0] - door[0], t2.pos[1] - door[1]), count: m3.length, xs: [...new Set(m3.map((s) => Math.round(s.home[0])))].sort((a, b) => a - b), ys: [...new Set(m3.map((s) => Math.round(s.home[1] * 10) / 10))],
            outs: m3.map((s) => s.out.slice(0, 2).map((v) => +v.toFixed(1))), solidsInside: m3.filter((s) => __cf.insideSolid(s.out[0], s.out[1], 0.5)).length, dnaToT2: Math.hypot(t2.pos[0] - 360, t2.pos[1] - 774)};
    });
    S.rec('facility_layout', geo, (r) => { assert.deepEqual(r.t2pos, [372, 764]); assert(r.t2ToDoor >= 28, 'turret too close to the emergency door'); assert.equal(r.count, 12); assert.equal(r.solidsInside, 0, 'launch point inside geometry'); assert(r.outs.every(([x, y]) => x > 331 && x < 389 && y > 690 && y < 734.3), 'R5 exits must be outside containment'); });
    await view([380, 756, 3.2, 396, 771, 1.4]); await rt(500); await shot('turret2-new-position');
    await view([388, 752, 3.4, 392, 736, 2.4]); await rt(500); await shot('bays-southeast-south-view');
    await view([366, 760, 4.2, 392, 738, 2.4]); await rt(500); await shot('bays-both-south-wall');
    await view([372, 748, 3.5, 408, 752, 2.2]); await rt(500); await shot('emergency-door-view');
} catch (e) { S.report.failure = String(e.stack || e); console.error(e); }
await S.close();
