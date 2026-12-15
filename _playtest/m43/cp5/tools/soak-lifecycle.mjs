// CP5 WP6 soak + lifecycle probe (test tooling only; isolated browser profile, no real saves).
// Natural Endless waves (Commander invulnerable so the run continues; squad, spawns, director untouched),
// sampled every --sample-s; then --cycles lifecycle operations (Play Again / Retry restart, menu round-trip, Continue)
// with resource counters after each. Usage:
//   CF_ARTIFACT_DIR=<fresh> node _playtest/m43/cp5/tools/soak-lifecycle.mjs [firefox] --minutes=30 --cycles=10
import { writeFileSync } from 'node:fs';
import { openSession, arg } from '../../../../tests/helpers/cp4d-session.mjs';
const minutes = Number(arg('minutes', '5')), cycles = Number(arg('cycles', '10')), sampleS = Number(arg('sample-s', '20'));
const S = await openSession({ tag: 'soak', expose: `
window.__soakInfo = () => { const r = threeJS.renderer.info, p = __cfPerf.summary(); __cfPerf.reset();
  return { wave: endlessRun.wave, waveActive: endlessRun.waveActive, enemies: enemies.filter(e => !e.dead).length, enemyList: enemies.length,
    sceneChildren: scene.children.length, geometries: r.memory.geometries, textures: r.memory.textures, programs: r.programs.length,
    calls: r.render.calls, heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
    squadDowned: squadMembers.filter(m => m.downed).length, frames: p.sampleWindow, avg: p.averageMs, p95: p.p95Ms, p99: p.p99Ms, worst: p.worstMs, over33: p.over33, over50: p.over50, over100: p.over100,
    sfx: __cf.sfxMixStats(), phase: CF_NAMES[phase], result: !!resultScreen }; };
window.__soakStart = (cont) => { campaignProfile.campaignComplete = true; if (!(cont && __cf.continueEndless?.())) __cf.startEndlessMode({}); __cf.setInvulnerable(true); __cf.pause(false); return mode; };
window.__soakNextWave = () => { if (mode === 'endless' && !endlessRun.waveActive && !resultScreen && !(endlessRun.intermissionT > 0)) try { __cf.startWave(); } catch (e) {} };` });
const out = { minutes, cycles, soak: [], lifecycle: [], errors: [] };
S.page.on('pageerror', e => out.errors.push(String(e.message).slice(0, 300)));
try {
    await S.boot();
    await S.page.evaluate(() => __soakStart(false));
    await S.page.waitForTimeout(5000);
    await S.page.evaluate(() => __soakInfo());   // discard warm-up window
    const end = Date.now() + minutes * 60000;
    while (Date.now() < end) {
        await S.page.waitForTimeout(sampleS * 1000);
        // Keep the natural loop going: start the next wave once the intermission allows it (player action in normal play).
        await S.page.evaluate(() => __soakNextWave());
        const row = await S.page.evaluate(() => __soakInfo()); row.minute = +((minutes * 60000 - (end - Date.now())) / 60000).toFixed(2);
        out.soak.push(row); console.log('soak', JSON.stringify(row).slice(0, 400));
    }
    for (let i = 0; i < cycles; i++) {
        const op = ['restart', 'menu-continue'][i % 2];
        if (op === 'restart') await S.page.evaluate(() => __cf.restartEndless());
        else {
            await S.page.evaluate(() => { __cf.saveEndless?.(); });
            await S.page.reload({ waitUntil: 'domcontentloaded', timeout: 120000 }); await S.page.waitForFunction(() => window.__cf?.renderer, undefined, { timeout: 120000 });
            await S.page.evaluate(() => __soakStart(true));
        }
        await S.page.waitForTimeout(15000);
        const row = await S.page.evaluate(() => __soakInfo()); row.cycle = i; row.op = op;
        out.lifecycle.push(row); console.log('cycle', JSON.stringify(row).slice(0, 400));
    }
    writeFileSync(S.out + '/soak.json', JSON.stringify(out, null, 2));
    console.log('errors', out.errors.length);
} catch (e) { S.report.failure = e.stack; console.error(e); } finally { await S.close(); }
