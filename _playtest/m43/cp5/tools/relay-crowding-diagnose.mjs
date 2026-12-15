// CP5 WP2 diagnostic: reproduce tests/cp4er1-relay-pressure.mjs and record why squadmates come within 1 m.
// Same fixture as the test; adds per-sample member state. Test tooling only.
import { writeFileSync } from 'node:fs';
import { openSession, arg } from '../../../../tests/helpers/cp4d-session.mjs';
const runs = Number(arg('runs', '3'));
const S = await openSession({ tag: 'relay-crowding', expose: 'window.__relaySectors=()=>relayDefense.info();window.__sqState=()=>squadMembers.map(m=>({x:+m.pos.x.toFixed(2),y:+m.pos.y.toFixed(2),evade:m.evadeT>0,target:!!m.target,spot:m.combatSpot?[+m.combatSpot.x.toFixed(2),+m.combatSpot.y.toFixed(2)]:null,mode:m.aiMode,breakT:+(m.breakT||0).toFixed(2),lastSeen:!!m.lastSeenTarget,tgtDist:m.target?+Math.hypot(m.target.pos.x-m.pos.x,m.target.pos.y-m.pos.y).toFixed(1):null,slot:m.slot,sector:relayDefenseSpot(m)?1:0,regroup:!!m.arb?.regroup}));' });
const results = [];
try {
    await S.boot(); await S.startCampaign();
    for (let run = 0; run < runs; run++) {
        if (run) { await S.page.reload({ waitUntil: 'domcontentloaded' }); await S.page.waitForFunction(() => window.__cf?.renderer); await S.startCampaign(); }
        await S.page.evaluate(() => {
            const c = __cf; c.startMission('power_through', 'mission_select'); c.skipIntro(); c.pause(true); c.clearTestEnemies(); c.setNoSpawn(true); c.setNoAggro(false); c.setInvulnerable(true); c.suppressAbilityAutonomy(1e6);
            const r = c.relays[0], p = r.pos; c.player.pos.set(p.x - 12, p.y - 12); c.player.zPos = c.terrainHeight(c.player.pos.x, c.player.pos.y);
            c.squad.forEach((m, i) => { m.pos.set(p.x - 16 - i * 3, p.y - 12); m.z = c.terrainHeight(m.pos.x, m.pos.y); m.squadNav = null; }); c.commandSquad('assist'); c.startDefense(0);
            for (const angle of [0, Math.PI, Math.PI * 1.5]) { let e = null;
                for (const radius of [22, 26, 30]) { const x = p.x + Math.cos(angle) * radius, y = p.y + Math.sin(angle) * radius; if (c.insideSolid(x, y, .6)) continue; e = c.spawnTestEnemy('spitter', x - c.player.pos.x, y - c.player.pos.y); break; }
                e.hp = e.maxHp = 1e8; e.specialT = 1e8; }
            window.__d = { samples: 0, minPair: Infinity, close: [], far: [], maxErr: [0,0,0] };
            window.__dt = setInterval(() => { const d = __d, s = __sqState(); d.samples++;
                if (d.samples > 30) for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) { const dist = Math.hypot(s[i].x - s[j].x, s[i].y - s[j].y);
                    d.minPair = Math.min(d.minPair, dist); if (dist < 1.5 && d.close.length < 40) d.close.push({ sample: d.samples, pair: [i, j], dist: +dist.toFixed(2), a: s[i], b: s[j], sectors: __relaySectors() }); }
                const sec = __relaySectors(); for (let i = 0; i < 3; i++) { if (!sec[i]) continue; const e = Math.hypot(s[i].x - sec[i].x, s[i].y - sec[i].y); d.maxErr[i] = Math.max(d.maxErr[i], +e.toFixed(1)); (d.lastErr ||= [0,0,0])[i] = +e.toFixed(1); if (s[i].evade) d.evades = (d.evades || 0) + 1; if (e > 12 && d.far.length < 60 && d.samples % 5 === 0) d.far.push({ sample: d.samples, i, err: +e.toFixed(1), st: s[i] }); } }, 100);
            c.pause(false);
        });
        await S.page.waitForTimeout(14000);
        const row = await S.page.evaluate(() => { clearInterval(__dt); return { ...__d, sectors: __relaySectors() }; });
        results.push(row);
        console.log('run', run, 'minPair', row.minPair.toFixed(2), 'lastErr', JSON.stringify(row.lastErr), 'evadeSamples', row.evades || 0);
    }
    writeFileSync(S.out + '/crowding.json', JSON.stringify(results, null, 2));
} catch (e) { S.report.failure = e.stack; console.error(e); } finally { await S.close(); }
