// CP5 OA-02 evidence: extraction storyboard keyframes + event timeline (test tooling only).
// Usage: [CF_SOURCE_HTML=<html>] CF_ARTIFACT_DIR=<fresh dir> node _playtest/m43/cp5/tools/oa02-keyframes.mjs [firefox]
//        [--cases=campaign:valley:3,endless:crater:2,emergency:ridges:3,...] [--frames=0.6,1.9,2.6,...] [--skip-at=1.2]
// Case = path:terrain:survivors (survivors 0-3 eligible squadmates; Commander boards only on success paths).
import { readFileSync, writeFileSync } from 'node:fs';
import { openSession, arg } from '../../../../tests/helpers/cp4d-session.mjs';

const cases = arg('cases', 'campaign:valley:3,endless:valley:2,emergency:crater:3,emergency:ridges:1,emergency:valley:0')
    .split(',').map(s => { const [path, terrain = 'valley', n = '2'] = s.split(':'); return { path, terrain, survivors: Number(n) }; });
const frames = arg('frames', '0.6,1.9,2.6,3.6,4.6,5.6,6.6,8.0,9.5').split(',').map(Number);
const skipAt = Number(arg('skip-at', '0'));
const S = await openSession({ tag: 'oa02-keyframes', expose: readFileSync('tests/helpers/cp4h-endings.js', 'utf8') + `
window.__oa = {};
window.__oaSetup = (path, terrain, survivors) => {
  const out = __setupEnding(path, terrain, survivors === 0);
  __cf.pause(true);
  for (let i = 0; i < squadMembers.length; i++) { const m = squadMembers[i]; m.downed = i >= survivors; m.hp = m.downed ? 0 : m.maxHp; m.mesh.visible = true; }
  if (path.startsWith('emergency')) {
    const p = (endingResources.ship || ship.group).position;
    for (const [type, dx, dy] of [['skitter', -24, -2], ['drone', -19, 9], ['skitter', -14, 12]]) {
      const e = new Infested(type, LJS.vec2(p.x + dx, p.y + dy), player); e.skySpawnT = 0; e.unburrowing = false; e.speed = 5;
      e.z = terrainHeight(e.pos.x, e.pos.y) + (type === 'drone' ? 3.2 : 0); e.syncMesh();
    }
  }
  __cf.pause(false); return out;
};
window.__oaTrigger = (path, frames) => {
  const log = [], o = window.__oa = { log, frames: frames.slice(), waiting: null, pulseCues: 0 };
  if (!window.__oaWrapped) { window.__oaWrapped = true; const f = playFileSfx; playFileSfx = (...a) => { if (endingTransition && a[0] === 'sampleOnline') window.__oa.pulseCues++; return f(...a); }; }
  const r = threeJS.renderer, render = r.render.bind(r);
  if (!window.__oaRender) { window.__oaRender = render; }
  r.render = (...a) => { const T = endingTransition;
    try { return window.__oaRender(...a); } finally { if (T) {
      log.push({ t: +T.t.toFixed(3), cam: +smooth(clamp(T.t / (typeof ENDING_TIMING !== 'undefined' ? ENDING_TIMING.camera : 1.8), 0, 1)).toFixed(3),
        shipZ: +(T.model ? T.model.position.z - T.base : 0).toFixed(3), gear: T.model?.userData.landingGear?.[0]?.position.y ?? null,
        crew: T.actors.map(a => a.mesh.visible ? 1 : 0), pulse: T.pulseTime ?? null, fade: T.crossfading ? Number(document.getElementById('campaign-result-screen').style.opacity) : 0,
        hud: viewModel.visible, lift: T.lift ?? null, duration: T.duration });
      if (!T.paused && o.frames.length && T.t >= o.frames[0]) { o.waiting = o.frames.shift(); T.paused = true; }
    } } };
  const res = __triggerEnding(path);
  return { kind: res.kind, info: res.info, success: res.payload?.success };
};
window.__oaState = () => ({ waiting: window.__oa.waiting, t: endingTransition?.t ?? null, done: !endingTransition });
window.__oaResume = () => { window.__oa.waiting = null; if (endingTransition) endingTransition.paused = false; };
` });
const summary = [];
try {
    await S.boot();
    for (const [index, c] of cases.entries()) {
        if (index) { await S.page.reload({ waitUntil: 'domcontentloaded', timeout: 120000 }); await S.page.waitForFunction(() => window.__cf?.renderer, undefined, { timeout: 120000 }); }
        await S.page.addStyleTag({ content: '#cf-perf-diagnostics{display:none!important}' });
        const key = `${c.path}-${c.terrain}-${c.survivors}`;
        await S.page.evaluate(([p, t, n]) => __oaSetup(p, t, n), [c.path, c.terrain, c.survivors]);
        await S.page.waitForFunction(() => __readyEnding(), undefined, { timeout: 120000 });
        await S.page.waitForTimeout(1500);
        const start = await S.page.evaluate(([p, f]) => __oaTrigger(p, f), [c.path, skipAt ? [skipAt] : frames]);
        const shots = [];
        for (;;) {
            const st = await S.page.evaluate(() => __oaState());
            if (st.done) break;
            if (st.waiting != null) {
                if (skipAt) { await S.page.evaluate(() => __oaResume()); await S.page.keyboard.press('Space'); continue; }
                const file = `${key}-t${String(st.waiting).replace('.', '_')}.jpg`;
                await S.page.screenshot({ path: S.out + '/' + file, type: 'jpeg', quality: 72 });
                shots.push({ at: st.waiting, file });
                await S.page.evaluate(() => __oaResume());
            }
            await S.page.waitForTimeout(40);
        }
        await S.page.waitForTimeout(700);
        const log = await S.page.evaluate(() => window.__oa.log);
        const cues = await S.page.evaluate(() => window.__oa.pulseCues);
        const firstAboard = (i) => log.find(r => r.crew[i] === 0)?.t ?? null;
        const crewN = log[0]?.crew.length || 0;
        const row = { key, kind: start.kind, success: start.success, survivorsEligible: c.survivors, boarders: crewN,
            duration: log.at(-1)?.duration, lift: log[0]?.lift ?? null,
            cameraSettledAt: log.find(r => r.cam >= 0.999)?.t ?? null,
            aboardAt: Array.from({ length: crewN }, (_, i) => firstAboard(i)),
            pulseAt: log.find(r => r.pulse != null)?.pulse ?? null, pulseCues: cues,
            liftOffAt: log.find(r => r.shipZ > 0.001)?.t ?? null,
            gearMovingAt: log.find(r => r.gear > 0.001)?.t ?? null,
            crossfadeAt: log.find(r => r.fade > 0)?.t ?? null, hudHidden: log.every(r => !r.hud), frames: log.length,
            skipped: !!skipAt, shots };
        summary.push(row); console.log(JSON.stringify(row));
        writeFileSync(S.out + '/' + key + '-timeline.json', JSON.stringify(log));
    }
    S.report.data.summary = summary;
    writeFileSync(S.out + '/summary.json', JSON.stringify(summary, null, 2));
} catch (e) { S.report.failure = e.stack; console.error(e); } finally { await S.close(); }
