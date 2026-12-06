// CP4-F-R1 audio routing: records the REAL playFileSfx/playSnd requests (key, volume, positional distance) produced by the game for
//  - ARC-9 / PX-4 / BUL-117 / scatter fire and PX-4 reload (player), squad weapon routing
//  - ESG throw, Drone destruction, Runner detonation, pickup, revive, acid spit (Spitter), Screecher attack
// and that every new key has a decoded buffer + fallback pool. Edge (default) or `firefox`. Fresh CF_ARTIFACT_DIR required.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {openSession} from './helpers/cp4d-session.mjs';
const expose = `window.__x={pc:playerCombat,get P(){return player},playSynth:(n,v)=>playSnd(sfx[n],v)};
window.__au=[];{const a=playSnd,b=playFileSfx;
 playSnd=function(s,v,p){const k=Object.keys(sfx).find(n=>sfx[n]===s)||'?';window.__au.push({k:'snd:'+k,vol:+(v||0).toFixed(2),p:+(p||1).toFixed(2)});return a.apply(this,arguments);};
 playFileSfx=function(k,v,p,x,y){if(sfxRemap&&Object.prototype.hasOwnProperty.call(sfxRemap,k))k=sfxRemap[k];if(!k)return b.apply(this,arguments);window.__au.push({k:'file:'+k,vol:+((v||0)*(SFX_TRIM[k]??1)).toFixed(2),p:+(p||1).toFixed(2),d:x===undefined?null:+Math.hypot(player.pos.x-x,player.pos.y-y).toFixed(1)});return b.apply(this,arguments);};}`;
const S = await openSession({tag: 'fr1-audio-routing', expose}), {page} = S;
const keysOf = () => page.evaluate(() => { const k = window.__au.map((e) => e.k); window.__au.length = 0; return k; });
try {
    await S.boot(); await S.startCampaign();
    await page.waitForTimeout(3500);
    S.rec('decoded_keys', await page.evaluate(() => Object.fromEntries(['droneBurst', 'runnerBurst', 'pickup', 'revive', 'grenadeThrow', 'acidSpit', 'arcShot', 'plasmaShot', 'plasmaReload', 'relayOnline', 'screech'].map((k) => [k, __cf.sfxKeyInfo(k)]))),
        (r) => { for (const [k, v] of Object.entries(r)) assert(v.files > 0 && (v.buffers === v.files || v.pools.length === v.files), k + ' not loaded: ' + JSON.stringify(v)); });
    await page.evaluate(() => { const c = __cf; c.setInvulnerable(true); c.clearTestEnemies(); c.setNoAggro(true); c.setNoSpawn(true); c.suppressAbilityAutonomy?.(1e6); });
    // --- player weapons (Endless-style loadout so ARC-9 + PX-4 are the two slots)
    await page.evaluate(() => { window.__au.length = 0; __x.pc.reset({loadout: {slot1: 'arc', slot2: 'plasma'}, cartridges: 30}); __cf.equipWeapon(0); });
    const fire = async (slot) => { await page.evaluate((s) => { __cf.equipWeapon(s); }, slot); await page.waitForTimeout(700); await page.evaluate(() => { __x.P.swapT = 0; __x.P.sprinting = false; __x.pc.fireT = 0; __x.pc.switchT = 0; window.__au.length = 0; __cf.fire(); }); await page.waitForTimeout(150); return keysOf(); };
    S.rec('arc9_fire', await fire(0), (r) => { assert(r.includes('file:arcShot'), JSON.stringify(r)); assert(!r.includes('file:laserShot')); });
    S.rec('px4_fire', await fire(1), (r) => { assert(r.includes('file:plasmaShot'), JSON.stringify(r)); assert(!r.includes('file:laserShot')); });
    await page.evaluate(() => { __cf.equipWeapon(1); }); await page.waitForTimeout(700); await page.evaluate(() => { __x.P.swapT = 0; const w = __x.pc.active; w.mag = Math.max(0, w.magSize - 5); window.__au.length = 0; __cf.reload(); });
    S.rec('px4_reload', await keysOf(), (r) => { assert(r.includes('file:plasmaReload'), JSON.stringify(r)); assert(!r.includes('file:reload')); });
    await page.evaluate(() => { __x.pc.reset({loadout: {slot1: 'rifle', slot2: 'scatter'}, cartridges: 30}); __cf.equipWeapon(0); });
    S.rec('bul117_fire', await fire(0), (r) => { assert(r.includes('file:laserShot'), JSON.stringify(r)); });
    S.rec('scatter_fire', await fire(1), (r) => { assert(r.includes('file:scatterShot'), JSON.stringify(r)); });
    await page.evaluate(() => { __cf.equipWeapon(0); }); await page.waitForTimeout(700); await page.evaluate(() => { __x.P.swapT = 0; __x.pc.active.mag = 5; window.__au.length = 0; __cf.reload(); });
    S.rec('bul117_reload', await keysOf(), (r) => { assert(r.includes('file:reload'), JSON.stringify(r)); });
    // --- ESG throw
    await page.evaluate(() => { __x.P.grenades = 3; window.__au.length = 0; __cf.throwGrenadeNow(); });
    S.rec('esg_throw', await keysOf(), (r) => { assert(r.includes('file:grenadeThrow')); assert(!r.includes('snd:grenade')); });
    // --- Drone destruction, Runner detonation, Spitter spit, Screecher
    const spawn = (type, dx, dy) => page.evaluate(({type, dx, dy}) => { const c = __cf; c.pause(true); c.clearTestEnemies(); const e = c.spawnTestEnemy(type, dx, dy); e.skySpawnT = 0; e.unburrowing = false; e.z = c.terrainHeight(e.pos.x, e.pos.y) + (type === 'drone' ? 3.2 : 0); e.hp = e.maxHp = 50; e.shield = 0; window.__e = e; window.__au.length = 0; c.pause(false); return true; }, {type, dx, dy});
    await spawn('drone', 8, 0); await page.evaluate(() => window.__e.takeDamage(9999));
    // CP4-H (accepted): a destroyed Drone loses lift, falls under gravity and plays its single impact burst on landing, so poll for the burst (up to 6 s) instead of a fixed 400 ms wait.
    const droneKeys = []; for (let i = 0; i < 24 && !droneKeys.includes('file:droneBurst'); i++) { await page.waitForTimeout(250); droneKeys.push(...await keysOf()); }
    S.rec('drone_destroyed', droneKeys, (r) => { assert(r.includes('file:droneBurst')); assert(!r.includes('file:explode')); assert(!r.includes('file:enemyDie')); });
    await spawn('runner', 6, 0); await page.evaluate(() => { window.__e.detonate(); }); await page.waitForTimeout(400);
    S.rec('runner_detonated', await keysOf(), (r) => { assert(r.includes('file:runnerBurst')); assert(!r.includes('file:explode')); });
    await page.evaluate(() => { __cf.setNoAggro(false); });
    await spawn('spitter', 14, 0); await page.evaluate(() => { const e = window.__e; e.hp = e.maxHp = 1e6; e.spitT = 0; e.attackT = 0; }); await page.waitForTimeout(3500);
    S.rec('spitter_spit', await keysOf(), (r) => { assert(r.includes('file:acidSpit'), JSON.stringify(r.slice(0, 20))); });
    await spawn('screecher', 14, 0); await page.evaluate(() => { const e = window.__e; e.hp = e.maxHp = 1e6; e.attackT = 0; }); await page.waitForTimeout(3500);
    S.rec('screecher_attack', await page.evaluate(() => { const r = window.__au.filter((e) => e.k === 'file:screech'); window.__au.length = 0; return r; }), (r) => { assert(r.length >= 1, 'no screech'); assert(r.every((e) => e.vol >= 0.85)); });
    // --- pickup / revive routing
    await page.evaluate(() => { __cf.setNoAggro(true); __cf.clearTestEnemies(); window.__au.length = 0; });
    S.rec('pickup_revive', await page.evaluate(() => { window.__au.length = 0; __x.playSynth('pickup', 0.8); __x.playSynth('revive', 0.8); return window.__au.map((e) => e.k + ':' + e.vol); }), (r) => { assert(r.some((x) => x.startsWith('file:pickup')) && r.some((x) => x.startsWith('file:revive'))); });
} catch (e) { S.report.failure = String(e.stack || e); console.error(e); }
await S.close();
