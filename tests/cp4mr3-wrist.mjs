// CP4-M-R3 Commander support hand and wrist: ready, firing, recoil, ADS and reload transition at 65/75/85° base FOV.
//   node tests/cp4mr3-wrist.mjs [firefox] [--no-media] [--reference=_playtest/m43/cp4/m-r3/incoming]
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { openSession, arg } from './helpers/cp4d-session.mjs';

const reference = arg('reference', '');
const sourceHtml = reference ? readFileSync(reference + '/chargefront.html', 'utf8')
    .replace(/src\/(weapon-models|fps-reload)\.js/g, (_, module) => reference + '/src/' + module + '.js') : undefined;
const S = await openSession({ tag: 'cp4mr3-wrist', sourceHtml, expose: ['cp4l-review-scene', 'cp4m-review-scene', 'cp4mr3-weapon-scene']
    .map(n => readFileSync('tests/helpers/' + n + '.js', 'utf8')).join('\n') + `
window.r3Pause = v => __cf.pause(v);
/* Cheap per-frame samples of the live pose while real input drives the weapon. */
window.r3Frames = ms => new Promise(resolve => {
    const rows = [], arm = armsRig.userData.leftArm.userData, v = () => new THREE.Vector3(), start = performance.now();
    const tick = () => {
        const model = viewModel.userData.weaponModels[player.weapon.id];
        viewModel.updateWorldMatrix(true, true);
        const q = arm.hand.getWorldQuaternion(new THREE.Quaternion()), hand = arm.hand.getWorldPosition(v());
        const wrist = new THREE.Vector3(0, -.090, .017).applyQuaternion(q).add(hand), fingers = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
        const forearm = wrist.clone().sub(arm.elbow.getWorldPosition(v())).normalize();
        rows.push({ bend: forearm.angleTo(fingers) * 180 / Math.PI, grip: hand.distanceTo(model.userData.leftHandGrip.getWorldPosition(v())),
            cuff: new THREE.Vector3(0, .5, 0).applyMatrix4(arm.cuff.matrixWorld).distanceTo(wrist), kick: player.weaponKick, reloading: player.weapon.reloading });
        performance.now() - start < ms ? requestAnimationFrame(tick) : resolve(rows);
    };
    tick();
});
window.r3Reload = (t, fov) => { const s = __cf.sampleReloadPose(t, fov); return { stage: s.stage, ...r3Wrist() }; };
window.r3Studios = () => ({ left: r3Studio('left'), under: r3Studio('under'), front: r3Studio('front') });
` });
const p = S.page, media = !process.argv.includes('--no-media');
const shot = async name => { if (media) await p.screenshot({ path: S.out + '/' + name + '.png' }); };
const span = (rows, key) => [Math.min(...rows.map(r => r[key])), Math.max(...rows.map(r => r[key]))].map(v => +v.toFixed(5));
const full = r => ({ bend: +r.bend.toFixed(2), grip: r.gripError, cuff: r.cuffWristError, crossings: r.crossings, near: r.nearest, screen: r.screen.map(v => +v.toFixed(3)), contact: r.contact });
const held = r => {
    assert(r.bend < 35, 'wrist bend ' + r.bend); assert(r.grip < 1e-5, 'hand on its grip ' + r.grip); assert(r.cuff < 1e-3, 'cuff meets wrist ' + r.cuff);
    assert.equal(r.crossings.cuff, 0); assert.equal(r.crossings.sleeve, 0); assert(r.near.nearest > r.near.clip); assert(r.screen[1] > -1.05);
};
try {
    for (const fov of [65, 75, 85]) for (const pair of [['rifle', 'scatter'], ['arc', 'plasma']]) {
        await S.boot();
        await p.addStyleTag({ content: '#cf-perf-diagnostics{display:none!important}' });
        await p.evaluate(ids => { __lLoad(ids); __cf.setHud(false); }, pair);
        await p.evaluate(f => mSetFov(f), fov);
        await p.waitForFunction(() => __cf.phaseName === 'ENDLESS' && __lReady(), undefined, { timeout: 90000 });
        await p.mouse.click(640, 360); await p.waitForFunction(() => !!document.pointerLockElement); await p.waitForTimeout(500);
        for (const [slot, id] of pair.entries()) {
            await p.keyboard.press('Digit' + (slot + 1));
            await p.waitForFunction(id => __lStatus().id === id && __lStatus().swap === 0, id);
            await p.waitForFunction(() => __cf.viewmodelState === 'IDLE'); await p.waitForTimeout(900);
            const key = id + '-' + fov, row = {};
            row.ready = full(await p.evaluate(() => r3Wrist()));
            await shot(key + '-ready');
            if (fov === 75 && media) for (const [view, data] of Object.entries(await p.evaluate(() => r3Studios()))) writeFileSync(S.out + '/' + id + '-' + view + '.png', Buffer.from(data, 'base64'));
            await p.mouse.down();
            const frames = await p.evaluate(() => r3Frames(900));
            await p.evaluate(() => r3Pause(true));
            row.firing = full(await p.evaluate(() => r3Wrist()));
            await shot(key + '-fire');
            await p.evaluate(() => r3Pause(false));
            await p.mouse.up();
            const recovery = await p.evaluate(() => r3Frames(500));
            row.live = { frames: frames.length + recovery.length, bend: span([...frames, ...recovery], 'bend'), grip: span([...frames, ...recovery], 'grip'),
                cuff: span([...frames, ...recovery], 'cuff'), kick: span(frames, 'kick') };
            await p.mouse.down({ button: 'right' }); await p.waitForFunction(() => __lStatus().aim > .96); await p.waitForTimeout(250);
            row.aimed = full(await p.evaluate(() => r3Wrist()));
            await shot(key + '-ads');
            await p.mouse.down(); const aimedFire = await p.evaluate(() => r3Frames(600)); await p.mouse.up();
            row.aimedFire = { bend: span(aimedFire, 'bend'), grip: span(aimedFire, 'grip'), cuff: span(aimedFire, 'cuff'), kick: span(aimedFire, 'kick') };
            await p.mouse.up({ button: 'right' }); await p.waitForFunction(() => __lStatus().aim < .03);
            await p.waitForFunction(() => __cf.viewmodelState === 'IDLE');
            // reload: transition from the support grip to the cartridge and back
            await p.evaluate(() => r3Pause(true));
            row.reload = [];
            for (const t of [.03, .08, .2, .32, .76, .9, .95, 1]) {
                const r = await p.evaluate(([t, f]) => r3Reload(t, f), [t, fov]);
                row.reload.push({ t, stage: r.stage, bend: +r.bend.toFixed(2), cuff: r.cuffWristError, crossings: r.crossings, near: r.nearest });
                if (fov === 75) await shot(key + '-reload-' + String(Math.round(t * 100)).padStart(3, '0'));
            }
            await p.evaluate(() => { __cf.sampleReloadPose(1, 75); r3Pause(false); });
            await p.evaluate(f => mSetFov(f), fov);
            S.rec(key, row, r => {
                for (const pose of [r.ready, r.firing, r.aimed]) held(pose);
                for (const live of [r.live, r.aimedFire]) { assert(live.bend[1] < 35, 'live bend ' + live.bend); assert(live.grip[1] < 1e-5); assert(live.cuff[1] < 1e-3); assert(live.kick[1] > .005); }
                for (const step of r.reload) { assert(step.near.nearest > step.near.clip); assert(step.cuff < 1e-3); }
            });
        }
    }
} catch (error) { S.report.failure = error.stack; console.error(error); }
finally { await S.close(); }
