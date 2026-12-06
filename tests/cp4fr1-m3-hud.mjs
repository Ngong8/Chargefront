// CP4-F-R1: the M3 stabilisation/defence must not emit stage commentary ("drone pressure", "final drone defence", "transfer complete"...)
// while the real director/timing is unchanged. Records every notify() text and the HUD objective/progress strings across the full
// lockdown -> 90 s defence -> transfer -> M4 flow.
import assert from 'node:assert/strict';
import {openSession} from './helpers/cp4d-session.mjs';
const expose = `window.__n=[];{const n=notify;notify=function(t,c){window.__n.push(t);return n(t,c);};}
window.__hud=()=>({objective:objectiveLine(),enc:{state:campaignRun.encounter.state,t:+campaignRun.encounter.t.toFixed(1),stage:campaignRun.encounter.stage,transferT:+(campaignRun.encounter.transferT||0).toFixed(1)}});`;
const S = await openSession({tag: 'fr1-m3-hud', expose}), {page} = S;
try {
    await S.boot(); await S.startCampaign();
    await page.evaluate(() => { const c = __cf; c.setInvulnerable(true); c.clearTestEnemies(); c.setNoAggro(true); c.suppressAbilityAutonomy(1e6); c.setNoAggro(true); });
    await page.evaluate(() => { const c = __cf; c.startMission('sample_zero', 'mission_select'); c.skipIntro(); c.setNoSpawn(true); c.setNoAggro(true); c.setInvulnerable(true); c.clearTestEnemies(); });
    await page.waitForTimeout(1500);
    await page.evaluate(() => { const c = __cf; c.setPhase(21); c.move(373 - c.player.pos.x, 718 - c.player.pos.y); c.interact(2); c.move(364 - c.player.pos.x, 774 - c.player.pos.y); for (let i = 0; i < c.squad.length; i++) { c.squad[i].pos.x = 350 + i * 10; c.squad[i].pos.y = 762; } });
    await page.evaluate(() => __cf.waitCombatPreparation()); await page.evaluate(() => { window.__n.length = 0; __cf.interact(2); });
    await page.waitForTimeout(600);
    assert.equal(await page.evaluate(() => __cf.phaseName), 'M3_STABILIZE');
    await page.evaluate(() => { __cf.setNoSpawn(false); __cf.advanceFinalEncounter(0); });
    const timeline = [];
    for (const secs of [1, 29, 1, 29, 1, 29, 5]) { await page.evaluate((s) => { __cf.advanceFinalEncounter(s); }, secs); timeline.push(await page.evaluate(() => ({hud: __hud(), bar: __cf.hudProgressText?.() ?? null}))); }
    const enc = await page.evaluate(() => __hud().enc);
    // run the transfer to completion (M4 start)
    await page.evaluate(() => { __cf.setNoSpawn(true); __cf.clearTestEnemies(); __cf.move(364 - __cf.player.pos.x, 774 - __cf.player.pos.y); __cf.advanceFinalEncounter(95); __cf.advanceFinalEncounter(4); });
    await page.waitForFunction(() => __cf.missionId === 'break_contact', undefined, {timeout: 30000}).catch(() => {});
    const notes = await page.evaluate(() => window.__n.slice());
    S.rec('m3_hud_notifications', {notes, enc, timeline: timeline.map((t) => t.hud)}, (r) => {
        const banned = /drone pressure|final drone defence|PURGE|STABILIZATION (30|60)s|STABILIZATION COMPLETE|^TRANSFER COMPLETE|exits remain locked/i;
        assert(!r.notes.some((n) => banned.test(n)), 'stage commentary still shown: ' + r.notes.filter((n) => banned.test(n)));
        assert(r.timeline.some((t) => t.enc.stage === 2), 'director stages still advance');
    });
} catch (e) { S.report.failure = String(e.stack || e); console.error(e); }
await S.close();
