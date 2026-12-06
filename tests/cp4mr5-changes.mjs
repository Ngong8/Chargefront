// CP4-M-R5: percentage wording and effects, NANO REGEN, the P pause key and the Enter-only intro skip.
//   node tests/cp4mr5-changes.mjs [firefox]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openSession } from './helpers/cp4d-session.mjs';
import { campaignClick } from './menu-helpers.mjs';

const S = await openSession({ tag: 'cp4mr5', expose: ['cp4l-review-scene', 'cp4mr4-defense-scene', 'cp4mr5-scene'].map(n => readFileSync('tests/helpers/' + n + '.js', 'utf8')).join('\n') });
const p = S.page, vis = id => p.locator(id).isVisible();
const pct = (text, nth = 0) => [...text.matchAll(/by (\d+)%/g)].map(m => +m[1])[nth];

try {
    /* ── 1 · Campaign: fullscreen, intro skip, P pause ─────────────────────────────────────────────── */
    await S.boot();
    await p.locator('#btn-options').click();
    let fullscreen = false;
    try { await p.locator('#opt-fullscreen').click(); await p.waitForFunction(() => !!document.fullscreenElement, undefined, { timeout: 4000 }); fullscreen = true; } catch (e) { /* host without fullscreen */ }
    await p.locator('#btn-options-back').click();
    await campaignClick(p); await p.locator('[data-sound-mode="full"]').click(); await p.locator('#btn-sound-start').click();
    await p.waitForFunction(() => __cf.intro && !__cf.intro.prewarmPending, undefined, { timeout: 120000 });
    S.rec('fullscreenAvailable', { fullscreen }, null);

    const introAlive = () => p.evaluate(() => !!__cf.intro);
    const accidental = [];
    for (const key of ['Space', 'ShiftLeft', 'KeyW', 'KeyF', 'KeyE', 'Digit1', 'Escape', 'Tab', 'KeyP', 'F8']) { await p.keyboard.press(key); accidental.push([key, await introAlive()]); }
    await p.mouse.click(640, 360); accidental.push(['click', await introAlive()]);
    await p.keyboard.press('Control+Enter'); accidental.push(['Control+Enter', await introAlive()]);
    await p.waitForTimeout(400);
    S.rec('introIgnoresOtherInput', { accidental, pauseVisible: await vis('#pause-screen') }, r => {
        for (const [k, alive] of r.accidental) assert(alive, k + ' must not skip the intro');
        assert(!r.pauseVisible, 'P is ignored during the intro');
    });
    await p.keyboard.press('Enter');
    await p.waitForFunction(() => !__cf.intro, undefined, { timeout: 8000 });
    S.rec('introEnterSkips', { skipped: true, phase: await p.evaluate(() => __cf.phaseName) }, r => assert(r.skipped));

    await p.evaluate(() => { __cf.setNoSpawn(true); __cf.setInvulnerable(true); __cf.clearTestEnemies(); });
    await p.waitForTimeout(800);
    const toggle = async () => { await p.keyboard.press('KeyP'); await p.waitForTimeout(350); return { pauseScreen: await vis('#pause-screen'), paused: await p.evaluate(() => r5Paused()), fullscreen: await p.evaluate(() => !!document.fullscreenElement) }; };
    const fullscreenBefore = await p.evaluate(() => !!document.fullscreenElement);   // Firefox leaves fullscreen on the Esc press of the intro check above, so compare with this
    const first = await toggle(), second = await toggle();
    S.rec('pauseKey', { first, second, fullscreenBefore }, r => {
        assert(r.first.pauseScreen && r.first.paused, 'P pauses');
        assert(!r.second.pauseScreen && !r.second.paused, 'P again resumes');
        assert(r.first.fullscreen === r.fullscreenBefore && r.second.fullscreen === r.fullscreenBefore, 'P must not change the fullscreen state');
    });
    /* a confirmation dialog owns the keyboard: P must not resume underneath it */
    await p.keyboard.press('KeyP'); await p.waitForTimeout(300);
    await p.locator('#btn-restart').click(); await p.waitForTimeout(300);
    const confirmOpen = await vis('#confirm-screen');
    await p.keyboard.press('KeyP'); await p.waitForTimeout(300);
    S.rec('pauseKeyRespectsConfirm', { confirmOpen, stillPaused: await vis('#pause-screen'), gamePaused: await p.evaluate(() => r5Paused()) }, r => { assert(r.confirmOpen && r.stillPaused && r.gamePaused); });
    await p.locator('#btn-confirm-back').click(); await p.waitForTimeout(200);
    await p.keyboard.press('KeyP'); await p.waitForTimeout(350);
    S.rec('pauseKeyResumesAfterCancel', { paused: await p.evaluate(() => r5Paused()) }, r => assert(!r.paused));

    /* ── 2 · Endless: card texts, effects, NANO REGEN ──────────────────────────────────────────────── */
    await p.reload({ waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => !!window.__cf?.renderer, undefined, { timeout: 120000 });
    await p.evaluate(() => qStartEndless()); await p.waitForTimeout(1500);

    const texts = await p.evaluate(() => r5Texts());
    S.rec('texts', texts, t => {
        assert.equal(t.ladder.muscle, 'Increase fireteam max health by 8%');
        assert.equal(t.ladder.electro, 'Increase fireteam max shield by 8%');
        assert.equal(t.ladder.adrenal, 'Increase move speed by 5%');
        assert.equal(t.core, 'Increase damage by 2% and max health by 5%');
        assert.equal(t.relay.r_vit, 'Increase fireteam max health by 20%');
        assert.equal(t.relay.r_shield, 'Increase fireteam max shield by 20%');
        assert.equal(t.relay.r_mob, 'Increase move speed by 6%');
        assert.equal(t.relay.r_haste, 'Increase move speed by 10%');
        assert(/^Slow continuous health recovery at any threshold/.test(t.relay.r_regen), t.relay.r_regen);
        for (const d of [...Object.values(t.ladder), ...Object.values(t.relay), t.core]) assert(!/^More /i.test(d), 'no "More ..." card text left: ' + d);
    });

    const growth = {};
    for (const id of ['muscle', 'electro', 'core', 'r_vit', 'r_shield', 'adrenal', 'r_mob', 'r_haste']) growth[id] = await p.evaluate(i => r5Apply(i), id);
    S.rec('percentEffects', growth, g => {
        const close = (actual, want, label) => assert(Math.abs(actual - want) <= 0.5, label + ' ' + actual.toFixed(2) + '% vs ' + want + '%');
        for (const [id, text, kind] of [['muscle', texts.ladder.muscle, 'dHp'], ['electro', texts.ladder.electro, 'dShield'], ['r_vit', texts.relay.r_vit, 'dHp'], ['r_shield', texts.relay.r_shield, 'dShield']]) {
            const want = pct(text);
            for (const row of g[id].rows) close(100 * row[kind] / (kind === 'dHp' ? row.base.hp : row.base.shield), want, id + ' ' + row.who);
        }
        for (const row of g.core.rows) close(100 * row.dHp / row.base.hp, pct(texts.core, 1), 'core ' + row.who);
        assert(Math.abs(g.core.dmgPlayer - 0.02) < 1e-6 && Math.abs(g.core.dmgSquad - 0.02) < 1e-6, 'core damage +2% for player and squad');
        for (const [id, text] of [['adrenal', texts.ladder.adrenal], ['r_mob', texts.relay.r_mob], ['r_haste', texts.relay.r_haste]]) close(100 * g[id].dSpeed / g[id].baseSpeed, pct(text), id + ' speed');
    });

    const nano = {};
    for (const [label, stacks, fraction] of [['one stack at 60%', 1, .6], ['two stacks at 70%', 2, .7]]) {
        await p.evaluate(([s, f]) => r5NanoStage(s, f), [stacks, fraction]);
        const hit = await p.evaluate(() => r5Hit());
        await p.evaluate(() => r5Wait(3.5)); const early = await p.evaluate(() => r5Hp());
        await p.evaluate(() => r5Wait(5.5)); const late = await p.evaluate(() => r5Hp());      // 9 s after the hit: 3 s of recovery
        await p.evaluate(() => r5Wait(10)); const later = await p.evaluate(() => r5Hp());      // 10 s further
        const hit2 = await p.evaluate(() => r5Hit());
        await p.evaluate(() => r5Wait(4)); const afterHit = await p.evaluate(() => r5Hp());
        nano[label] = { stacks, hit, early, late, later, hit2, afterHit };
    }
    S.rec('nanoRegen', nano, n => {
        for (const [label, r] of Object.entries(n)) {
            const rate = .5 * r.stacks;
            r.hit.hp.forEach((h, i) => {
                const who = label + ' operator ' + i;
                assert(r.early.hp[i] - h <= .05, who + ' healed ' + (r.early.hp[i] - h).toFixed(2) + ' inside the 6 s delay');
                const gainA = r.late.hp[i] - r.early.hp[i], dtA = r.late.t - r.early.t;
                assert(gainA > 0 && gainA <= rate * dtA * 1.05 + .05, who + ' gain ' + gainA.toFixed(2) + ' over ' + dtA.toFixed(1) + ' s');
                const gainB = r.later.hp[i] - r.late.hp[i], dtB = r.later.t - r.late.t;
                assert(Math.abs(gainB / dtB - rate) <= rate * .1 + .02, who + ' rate ' + (gainB / dtB).toFixed(3) + ' vs ' + rate);
                assert(r.afterHit.hp[i] - r.hit2.hp[i] <= .05, who + ' healed straight after another hit');
            });
            assert(r.hit.hp.length === 4, 'Commander and all three squadmates');
        }
    });
} catch (e) { S.report.failure = e.stack; process.exitCode = 1; console.log(e.stack); }
finally { await S.close(); }
