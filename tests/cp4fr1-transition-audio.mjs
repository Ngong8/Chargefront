// CP4-F-R1: root cause + fix evidence for the audible gunfire -> explosion during the M2 -> M3 transition.
// Natural M2 -> M3 (real E hold at the command console, aggression ON). Records every playSnd/playFileSfx request (key, distance,
// mission/phase, time) plus the enemy roster. `--before <html>` replays a preserved candidate (e.g. the pre-R1 snapshot).
// Expectation after the fix: no combat sound (gunfire/explosion/runner cue) in the first 14 s of Mission 3 while the player is
// at the terminal; the authored INTERNAL CONTACT (Runner vs Drone) starts only when the player approaches the research wing.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openSession} from './helpers/cp4d-session.mjs';
const beforeArg = process.argv.find(a => a.startsWith('--before='))?.slice(9);
const expose = `window.__tr={P,get phase(){return phase},set phase(v){phase=v},get run(){return campaignRun},get consoleUnit(){return campaignContent.commandConsole}};
window.__au=[];window.__auT0=0;{const a=playSnd,b=playFileSfx;
 playSnd=function(s,v,p){const k=Object.keys(sfx).find(n=>sfx[n]===s)||'?';window.__au.push({t:Math.round(performance.now()-window.__auT0),k:'snd:'+k,vol:+(v||0).toFixed(2),mission:activeMissionId,phase:CF_NAMES[phase]});return a.apply(this,arguments);};
 playFileSfx=function(k,v,p,x,y){window.__au.push({t:Math.round(performance.now()-window.__auT0),k:'file:'+k,d:x===undefined?null:+Math.hypot(player.pos.x-x,player.pos.y-y).toFixed(1),mission:activeMissionId,phase:CF_NAMES[phase]});return b.apply(this,arguments);};}`;
const T = await openSession({tag: 'fr1-transition-audio', expose, sourceHtml: beforeArg ? readFileSync(beforeArg, 'utf8') : undefined}), {page} = T;
const COMBAT = /^(file:(laserShot|scatterShot|arcShot|plasmaShot|explode|unitHit|armorHit|droneHit|enemyDie|laserSparks|runnerArm|tunnelerArm)|snd:(spit|grenade|impact))$/;
try {
    await T.boot(); await T.startCampaign();
    await page.evaluate(() => {
        const c = __cf; c.startMission('power_through', 'mission_select'); c.skipIntro(); c.pause(true); c.setNoSpawn(true); c.setNoAggro(true); c.setInvulnerable(true); c.clearTestEnemies();
        for (const r of c.relays) r.powered = true;
        Object.assign(__tr.run.worldState, {relaysOnline: true, labAccess: true, shortcutOpen: true}); __tr.phase = __tr.P.M2_CONFIRM; __tr.run.mainIndex = 4;
        const u = __tr.consoleUnit.pos; c.player.pos.set(u.x, u.y + 2); c.setNoAggro(false); c.pause(false);
    });
    await page.waitForTimeout(500);
    await page.evaluate(() => { window.__au.length = 0; window.__auT0 = performance.now(); });
    await page.keyboard.down('e'); await page.waitForFunction(() => __cf.missionId === 'sample_zero', undefined, {timeout: 20000}).catch(() => {}); await page.keyboard.up('e');
    const tDone = await page.evaluate(() => Math.round(performance.now() - window.__auT0));
    await page.waitForTimeout(14000);
    const m3 = await page.evaluate(() => ({mission: __cf.missionId, phase: __cf.phaseName, player: [__cf.player.pos.x, __cf.player.pos.y].map(Math.round),
        events: window.__au.filter(e => !/^file:(footstep|step)/.test(e.k)),
        enemies: __cf.enemies.filter(e => !e.dead).map(e => ({type: e.type, x: Math.round(e.pos.x), y: Math.round(e.pos.y), d: Math.round(Math.hypot(e.pos.x - __cf.player.pos.x, e.pos.y - __cf.player.pos.y))})),
        conflictSpawned: !!__tr.run.worldState.labConflictSpawned}));
    const combat = m3.events.filter(e => COMBAT.test(e.k) && e.mission === 'sample_zero');
    T.rec('m3-first-14s-at-terminal', {tDone, player: m3.player, combatEvents: combat, enemies: m3.enemies, conflictSpawned: m3.conflictSpawned, all: m3.events.map(e => e.k + '@' + e.t + (e.d != null ? '/' + e.d + 'm' : ''))},
        s => { if (!beforeArg) { assert.equal(s.combatEvents.length, 0, 'combat audio from a far-away scripted fight: ' + JSON.stringify(s.combatEvents.slice(0, 6))); } });
    if (!beforeArg) {
        // CP4-F-R3: the Runner-vs-Drone fight is retired; the lab holds exactly four idle (ambient) drones from the start, no Runner
        S_ok: {
            const g = await page.evaluate(() => ({drones: __cf.enemies.filter((e) => e.type === 'drone' && !e.dead).length, runners: __cf.enemies.filter((e) => e.type === 'runner' && !e.dead).length}));
            T.rec('m3-garrison-no-runner', g, s => { assert.equal(s.drones, 4); assert.equal(s.runners, 0); });
        }
    }
} catch (e) { T.report.failure = String(e.stack || e); console.error(e); }
await T.close();
