// CP5 WP6 diagnostic: which never-before-seen meshes/materials attach to the scene during the
// facility-playthrough "M3 normal entry / room traversal" window, and from where (test tooling only).
import { writeFileSync } from 'node:fs';
import { openSession } from '../../../../tests/helpers/cp4d-session.mjs';
const S = await openSession({ tag: 'm3-first-use', expose: `
window.__fu = { on: false, seen: new WeakSet(), mats: new WeakSet(), rows: [] };
{ const add = THREE.Object3D.prototype.add;
  const mark = o => { o.traverse(x => { __fu.seen.add(x); const m = x.material; for (const k of (Array.isArray(m) ? m : [m])) if (k) __fu.mats.add(k); }); };
  window.__fuPrime = () => { mark(scene); };
  THREE.Object3D.prototype.add = function (...objs) {
    if (__fu.on) for (const o of objs) o?.traverse?.(x => { if ((x.isMesh || x.isPoints || x.isLine) && !__fu.seen.has(x)) {
      const m = Array.isArray(x.material) ? x.material : [x.material], newMat = m.some(k => k && !__fu.mats.has(k));
      __fu.rows.push({ name: x.name, parent: this.name || this.type, type: x.type, geometry: x.geometry?.type, material: m.map(k => k?.type + ':' + (k?.name || '')).join(','), newMat,
        stack: new Error().stack.split('\\n').slice(2, 9).map(s => s.trim()).join(' | ') }); } });
    const r = add.apply(this, objs); if (__fu.on) for (const o of objs) o?.traverse?.(x => { __fu.seen.add(x); const m = x.material; for (const k of (Array.isArray(m) ? m : [m])) if (k) __fu.mats.add(k); }); return r; };
}` });
try {
    await S.boot();
    const page = S.page;
    await page.evaluate(() => { const cf = __cf; cf.startMission('dead_signal', 'new_campaign'); cf.skipIntro(); for (let i = 0; i < 3; i++) cf.completeMission(); cf.setNoAggro(true); cf.setInvulnerable(true); cf.clearTestEnemies(); });
    await page.waitForTimeout(350);
    await page.evaluate(() => { const c = __cf; c.startMission('sample_zero', 'continue_campaign'); c.setNoAggro(true); c.setInvulnerable(true); c.clearTestEnemies(); c.setPhase(21); c.move(373 - c.player.pos.x, 718 - c.player.pos.y); c.interact(2); });
    await page.waitForTimeout(1500);
    await page.evaluate(() => { __fuPrime(); __fu.on = true; __cfPerf.reset(); });
    const walk = async (x, y, yaw, ms) => { await page.evaluate(([x, y, yaw]) => { const c = __cf; c.move(x - c.player.pos.x, y - c.player.pos.y); c.player.yaw = yaw; }, [x, y, yaw]); await page.keyboard.down('w'); await page.waitForTimeout(ms); await page.keyboard.up('w'); };
    for (const [x, y, yaw, ms] of [[360, 612, Math.PI / 2, 3000], [360, 655, Math.PI / 2, 2700], [360, 686, Math.PI / 2, 3000], [360, 699, Math.PI / 2, 3000], [361, 718, 0, 2600], [360, 729, Math.PI / 2, 2800]]) await walk(x, y, yaw, ms);
    const out = await page.evaluate(() => ({ counters: __cfPerf.summary().counters, rows: __fu.rows }));
    console.log(JSON.stringify(out.counters));
    for (const r of out.rows) console.log(JSON.stringify(r).slice(0, 900));
    writeFileSync(S.out + '/first-use.json', JSON.stringify(out, null, 2));
} catch (e) { S.report.failure = e.stack; console.error(e); } finally { await S.close(); }
