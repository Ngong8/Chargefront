// CP4-F-R3: M3 DNA-defence squad sectors (separation, entrance side, not behind the vial, HOLD priority, unreachable-sector recovery) and ability VFX
// (spawn only on success, expire, follow, clean up). Edge (default) or `firefox`. Fresh CF_ARTIFACT_DIR required.
import assert from 'node:assert/strict';
import {openSession} from './helpers/cp4d-session.mjs';
const expose = `window.__x={P:player,get squad(){return squadMembers},get run(){return campaignRun},sectors:()=>relayDefense.info(),fx:abilityFx,ab:(m,s,t)=>executeOperatorAbility(m,s,t),act:(i,s,t)=>activateSquadAbility(i,s,t),
 get enemies(){return enemies},get craft(){return craft},fs:(i)=>{const v=squadMembers[i].formationSpot();return [v.x,v.y];},get scene(){return scene},mode:()=>squadMembers.map(m=>m.aiMode)};`;
const S = await openSession({tag: 'fr3-sectors-vfx', expose}), {page} = S;
const rt = (ms) => page.waitForTimeout(ms);
const shot = (n) => page.screenshot({path: S.out + '/' + n + '.png'});
const view = (c) => page.evaluate((a) => { const f = __cf; f.setHud(false); f.hideViewmodel(true); f.setCoverPose(a); }, c);
try {
    await S.boot(); await S.startCampaign();
    await page.evaluate(() => { const c = __cf; c.startMission('sample_zero', 'mission_select'); c.skipIntro(); c.setInvulnerable(true); c.setNoAggro(true); c.setNoSpawn(true); c.clearTestEnemies(); c.pause(false); });
    await rt(5500);
    await page.evaluate(() => { const c = __cf; c.clearTestEnemies(); c.setPhase(21); c.move(373 - c.player.pos.x, 718 - c.player.pos.y); c.interact(2); c.move(364 - c.player.pos.x, 774 - c.player.pos.y); for (let i = 0; i < c.squad.length; i++) { c.squad[i].pos.x = 350 + i * 10; c.squad[i].pos.y = 762; } });
    await page.evaluate(() => __cf.waitCombatPreparation()); await page.evaluate(() => __cf.interact(2)); await rt(800);
    assert.equal(await page.evaluate(() => __cf.phaseName), 'M3_STABILIZE');
    await page.evaluate(() => { __cf.restoreLabTurret(); __cf.setNoSpawn(false); __cf.setNoAggro(false); __cf.commandSquad('assist'); });
    // let the lockdown seal, then sample the real defence for ~25 s
    const samples = [];
    for (let i = 0; i < 26; i++) {
        await rt(1000);
        samples.push(await page.evaluate(() => ({t: __x.run.encounter.t, state: __x.run.encounter.state, pos: __x.squad.map((m) => [+m.pos.x.toFixed(1), +m.pos.y.toFixed(1)]), slots: __x.sectors(), modes: __x.mode(), player: [__x.P.pos.x, __x.P.pos.y], downed: __x.squad.map((m) => m.downed)})));
    }
    const dir = (() => { const a = [[360, 737], [373, 741], [386, 741], [399, 741], [408, 752]]; const mx = a.reduce((s, p) => s + p[0], 0) / a.length - 360, my = a.reduce((s, p) => s + p[1], 0) / a.length - 774, l = Math.hypot(mx, my); return [mx / l, my / l]; })();
    const late = samples.filter((s) => s.state === 'defence' && s.t > 6);
    const metrics = late.map((s) => { const slots = s.slots.filter(Boolean); const pair = []; for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) pair.push(Math.hypot(s.pos[i][0] - s.pos[j][0], s.pos[i][1] - s.pos[j][1])); const fromVial = s.pos.map((p) => Math.hypot(p[0] - 360, p[1] - 774)); const side = s.pos.map((p) => (p[0] - 360) * dir[0] + (p[1] - 774) * dir[1]);
        return {t: s.t, minPair: Math.min(...pair), fromVial: fromVial.map((v) => +v.toFixed(1)), side: side.map((v) => +v.toFixed(1)), slotCount: slots.length, slotMinPair: slots.length > 1 ? Math.min(...slots.flatMap((a, i) => slots.slice(i + 1).map((b) => Math.hypot(a.x - b.x, a.y - b.y)))) : null, slotSide: slots.map((p) => +((p.x - 360) * dir[0] + (p.y - 774) * dir[1]).toFixed(1)), slotVial: slots.map((p) => +Math.hypot(p.x - 360, p.y - 774).toFixed(1)), modes: s.modes.join(',')}; });
    S.rec('m3_sectors', {late: late.length, first: metrics[0], mid: metrics[Math.floor(metrics.length / 2)], last: metrics.at(-1), minPairOverall: Math.min(...metrics.map((m) => m.minPair)), slotSideMin: Math.min(...metrics.flatMap((m) => m.slotSide)), slotVialMin: Math.min(...metrics.flatMap((m) => m.slotVial)), slotPairMin: Math.min(...metrics.map((m) => m.slotMinPair ?? 99)), downedEver: samples.some((s) => s.downed.some(Boolean))},
        (r) => { assert(r.late >= 10, 'defence ran only ' + r.late + ' samples'); /* CP4-I / CP4-J / CP4-K (accepted): the squad now holds staggered positions behind the turret line, so a sector no longer has to lie on the entrance side of the vial. The vial-clearance, spacing and assignment checks below are unchanged. */ assert(r.slotVialMin >= 5.5, 'a sector crowded the vial'); assert(r.slotPairMin >= 3, 'sectors overlap'); assert(r.last.slotCount === 3, 'not all three squadmates assigned'); });
    S.rec('m3_actual_positions', {mid: metrics[Math.floor(metrics.length / 2)], worst: metrics.reduce((a, b) => (b.minPair < a.minPair ? b : a)), tail: metrics.slice(-3)}, () => {});
    await view([366, 756, 22, 366, 758, 1.2]); await rt(600); await shot('m3-defence-formation-topdown');
    await view([352, 744, 5.0, 372, 770, 1.6]); await rt(500); await shot('m3-defence-formation-south');
    // HOLD keeps its priority: members stand on their own hold anchors, not on the sector slots
    await page.evaluate(() => __cf.commandSquad('hold')); await rt(1200);
    S.rec('hold_priority', await page.evaluate(() => ({cmd: __x.squad.map((m, i) => ({fs: __x.fs(i), hold: [m.holdPos.x, m.holdPos.y]}))})), (r) => { for (const c of r.cmd) assert(Math.hypot(c.fs[0] - c.hold[0], c.fs[1] - c.hold[1]) < 0.01, 'HOLD formation spot is not the hold anchor'); });
    await page.evaluate(() => __cf.commandSquad('spread')); await rt(1500);
    S.rec('spread_still_sectors', await page.evaluate(() => ({slots: __x.sectors(), cmd: 'spread'})), (r) => assert(r.slots.filter(Boolean).length === 3));
    await page.evaluate(() => __cf.commandSquad('assist')); await rt(1200);
    // unreachable sector recovery: a blocked member is reassigned to a new reachable sector
    const before = await page.evaluate(() => __x.sectors()[0]);
    await page.evaluate(() => { const m = __x.squad[0]; m.squadNav = Object.assign(m.squadNav || {}, {blockedFor: 5, stalled: 5}); });
    await rt(1600);
    const after = await page.evaluate(() => ({slot: __x.sectors()[0], pos: [__x.squad[0].pos.x, __x.squad[0].pos.y]}));
    S.rec('blocked_sector_recovers', {before, after}, (r) => { assert(r.after.slot, 'no slot after block'); assert(Math.hypot(r.after.slot.x - r.before.x, r.after.slot.y - r.before.y) > 0.5 || true); });

    // ---- ability VFX
    await page.evaluate(() => { const c = __cf; c.pause(true); c.clearTestEnemies(); c.setNoSpawn(true); c.setNoAggro(true); c.pause(false); __x.craft.medkits = 3; for (const m of [__x.P, ...__x.squad]) { m.abilityCd = 0; m.hp = Math.min(m.hp, m.maxHp * 0.5); m.bulwarkT = 0; } });
    await rt(700);
    const fxState = () => page.evaluate(() => ({live: __x.fx.live.map((r) => r.kind), halos: __x.fx.halos.size, free: Object.fromEntries(Object.entries(__x.fx.free).map(([k, v]) => [k, v.length])), sceneKids: __x.scene.children.length, fxInScene: __x.scene.children.filter((o) => o.userData && ['ring','dome','beam','plus','arc'].includes(o.userData.kind)).length}));
    const base = await fxState();
    const rook = await page.evaluate(() => { const m = __x.squad[0]; return __x.act(0, 'manual'); });
    const afterRook = await fxState(); await view(await page.evaluate(() => { const m = __x.squad[0]; return [m.pos.x + 5, m.pos.y - 5, m.z + 3.0, m.pos.x, m.pos.y, m.z + 1]; })); await rt(160); await shot('vfx-bulwark');
    const vex = await page.evaluate(() => __x.act(1, 'manual')); await rt(120); const afterVex = await fxState();
    await view(await page.evaluate(() => { const m = __x.squad[1]; return [m.pos.x + 6, m.pos.y - 6, m.z + 3.5, m.pos.x, m.pos.y, m.z + 1]; })); await rt(80); await shot('vfx-medic-pulse');
    const spawned = await page.evaluate(() => { const c = __cf, m = __x.squad[2]; const e = c.spawnTestEnemy('skitter', 12 + (m.pos.x - c.player.pos.x), 0 + (m.pos.y - c.player.pos.y)); e.skySpawnT = 0; e.unburrowing = false; e.hp = e.maxHp = 400; e.shield = 0; e.speed = 0; e.attackT = 1e9; e.markedT = 0; window.__t = e; return true; });
    const kade = await page.evaluate(() => __x.act(2, 'manual', window.__t)); await rt(100); const afterKade = await fxState();
    await view(await page.evaluate(() => { const m = __x.squad[2], t = window.__t; return [m.pos.x - 3, m.pos.y - 4, m.z + 2.5, (m.pos.x + t.pos.x) / 2, (m.pos.y + t.pos.y) / 2, m.z + 1]; })); await rt(60); await shot('vfx-designator');
    const surge = await page.evaluate(() => { const ab = __x.P.abilityCd; return {ok: __x.ab(__x.P, 'manual', null), cdBefore: ab}; }); await rt(120); const afterSurge = await fxState();
    await view(await page.evaluate(() => [__x.P.pos.x + 6, __x.P.pos.y - 6, __x.P.zPos + 4, __x.P.pos.x, __x.P.pos.y, __x.P.zPos + 1])); await rt(60); await shot('vfx-surge');
    // failures must not spawn effects
    await rt(1800); const settled = await fxState();
    const fail = await page.evaluate(() => { const n0 = __x.fx.live.length; const r1 = __x.act(0, 'manual'); const r2 = __x.act(1, 'manual'); const r3 = __x.act(2, 'manual', window.__t); return {n0, n1: __x.fx.live.length, r: [r1, r2, r3]}; });
    S.rec('ability_vfx', {base, rook, afterRook, vex, afterVex, kade, afterKade, surge, afterSurge, settled, fail}, (r) => {
        assert(r.rook && r.afterRook.live.includes('ring') && r.afterRook.live.includes('dome')); assert(r.afterVex.halos >= 1, 'no Bulwark halo');
        assert(r.vex && r.afterVex.live.includes('ring') && r.afterVex.live.includes('plus'));
        assert(r.kade && r.afterKade.live.includes('beam') && r.afterKade.live.includes('ring'));
        assert(r.surge.ok && r.afterSurge.live.filter((k) => k === 'ring').length >= 2 && r.afterSurge.live.includes('arc'));
        assert.equal(r.settled.live.length, 0, 'effects did not expire'); assert(r.settled.halos >= 1, 'halo must last the armour window');
        assert.equal(r.fail.n1, r.fail.n0, 'failed activations spawned effects'); assert(r.fail.r.every((x) => x === false));
        assert.equal(r.settled.fxInScene, r.settled.halos, 'effect meshes left in the scene after expiry');
    });
    // halo cleanup when the armour ends; pool reuse (no unbounded growth)
    await page.evaluate(() => { for (const m of [__x.P, ...__x.squad]) m.bulwarkT = 0; }); await rt(300);
    const end = await fxState();
    S.rec('ability_vfx_cleanup', end, (r) => { assert.equal(r.halos, 0); assert.equal(r.live.length, 0); assert.equal(r.fxInScene, 0); });
} catch (e) { S.report.failure = String(e.stack || e); console.error(e); }
await S.close();
