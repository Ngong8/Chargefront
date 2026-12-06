// CP4-F-R1 (open bays, 2nd turret, 4-drone M4 wave, shield 56) built on the CP4-F1 verification: M1->M2 drone removal, M3 drone-bay deployment, M3->M4 bays and creature removal,
// Campaign shield capacity, activation SFX keys. Edge by default, `firefox` for Firefox. Needs a fresh CF_ARTIFACT_DIR.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {openSession} from './helpers/cp4d-session.mjs';
import {campaignClick} from './menu-helpers.mjs';

const S = await openSession({tag: 'cp4f'});
const {page, report} = S;
const info = () => page.evaluate(() => __cf.droneBayInfo());
const rt = async (ms) => page.waitForTimeout(ms);
const shot = async (name) => page.screenshot({path: resolve(S.out, name + '.png')});
const view = (c) => page.evaluate((a) => { const f = __cf; f.setHud(false); f.hideViewmodel(true); f.setCoverPose([a[0], a[1], a[2], a[3], a[4], a[5]]); }, c);
try {
    await S.boot();
    await campaignClick(page); await page.locator('[data-sound-mode="full"]').click(); await page.locator('#btn-sound-start').click();
    await page.waitForFunction(() => __cf.intro && !__cf.intro.prewarmPending, undefined, {timeout: 120000}); await page.keyboard.press('Enter');
    await page.evaluate(() => { const c = __cf; c.setInvulnerable(true); c.clearTestEnemies(); c.suppressAbilityAutonomy(1e6); });

    // ---- Shield (Mission 1, campaign)
    const sh = await page.evaluate(() => __cf.campaignShieldInfo());
    S.rec('shield_campaign', sh, (r) => { assert.equal(r.commander.max, 56); assert.equal(r.mode, 'campaign'); assert.deepEqual(r.squad.map((m) => m.max), [60, 50, 54]); assert.equal(r.commander.shield, 56); });

    // ---- A. M1 -> M2: no scripted facility garrison drones
    await page.evaluate(() => { __cf.setNoAggro(true); __cf.completeMission(); });
    await rt(1500);
    const m2 = await page.evaluate(() => ({mission: __cf.missionId, drones: __cf.enemies?.filter?.((e) => e.type === 'drone').map((e) => e.encounterSource) ?? 'n/a', total: __cf.enemies?.length}));
    S.rec('m1_to_m2', m2, (r) => { assert.equal(r.mission, 'power_through'); assert.deepEqual(r.drones, []); });

    // ---- B. M3 stabilisation via bays
    await page.evaluate(() => { const c = __cf; c.completeMission(); c.setNoSpawn(true); c.setNoAggro(true); c.clearTestEnemies(); });
    await rt(1500);
    S.rec('m3_start', await page.evaluate(() => ({mission: __cf.missionId, phase: __cf.phaseName})), (r) => assert.equal(r.mission, 'sample_zero'));
    const cfg = await page.evaluate(() => __cf.droneBayConfig());
    const bayAreas=cfg.layout.m3.areas, split=bayAreas.reduce((n,a)=>n+a.columns.reduce((v,x)=>v+x,0)/a.columns.length,0)/bayAreas.length;
    const inCradle=d=>bayAreas.some(a=>d.x>a.columns[0]-1.25&&d.x<a.columns.at(-1)+1.25&&d.y>a.wall&&d.y<a.wall+1.6);
    const bay0 = await info();
    S.rec('m3_bay_idle', {slots: bay0.slots.filter((s) => s.system === 'm3').length, m4slots: bay0.slots.filter((s) => s.system === 'm4').length, hasShutter: 'shutterOpen' in bay0},
        (r) => { assert.equal(r.slots, 12); assert.equal(r.m4slots, 4); assert.equal(r.hasShutter, false); });
    await view([385, 752, 3.6, 375, 736, 2.4]); await rt(600); await shot('m3-bay-south-closed');
    await view([388, 756, 3.6, 396, 736, 2.4]); await rt(600); await shot('m3-bay-southeast-closed');
    await view([380, 775, 2.8, 396, 771, 1.2]); await rt(400); await shot('m3-turret-east-inactive');
    S.rec('turret2_inactive', await page.evaluate(() => ({t1: __cf.labTurretInfo(), t2: __cf.labTurret2Info()})), (r) => { assert(r.t2); assert.equal(r.t2.active, false); assert.equal(r.t2.reason, 'inactive'); });
    await page.evaluate(() => { const c = __cf; c.setPhase(21); c.move(373 - c.player.pos.x, 718 - c.player.pos.y); c.interact(2); c.move(364 - c.player.pos.x, 774 - c.player.pos.y); for (let i = 0; i < c.squad.length; i++) { c.squad[i].pos.x = 350 + i * 10; c.squad[i].pos.y = 762; } });
    await page.evaluate(() => __cf.waitCombatPreparation());
    await page.evaluate(() => __cf.interact(2));
    await rt(500);
    S.rec('m3_stab_state', await page.evaluate(() => ({phase: __cf.phaseName, enc: __cf.campaignRun.encounter.state})), (r) => assert.equal(r.phase, 'M3_STABILIZE'));
    await page.evaluate(() => { const c = __cf; c.setNoSpawn(false); c.setNoAggro(false); c.advanceFinalEncounter(0); });
    const timeline = []; let maxLive = 0, maxLaunching = 0, shot1 = false, shot2 = false;
    for (let i = 0; i < 80; i++) {
        await page.evaluate(() => { const c = __cf, e = c.campaignRun.encounter; if (e.state === 'defence') e.t = Math.min(e.t, 5); });
        await rt(250);
        const b = await info();
        maxLive = Math.max(maxLive, b.m3Live); maxLaunching = Math.max(maxLaunching, b.launching);
        timeline.push({t: i * 0.25, live: b.m3Live, launching: b.launching, open: b.slots.filter((s) => s.system === 'm3' && s.open > 0.5).length, drones: b.drones.filter((d) => d.launching).map((d) => [+d.x.toFixed(1), +d.y.toFixed(1), +d.z.toFixed(1)])});
        if (!shot1 && b.launching && b.slots.some((s) => s.open > 0.9)) { shot1 = true; await shot('m3-bay-launch-hatch'); }
        if (!shot2 && b.drones.filter((d) => d.launching).length >= 2) { shot2 = true; await shot('m3-bay-launch-two'); }
    }
    writeFileSync(resolve(S.out, 'm3-timeline.json'), JSON.stringify(timeline));
    // Save/Continue while a drone is physically mid-launch: restored drones must not be stuck inside the hangar.
    for (let i = 0; i < 40; i++) { const b = await info(); if (b.launching) break; await rt(250); }
    const mid = await info();
    const savedMid = await page.evaluate(() => { __cf.checkpoint(); return __cf.createCheckpointForTest(); });
    await page.evaluate((c) => __cf.restoreCheckpointForTest(c), savedMid); await rt(1200);
    const rest = await info();
    S.rec('m3_restore_mid_launch', {before: mid.drones.length, launching: mid.launching, after: rest.drones.length, stuck: rest.drones.filter((d) => !d.launching && inCradle(d)).length},
        (r) => { assert.equal(r.stuck, 0); assert(r.after <= r.before + 1); });
    const bayEnd = await info();
    S.rec('m3_deploy', {maxLive, maxLaunching, limits: cfg.config.m3.activeLimitByStage, drones: bayEnd.drones.length, outside: bayEnd.drones.filter((d) => !d.launching && d.y > 744).length, inRoomIdle: bayEnd.drones.filter((d) => !d.launching && inCradle(d)).length},
        (r) => { assert(r.maxLive >= 1, 'no bay drones launched'); assert(r.maxLive <= 8); assert.equal(r.inRoomIdle, 0, 'free drone stuck in a cradle'); });
    S.rec('m3_launch_areas', {areas: [...new Set(timeline.flatMap((t) => t.drones.map((d) => (d[0] < split ? 'south' : 'southEast'))))]}, (r) => assert(r.areas.length === 2, 'both doorway blocks must launch drones: ' + r.areas));

    // ---- B2. second security turret: needs the same optional restoration, then fires on a real hostile in its arc
    await page.evaluate(() => { const c = __cf; c.setNoSpawn(true); c.clearTestEnemies(); c.pause(true); });
    const tgt = (x, y) => page.evaluate(({x, y}) => { const c = __cf; c.clearTestEnemies(); const e = c.spawnTestEnemy('drone', x - c.player.pos.x, y - c.player.pos.y); e.skySpawnT = 0; e.unburrowing = false; e.z = c.terrainHeight(x, y) + 3.2; e.hp = e.maxHp = 1000; e.shield = 0; e.speed = 0; e.attackT = 999; c.campaignContent.lab.turret2.scanT = 0; c.campaignContent.lab.turret.scanT = 0; window.__t2 = e; c.pause(false); return 0; }, {x, y});
    await tgt(380, 752); await rt(900);
    S.rec('turret2_unrestored_idle', await page.evaluate(() => ({hp: window.__t2.hp, t2: __cf.labTurret2Info()})), (r) => { assert.equal(r.t2.shots, 0); assert.equal(r.t2.active, false); assert.equal(r.t2.target, null); });
    await page.evaluate(() => { __cf.pause(true); __cf.restoreLabTurret(); });
    await page.evaluate(() => { __cf.pause(false); }); await rt(300);
    await tgt(380, 752); await rt(1500);
    S.rec('turret2_restored_fires', await page.evaluate(() => ({hp: window.__t2.hp, t2: __cf.labTurret2Info(), t1: __cf.labTurretInfo()})), (r) => { assert(r.t2.active); assert(r.t2.shots >= 1, 'second turret never fired: ' + JSON.stringify(r.t2)); assert(r.hp < 1000); });
    await view([380, 760, 3.2, 396, 771, 1.4]); await rt(500); await shot('m3-turret-east-active');
    await page.evaluate(() => { __cf.clearTestEnemies(); });

    // ---- C. complete stabilisation -> M4
    await page.evaluate(() => { const c = __cf; c.setNoSpawn(true); c.clearTestEnemies(); c.setNoAggro(true); c.move(364 - c.player.pos.x, 774 - c.player.pos.y); c.advanceFinalEncounter(95); c.advanceFinalEncounter(4); });
    await page.waitForFunction(() => __cf.missionId === 'break_contact', undefined, {timeout: 30000}).catch(() => {});
    await rt(2500);
    const m4 = await page.evaluate(() => ({mission: __cf.missionId, phase: __cf.phaseName, enemies: __cf.enemies?.filter?.((e) => !e.dead).map((e) => e.type + ':' + (e.encounterSource || '')) ?? 'n/a', unburrowing: __cf.enemies?.filter?.((e) => e.unburrowing).length}));
    S.rec('m4_start', m4, (r) => { assert.equal(r.mission, 'break_contact'); assert(!r.enemies.some((e) => e.startsWith('shielded') || e.startsWith('runner')), 'creatures present at M4 start'); assert.equal(r.unburrowing, 0); });
    // M4 bays
    await page.evaluate(() => { const c = __cf; c.setNoSpawn(false); c.setNoAggro(false); c.move(414 - c.player.pos.x, 752 - c.player.pos.y); });
    await view([430, 752, 3.0, 446, 738, 2.6]);
    let m4max = 0, m4shot = false, m4maxLaunching = 0, m4firstWave = null;
    for (let i = 0; i < 70; i++) { await rt(250); const b = await info(); m4max = Math.max(m4max, b.m4Live); m4maxLaunching = Math.max(m4maxLaunching, b.launching); if (!m4firstWave && b.launching) m4firstWave = {launching: b.launching, units: b.slots.filter((s) => s.system === 'm4' && s.busy).map((s) => s.id.slice(0, 3))}; if (!m4shot && b.launching && b.slots.some((s) => s.system === 'm4' && s.open > 0.9)) { m4shot = true; await shot('m4-bay-launch'); } }
    const b4 = await info();
    S.rec('m4_deploy', {m4maxLaunching, m4firstWave, m4max, launched: b4.m4Launched, world: b4.m4WorldLaunched, live: b4.m4Live, limit: cfg.config.m4.activeLimit, total: cfg.config.m4.totalDrones},
        (r) => { assert.equal(r.launched, 4); assert.equal(r.m4max, 4); assert(r.m4maxLaunching >= 4, 'not simultaneous: ' + r.m4maxLaunching); assert.equal(new Set(r.m4firstWave.units).size, 2); assert(r.m4max <= r.limit); assert(r.launched <= r.total); assert.equal(r.world, r.launched); });
    const savedM4 = await page.evaluate(() => { __cf.checkpoint(); return __cf.createCheckpointForTest(); });
    await page.evaluate((c) => __cf.restoreCheckpointForTest(c), savedM4); await rt(1500);
    const rest4 = await info();
    S.rec('m4_restore', {launchedBefore: b4.m4Launched, worldAfter: rest4.m4WorldLaunched, dronesBefore: b4.drones.length, dronesAfter: rest4.drones.length, creatures: await page.evaluate(() => __cf.enemies.filter((e) => !e.dead && e.type !== 'drone').length)},
        (r) => { assert.equal(r.worldAfter, r.launchedBefore); assert(r.dronesAfter <= r.dronesBefore + 1); assert.equal(r.creatures, 0); });
    await view([416, 756, 3.0, 446, 738, 2.6]); await rt(400); await shot('m4-bay-idle');

    // ---- Shield after transitions
    S.rec('shield_m4', await page.evaluate(() => __cf.campaignShieldInfo()), (r) => { assert.equal(r.commander.max, 56); assert.deepEqual(r.squad.map((m) => m.max), [60, 50, 54]); });
    await page.evaluate(() => { __cf.startEndlessMode?.(); });
    await rt(1500);
    S.rec('shield_endless', await page.evaluate(() => __cf.campaignShieldInfo()), (r) => { assert.equal(r.mode, 'endless'); assert.equal(r.commander.max, 100); });
} catch (e) { report.failure = String(e.stack || e); console.log('FAILURE', report.failure); } finally { await S.close(); }
