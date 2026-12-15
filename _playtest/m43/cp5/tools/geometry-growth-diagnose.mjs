// CP5 WP6 diagnostic: which code creates GPU geometries that are never disposed during a sustained Endless fight.
// Test tooling only. Usage: CF_ARTIFACT_DIR=<fresh> node _playtest/m43/cp5/tools/geometry-growth-diagnose.mjs [firefox] --seconds=90
import { writeFileSync } from 'node:fs';
import { openSession, arg } from '../../../../tests/helpers/cp4d-session.mjs';
const seconds = Number(arg('seconds', '90')), downed = !process.argv.includes('--squad-up');
const S = await openSession({ tag: 'geometry-growth', expose: `
window.__gg = { on: false, live: new Map(), seen: new WeakSet() };
{ const add = THREE.Object3D.prototype.add, dispose = THREE.BufferGeometry.prototype.dispose;
  THREE.BufferGeometry.prototype.dispose = function () { __gg.live.delete(this); return dispose.call(this); };
  THREE.Object3D.prototype.add = function (...objs) {
    if (__gg.on) for (const o of objs) o?.traverse?.(x => { const g = x.geometry; if (g && !__gg.seen.has(g)) { __gg.seen.add(g);
      __gg.live.set(g, { type: g.type, owner: x.type + ':' + (x.name || ''), stack: new Error().stack.split('\\n').slice(3, 8).map(s => s.trim().replace(/\\(?http[^)]*chargefront\\.html[^:]*:/, '(L').replace(/\\(?http[^)]*\\//, '(')).join(' < ') }); } });
    return add.apply(this, objs); };
}
window.__ggStart = (downed) => { campaignProfile.campaignComplete = true; __cf.startEndlessMode({}); __cf.setInvulnerable(true); __cf.setNoSpawn(false);
  endlessRun.wave = 4; __cf.startWave(); if (downed) for (const m of squadMembers) { m.downed = true; m.hp = 0; } __cf.pause(false); };
window.__ggArm = () => { __gg.on = true; __gg.base = threeJS.renderer.info.memory.geometries; };
window.__ggSample = () => ({ geometries: threeJS.renderer.info.memory.geometries, live: __gg.live.size, enemies: enemies.filter(e => !e.dead).length, children: scene.children.length });
window.__ggReport = () => { const by = new Map(); for (const r of __gg.live.values()) { const k = r.type + ' | ' + r.owner + ' | ' + r.stack; by.set(k, (by.get(k) || 0) + 1); }
  return [...by.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15); };` });
try {
    await S.boot();
    await S.page.evaluate(d => __ggStart(d), downed);
    await S.page.waitForTimeout(15000);
    await S.page.evaluate(() => __ggArm());
    const samples = [];
    for (let t = 0; t < seconds; t += 15) { await S.page.waitForTimeout(15000); const s = await S.page.evaluate(() => __ggSample()); s.t = t + 15; samples.push(s); console.log('sample', JSON.stringify(s)); }
    const report = await S.page.evaluate(() => __ggReport());
    for (const [k, n] of report) console.log(n, k.slice(0, 600));
    writeFileSync(S.out + '/geometry-growth.json', JSON.stringify({ samples, report }, null, 2));
} catch (e) { S.report.failure = e.stack; console.error(e); } finally { await S.close(); }
