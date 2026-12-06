// CP4-F-R3 runtime verification: M3 initial population (all entry paths), turret placement/HP/balance/targeting, M3 squad defensive sectors, ability VFX.
// Edge (default) or `firefox`. Fresh CF_ARTIFACT_DIR required (PLAYWRIGHT_PACKAGE for the Playwright install).
import assert from 'node:assert/strict';
import {openSession} from './helpers/cp4d-session.mjs';
const expose = `window.__x={P:player,get squad(){return squadMembers},get run(){return campaignRun},sectors:()=>relayDefense.info(),fx:abilityFx,ab:(m,s,t)=>executeOperatorAbility(m,s,t),act:(i,s,t)=>activateSquadAbility(i,s,t),
 get enemies(){return enemies},get phase(){return phase},set phase(v){phase=v},P_:P,get cmd(){return squadCommand},get consoleUnit(){return campaignContent.commandConsole},get craft(){return craft}};`;
const S = await openSession({tag: 'fr3-state', expose}), {page} = S;
const rt = (ms) => page.waitForTimeout(ms);
const shot = (n) => page.screenshot({path: S.out + '/' + n + '.png'});
const view = (c) => page.evaluate((a) => { const f = __cf; f.setHud(false); f.hideViewmodel(true); f.setCoverPose(a); }, c);
const garrison = () => page.evaluate(() => ({drones: __x.enemies.filter((e) => e.type === 'drone' && !e.dead && !e.dying).map((e) => ({x: Math.round(e.pos.x), y: Math.round(e.pos.y), sky: e.skySpawnT, src: e.encounterSource, ambient: e.ambient})),
    runners: __x.enemies.filter((e) => e.type === 'runner' && !e.dead).length, total: __x.enemies.filter((e) => !e.dead && !e.dying).length, flag: !!__x.run.worldState.labGarrisonSpawned, mission: __cf.missionId, phase: __cf.phaseName}));
const watchSky = () => page.evaluate(() => { window.__sky = {max: 0, ever: 0}; clearInterval(window.__skyT); window.__skyT = setInterval(() => { for (const e of __x.enemies) if (e.type === 'drone' && !e.dead) { window.__sky.max = Math.max(window.__sky.max, e.skySpawnT || 0); if ((e.skySpawnT || 0) > 0) window.__sky.ever++; } }, 100); });
const skyResult = () => page.evaluate(() => { clearInterval(window.__skyT); return window.__sky; });
const startM3 = (how) => page.evaluate((how) => { const c = __cf; c.startMission('sample_zero', how); c.skipIntro(); c.setInvulnerable(true); c.setNoAggro(true); c.pause(false); return true; }, how);
try {
    await S.boot(); await S.startCampaign();

    // ---- 1. M3 initial population in every entry path
    await page.evaluate(() => { const c = __cf; c.pause(true); c.clearTestEnemies(); }); await watchSky(); await startM3('mission_select'); await rt(7000);
    S.rec('m3_mission_select', {...(await garrison()), sky: await skyResult()}, (r) => { assert.equal(r.mission, 'sample_zero'); assert.equal(r.drones.length, 4, JSON.stringify(r.drones)); assert.equal(r.runners, 0); assert.equal(r.total, 4); assert.equal(r.sky.ever, 0, 'drones fell from the sky'); assert(r.flag); assert(r.drones.every((d) => d.sky <= 0 && d.ambient)); });
    const spots = await page.evaluate(() => __x.enemies.filter((e) => e.type === 'drone').map((e) => [Math.round(e.pos.x), Math.round(e.pos.y)]));
    S.rec('m3_garrison_positions', {spots}, (r) => { for (const want of [[372, 708], [349, 728], [336, 716], [348, 706]]) assert(r.spots.some(([x, y]) => Math.hypot(x - want[0], y - want[1]) < 6), 'missing drone near ' + want); });
    // retry (immediate re-entry) and Mission Select again
    await watchSky(); await startM3('mission_select'); await rt(600); await startM3('mission_select'); await rt(4000);
    S.rec('m3_retry', {...(await garrison()), sky: await skyResult()}, (r) => { assert.equal(r.drones.length, 4); assert.equal(r.runners, 0); assert.equal(r.sky.ever, 0); });
    // Continue: checkpoint with one drone killed -> restore keeps exactly the survivors
    await page.evaluate(() => { const d = __x.enemies.filter((e) => e.type === 'drone' && !e.dead)[0]; d.takeDamage(9999); });
    await rt(1500);
    const saved = await page.evaluate(() => { __cf.checkpoint(); return __cf.createCheckpointForTest(); });
    await page.evaluate((c) => __cf.restoreCheckpointForTest(c), saved); await rt(3500);
    S.rec('m3_continue', await garrison(), (r) => { assert.equal(r.drones.length, 3, 'continue must restore the survivors without adding or losing drones: ' + JSON.stringify(r.drones)); assert.equal(r.runners, 0); assert(r.flag); });
    // normal M2 -> M3 transition
    await page.evaluate(() => { const c = __cf; c.startMission('power_through', 'mission_select'); c.skipIntro(); c.pause(true); c.setNoSpawn(true); c.setNoAggro(true); c.setInvulnerable(true); c.clearTestEnemies();
        for (const r of c.relays) r.powered = true; Object.assign(__x.run.worldState, {relaysOnline: true, labAccess: true, shortcutOpen: true}); __x.phase = __x.P_.M2_CONFIRM; __x.run.mainIndex = 4;
        const u = __x.consoleUnit.pos; c.player.pos.set(u.x, u.y + 2); c.pause(false); });
    await rt(500); await watchSky();
    await page.keyboard.down('e'); await page.waitForFunction(() => __cf.missionId === 'sample_zero', undefined, {timeout: 20000}).catch(() => {}); await page.keyboard.up('e'); await rt(8000);
    S.rec('m3_from_m2', {...(await garrison()), sky: await skyResult()}, (r) => { assert.equal(r.mission, 'sample_zero'); assert.equal(r.drones.length, 4, JSON.stringify(r.drones)); assert.equal(r.runners, 0); assert.equal(r.sky.ever, 0); });
    // other missions keep their own Runner enemies (no global removal): the Runner type still spawns on demand
    S.rec('runner_still_available', await page.evaluate(() => { const c = __cf; c.clearTestEnemies(); const e = c.spawnTestEnemy('runner', 8, 0); const ok = e && e.type === 'runner'; c.clearTestEnemies(); return {ok}; }), (r) => assert(r.ok));

    // ---- 2. turrets
    await startM3('mission_select'); await rt(1500); await page.evaluate(() => { __cf.clearTestEnemies(); __cf.setNoSpawn(true); __cf.setNoAggro(true); });
    const t0 = await page.evaluate(() => __cf.labTurretStates());
    S.rec('turret_layout', t0, (r) => { assert.equal(r.length, 2); assert.deepEqual(r[0].pos, [355, 762]); assert.deepEqual(r[1].pos, [372, 764]); for (const t of r) { assert.equal(t.hp, 120); assert(Math.hypot(t.pos[0] - 410, t.pos[1] - 752) >= 28, 'too close to the emergency exit'); assert(Math.hypot(t.pos[0] - 360, t.pos[1] - 774) >= 12.5 && Math.hypot(t.pos[0] - 360, t.pos[1] - 774) <= 18, 'not near the DNA annulus edge'); assert.equal(t.active, false); } });
    await view([352, 745, 3.6, 362, 764, 1.2]); await rt(500); await shot('turrets-inactive-south');
    await page.evaluate(() => { const c = __cf; c.setPhase(21); c.move(373 - c.player.pos.x, 718 - c.player.pos.y); c.interact(2); c.move(364 - c.player.pos.x, 700 - c.player.pos.y); });
    await page.evaluate(() => __cf.restoreLabTurret()); await rt(300);
    S.rec('turrets_restored', await page.evaluate(() => __cf.labTurretStates()), (r) => assert(r.every((t) => t.active && t.hp === 120)));
    // balance + targeting: hostile drone in view of both turrets
    const spawnDrone = (x, y) => page.evaluate(({x, y}) => { const c = __cf; const e = c.spawnTestEnemy('drone', x - c.player.pos.x, y - c.player.pos.y); e.skySpawnT = 0; e.unburrowing = false; e.z = c.terrainHeight(x, y) + 3.2; e.hp = e.maxHp = 400; e.shield = 0; e.ambient = false; e.aggroT = 20; window.__d = e; return true; }, {x, y});
    await page.evaluate(() => { __cf.pause(true); __cf.clearTestEnemies(); __cf.setNoAggro(false); });
    await spawnDrone(366, 746); await page.evaluate(() => { __cf.pause(false); }); await rt(6000);
    S.rec('turret_balance_and_priority', await page.evaluate(() => { const d = window.__d, t = __cf.campaignContent.lab; const ev = [...(t.turret.events || []), ...(t.turret2.events || [])]; return {hp: d.hp, focus: d.focus === t.turret ? 't1' : d.focus === t.turret2 ? 't2' : d.focus === __cf.player ? 'player' : d.focus?.def ? 'squad' : String(d.focus), shots: t.turret.shots + t.turret2.shots, dmg: ev.map((e) => e.rawDamage), turretHp: __cf.labTurretStates().map((x) => x.hp), attacks: d.attackCount}; }),
        (r) => { assert(r.shots >= 2, 'turrets never fired'); assert(r.dmg.every((d) => d === 14)); assert(r.hp < 400); });
    // a drone that engages a turret damages it (EnemyShot -> takeDamage) and never a friendly through it
    const prio = await page.evaluate(async () => { const c = __cf, t = c.campaignContent.lab; c.pause(true); c.clearTestEnemies(); const e = c.spawnTestEnemy('drone', 366 - c.player.pos.x, 745 - c.player.pos.y); e.skySpawnT = 0; e.unburrowing = false; e.z = c.terrainHeight(366, 745) + 3.2; e.hp = e.maxHp = 1e6; e.shield = 0; e.ambient = false; e.aggroT = 20; e.attackT = 0; e.reactionT = 0; window.__d2 = e; c.pause(false);
        const out = {focusTurret: false, hpBefore: c.labTurretStates().map((x) => x.hp)};
        for (let i = 0; i < 80; i++) { await new Promise((r) => setTimeout(r, 100)); if (e.focus === t.turret || e.focus === t.turret2) out.focusTurret = true; }
        out.hpAfter = c.labTurretStates().map((x) => x.hp); return out; });
    S.rec('drone_prioritises_turret', prio, (r) => { assert(r.focusTurret, 'drone never focused a turret'); assert(r.hpAfter[0] + r.hpAfter[1] < r.hpBefore[0] + r.hpBefore[1], 'turrets took no damage from the drone'); });
    // destruction: no fire, no reactivation, persisted through checkpoint; drones fall back to the squad
    // Isolate persistence from the preceding sustained-fire damage trial: that
    // trial can now legitimately destroy either turret before this test starts.
    await page.evaluate(() => { const c=__cf;c.startMission('sample_zero','mission_select');c.skipIntro();c.pause(true);c.setNoSpawn(true);c.setNoAggro(true);c.clearTestEnemies();c.restoreLabTurret(); });
    const destroyed = await page.evaluate(() => { const r0 = __cf.damageLabTurret(0, 500); __cf.restoreLabTurret(); return {r0, states: __cf.labTurretStates(), shotsBefore: __cf.labTurretStates()[0].shots}; });
    await page.evaluate(() => { __cf.pause(false); }); await rt(300); await spawnDrone(366, 746); await rt(3500);
    const afterKill = await page.evaluate(() => { const o = {states: __cf.labTurretStates(), focus0: window.__d.focus === __cf.campaignContent.lab.turret}; __cf.pause(true); __cf.clearTestEnemies(); return o; });
    S.rec('turret_destruction', {destroyed, afterKill}, (r) => { assert.equal(r.destroyed.r0.destroyed, true); assert.equal(r.afterKill.states[0].active, false); assert.equal(r.afterKill.states[0].hp, 0); assert.equal(r.afterKill.states[0].shots, r.destroyed.shotsBefore, 'destroyed turret fired'); assert.equal(r.afterKill.focus0, false); assert.equal(r.afterKill.states[1].active, true); });
    const ck = await page.evaluate(() => { __cf.checkpoint(); return __cf.createCheckpointForTest(); });
    await page.evaluate((c) => __cf.restoreCheckpointForTest(c), ck); await rt(1500);
    S.rec('turret_destroyed_persists', await page.evaluate(() => __cf.labTurretStates()), (r) => { assert.equal(r[0].hp, 0); assert.equal(r[0].destroyed, true); assert.equal(r[0].active, false); assert.equal(r[1].active, true); });
    await view([362, 745, 3.4, 355, 762, 1.2]); await rt(500); await shot('turret1-destroyed');
    await view([364, 748, 4.0, 372, 764, 1.2]); await rt(500); await shot('turret2-active');
    // fresh run: full HP again
    await startM3('mission_select'); await rt(1500);
    S.rec('turret_hp_reset_on_new_run', await page.evaluate(() => __cf.labTurretStates()), (r) => assert(r.every((t) => t.hp === 120 && !t.destroyed)));
} catch (e) { S.report.failure = String(e.stack || e); console.error(e); }
await S.close();
