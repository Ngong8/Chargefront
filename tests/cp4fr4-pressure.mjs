// CP4-F-R4: M3 defence pressure (bay launches come in waves of 2-3, higher live limits) and turret reaction of drones from BOTH bay blocks
// (the south-east block next to the emergency exit used to be out of the 30 m turret focus range). The squad/player wait in the far north-west corner so any
// reaction to the turrets cannot be explained by a nearby player. Edge (default) or `firefox`; fresh CF_ARTIFACT_DIR required.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const expose = `window.__x={P:player,get squad(){return squadMembers},get run(){return campaignRun},get enemies(){return enemies}};`;
const S = await openSession({tag: 'fr4-pressure', expose,sourceHtml:process.argv.includes('--incoming')?readFileSync('_playtest/m43/cp4/gr2-fr6-20261115/baseline/chargefront.html','utf8'):undefined}), {page} = S;
const rt = (ms) => page.waitForTimeout(ms);
try {
    await S.boot(); await S.startCampaign();
    await page.evaluate(() => { const c = __cf; c.startMission('sample_zero', 'mission_select'); c.skipIntro(); c.setInvulnerable(true); c.setNoAggro(true); c.setNoSpawn(true); c.clearTestEnemies(); c.pause(false); });
    await rt(5500);
    await page.evaluate(() => { const c = __cf; c.clearTestEnemies(); c.setPhase(21); c.move(373 - c.player.pos.x, 718 - c.player.pos.y); c.interact(2); c.move(364 - c.player.pos.x, 774 - c.player.pos.y); for (let i = 0; i < c.squad.length; i++) { c.squad[i].pos.x = 350 + i * 10; c.squad[i].pos.y = 762; } });
    await page.evaluate(() => __cf.waitCombatPreparation()); await page.evaluate(() => __cf.interact(2)); await rt(800);
    assert.equal(await page.evaluate(() => __cf.phaseName), 'M3_STABILIZE');
    await page.evaluate(() => { __cf.restoreLabTurret(); __cf.setNoSpawn(false); __cf.setNoAggro(false); __cf.commandSquad('hold'); const P = __x.P; P.pos.set(338, 790); __x.squad.forEach((m, i) => { m.pos.set(336 + i * 2, 792); m.holdPos.set(m.pos.x, m.pos.y); }); });
    await page.evaluate(() => {
        window.__p = {drones: new Map(), samples: []};
        window.__pt = setInterval(() => {
            const c = __cf, lab = c.campaignContent.lab, t = [lab.turret, lab.turret2], P = window.__p;
            let launching = 0, live = 0;
            for (const e of __x.enemies) if (e.type === 'drone' && !e.dead && !e.dying && e.encounterSource === 'm3_stabilization') {
                live++; if (e.bayLaunch) launching++;
                // R5 relocates both groups west of the old x385 split. Derive identity from the layout.
                const areas=c.droneBayConfig().layout.m3.areas, split=areas.reduce((n,a)=>n+a.columns.reduce((v,x)=>v+x,0)/a.columns.length,0)/areas.length;
                let r = P.drones.get(e); if (!r) { r = {born: performance.now(), x0: e.pos.x, block: e.pos.x < split ? 'south' : 'southEast', launchEnd: null, turretAt: null, shots: 0}; P.drones.set(e, r); }
                if (!e.bayLaunch && r.launchEnd == null) { r.launchEnd = performance.now(); r.turretOpportunity = t.some(q=>q.active&&!q.destroyed); }
                if (r.turretAt == null && (e.focus === t[0] || e.focus === t[1])) r.turretAt = performance.now();
                r.maxDist = Math.max(r.maxDist || 0, Math.min(...t.map((q) => Math.hypot(q.pos.x - e.pos.x, q.pos.y - e.pos.y))));
            }
            P.samples.push({t: performance.now(), launching, live, stage: __x.run.encounter.stage, et: __x.run.encounter.t});
        }, 250);
    });
    for (let i = 0; i < (process.argv.includes('--real-clock')?31:14); i++) { await rt(3000); if(!process.argv.includes('--real-clock'))await page.evaluate(() => { const e = __x.run.encounter; if (e.state === 'defence') e.t = Math.min(e.t + 4, 85); }); }   // speed the 90 s clock so all three stages run
    const res = await page.evaluate(() => {
        clearInterval(window.__pt); const P = window.__p; const rows = [...P.drones.values()];
        const wave = Math.max(...P.samples.map((s) => s.launching)), live = Math.max(...P.samples.map((s) => s.live));
        const stages = [0, 1, 2].map((st) => ({stage: st, maxLive: Math.max(0, ...P.samples.filter((s) => s.stage === st).map((s) => s.live)), maxLaunching: Math.max(0, ...P.samples.filter((s) => s.stage === st).map((s) => s.launching))}));
        // A reinforcement launched after both supports are destroyed has no turret to acquire.
        const by = (b) => { const all = rows.filter((x) => x.block === b && x.launchEnd != null), r=all.filter(x=>x.turretOpportunity); const hit = r.filter((x) => x.turretAt != null); return {total:all.length,n: r.length, focused: hit.length, medianReactS: hit.length ? +(hit.map((x) => (x.turretAt - x.launchEnd) / 1000).sort((a, b) => a - b)[Math.floor(hit.length / 2)]).toFixed(2) : null}; };
        return {total: rows.length, maxSimultaneousLaunch: wave, maxLive: live, stages, south: by('south'), southEast: by('southEast'), turrets: __cf.labTurretStates()};
    });
    writeFileSync(S.out + '/pressure.json', JSON.stringify(res, null, 1));
    S.rec('m3_pressure_and_turret_reaction', res, (r) => {
        assert(r.maxSimultaneousLaunch >= 2, 'bays still launch one by one: ' + r.maxSimultaneousLaunch);
        assert(r.maxLive >= 6, 'live pressure too low: ' + r.maxLive); assert(r.maxLive <= 8);
        assert(r.southEast.n >= 3 && r.southEast.focused / r.southEast.n >= 0.7, 'south-east block drones ignore the turrets: ' + JSON.stringify(r.southEast));
        assert(r.south.n >= 3 && r.south.focused / r.south.n >= 0.7, 'south block drones ignore the turrets: ' + JSON.stringify(r.south));
    });
} catch (e) { S.report.failure = String(e.stack || e); console.error(e); }
await S.close();
