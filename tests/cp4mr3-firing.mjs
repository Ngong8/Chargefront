// CP4-M-R3 Commander muzzle origins: real inputs plus deterministic zero-spread shots in an open Endless lane.
//   node tests/cp4mr3-firing.mjs [firefox] [--no-media]
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { openSession } from './helpers/cp4d-session.mjs';

const S = await openSession({ tag: 'cp4mr3-firing', expose: ['cp4l-review-scene', 'cp4m-review-scene', 'cp4mr3-firing-scene']
    .map(n => readFileSync('tests/helpers/' + n + '.js', 'utf8')).join('\n') });
const p = S.page, media = !process.argv.includes('--no-media');
const sub = (a, b) => a.map((v, i) => v - b[i]), len = a => Math.hypot(...a), dist = (a, b) => len(sub(a, b));
const dot = (a, b) => a.reduce((n, v, i) => n + v * b[i], 0);
const offLine = (point, from, dir) => { const v = sub(point, from), t = dot(v, dir); return len(sub(v, dir.map(d => d * t))); };
const RANGE = { rifle: 153, scatter: 60, arc: 72, plasma: 110 }, DAMAGE = { rifle: 22, scatter: 13, arc: 42, plasma: 74 };
const close = (a, b, e = 1e-4) => assert(Math.abs(a - b) <= e, a + ' vs ' + b);

/* Every recorded trigger pull must leave the equipped weapon's own animated muzzle. */
function checkOrigin(r, id) {
    assert.equal(r.id, id); assert(r.visible); assert.equal(r.swap, 0);
    assert(dist(r.flash, r.socket) < 1e-4, 'flash sits on the muzzle socket');
    const lead = dot(sub(r.socket, r.eye), r.forward);
    assert(lead > .9 && lead < 2.4, 'muzzle ahead of the eye ' + lead);
    if (id === 'arc') {
        assert(r.arc, 'hitscan resolved on the pull');
        assert(dist(r.arc.muzzle, r.socket) < 1e-6);
        assert(dist(r.arc.origin, r.eye) < 1e-6, 'aim ray starts at the eye');
        const primary = r.trace.filter(t => t.kind === 'primary');
        assert.equal(primary.length, 2);
        assert(primary.every(t => dist(t.from, r.socket) < 1e-4 && dist(t.to, r.arc.position) < 1e-4));
        return;
    }
    assert.equal(r.emitterFlash, id === 'scatter');
    if (r.shots.length === 0) { assert(r.round.stop, 'a round that does not fly must be stopped at a contact'); return; }
    for (const [i, s] of r.shots.entries()) {
        const muzzle = id === 'scatter' ? r.emitters[i % 8] : r.socket;
        assert(dist(s.muzzle, muzzle) < 1e-6, id + ' round ' + i + ' origin');
        assert(dist(s.origin, r.eye) < 1e-6, 'range is measured from the eye');
        assert.equal(s.speed, 85);
        assert(s.tail > -1e-6, 'tracer tail behind the muzzle ' + s.tail);
    }
    assert.equal(r.shots.length, id === 'scatter' ? 8 : 1);
}

try {
    for (const pair of [['rifle', 'scatter'], ['arc', 'plasma']]) {
        await S.boot();
        await p.addStyleTag({ content: '#cf-perf-diagnostics{display:none!important}' });
        await p.evaluate(ids => r3Arena(ids), pair);
        await p.evaluate(() => mSetFov(75));
        await p.waitForFunction(() => __cf.phaseName === 'ENDLESS' && r3Ready(), undefined, { timeout: 90000 });
        S.rec(pair.join('/') + ' lane', await p.evaluate(() => r3Stand()), r => assert(r && r.worst < 3));
        await p.mouse.click(640, 360);
        await p.waitForFunction(() => !!document.pointerLockElement);
        await p.waitForTimeout(400);
        for (const [slot, id] of pair.entries()) {
            await p.keyboard.press('Digit' + (slot + 1));
            await p.waitForFunction(id => __lStatus().id === id && r3Ready(), id);
            const run = (name, config) => p.evaluate(([n, c]) => r3Case(n, c), [name, config]);

            // 1. deterministic crosshair convergence at near, ordinary and long distances, and point blank
            for (const d of [1.4, 3, 8, 24, 32]) {
                S.rec(id + ' target ' + d + ' m', await run('target', { enemies: [[d, 0]] }), r => {
                    assert.equal(r.sight, 'enemy'); checkOrigin(r.record, id);
                    const expected = DAMAGE[id] * (id === 'scatter' ? 8 : 1);
                    if (id === 'plasma') assert(r.damage[0] > 40 && r.damage[0] <= 74, 'splash ' + r.damage[0]);
                    else close(r.damage[0], expected);
                    if (id !== 'arc') {
                        const q = r.record.round;
                        // pellets, bolts and plasma all pass through the aim point picked on the eye ray
                        assert(offLine(q.aim, q.eye, q.direction) < 1e-6);
                        for (const s of r.record.shots) assert(offLine(q.aim, s.muzzle, s.dir) < .03, 'convergence');
                        if (d === 1.4) { assert.equal(r.record.shots.length, 0); close(r.immediate[0], r.damage[0]); }
                    } else close(r.immediate[0], 42);
                });
            }
            // 2. open sky: no self collision, preserved reach, speed
            S.rec(id + ' open sky', await run('sky', { pitch: .5 }), r => {
                checkOrigin(r.record, id);
                if (id === 'arc') { assert.equal(r.record.arc.kind, 'range'); close(dist(r.record.arc.position, r.record.eye), 72, 1e-3); return; }
                assert.equal(r.record.round.barrelBlocked, false); assert.equal(r.live, 0);
                for (const s of r.record.shots) close(dist(s.muzzle, s.origin) + s.life * s.speed, RANGE[id], 1e-3);
                for (const end of r.ends) assert(Math.abs(end - RANGE[id]) < 1.5, 'reach ' + end);
            });
            S.rec(id + ' ground at the feet', await run('feet', { pitch: -1.2 }), r => {
                if (id === 'arc') assert.equal(r.record.arc.kind, 'terrain'); else assert.equal(r.record.round.stopKind, 'terrain');
            });
            // 3. camera sees the target over a low barrier that covers the muzzle
            S.rec(id + ' low barrier', await run('barrier', { enemies: [[9, 0]], walls: [[.75, -1.5, .95, 1.5, -.25]] }), r => {
                assert.equal(r.sight, 'enemy', 'the eye must see the target over the barrier');
                assert.equal(r.damage[0], 0);
                if (id === 'arc') { assert.equal(r.record.arc.kind, 'solid'); assert(r.record.arc.position[0] - r.record.eye[0] < 1); }
                else { assert.equal(r.record.round.barrelBlocked, true); assert.equal(r.record.shots.length, 0); assert(r.record.round.stop[0] - r.record.eye[0] < 1); }
            });
            // 4. muzzle pushed into a wall beside the player, crosshair clear past it
            S.rec(id + ' side wall', await run('side wall', { enemies: [[9, 0]], walls: [[.4, -1.6, 3, -.12, 1]] }), r => {
                assert.equal(r.sight, 'enemy'); assert.equal(r.damage[0], 0);
                if (id === 'arc') assert.equal(r.record.arc.kind, 'solid'); else assert.equal(r.record.round.barrelBlocked, true);
            });
            // 5. facing a thin wall closer than the muzzle: nothing passes to the target behind it
            S.rec(id + ' thin wall', await run('thin wall', { enemies: [[9, 0]], walls: [[.9, -2, 1.1, 2, 1]] }), r => {
                assert.equal(r.sight, 'solid'); assert.equal(r.damage[0], 0);
                const at = id === 'arc' ? r.record.arc.position : r.record.round.stop;
                assert(at[0] - r.record.eye[0] < .95, 'impact on the near face');
            });
            // 6. a post between muzzle and target (ahead of the barrel) is hit in flight
            S.rec(id + ' downrange post', await run('post', { enemies: [[12, 0]], walls: [[5, -.8, 5.4, .8, 1]] }), r => assert.equal(r.damage[0], 0));

            // 7. live inputs: standing, walking, airborne, aimed, recoil, after sprint, right after a switch
            const live = async name => {
                await p.waitForFunction(() => r3S().fireT <= 0);
                const n = await p.evaluate(() => r3Prime());
                await p.mouse.down();
                await p.waitForFunction(n => __rounds.length > n, n);
                await p.mouse.up();
                return p.evaluate(n => __rounds[n], n);
            };
            await p.evaluate(() => r3Reset());
            const states = {};
            states.standing = await live();
            await p.keyboard.down('KeyW'); await p.waitForTimeout(350); states.walking = await live(); await p.keyboard.up('KeyW');
            await p.evaluate(() => r3Reset()); await p.keyboard.down('Space'); await p.waitForFunction(() => !r3S().grounded); states.airborne = await live(); await p.keyboard.up('Space');
            await p.waitForFunction(() => r3S().grounded);
            await p.evaluate(() => r3Reset()); await p.mouse.down({ button: 'right' }); await p.waitForFunction(() => r3S().ads > .96); states.aimed = await live(); await p.mouse.up({ button: 'right' });
            await p.waitForFunction(() => r3S().ads < .05);
            await p.evaluate(() => r3Reset()); await p.keyboard.down('KeyW'); await p.keyboard.down('ShiftLeft'); await p.waitForFunction(() => r3S().sprint > .9);
            states.fromSprint = await live(); await p.keyboard.up('ShiftLeft'); await p.keyboard.up('KeyW');
            await p.evaluate(() => r3Reset());
            await p.evaluate(() => { __rounds.length = 0; }); await p.mouse.down(); await p.waitForFunction(() => __rounds.length >= 3, undefined, { timeout: 20000 }); await p.mouse.up();
            const burst = await p.evaluate(() => __rounds.slice(0, 3));
            await p.keyboard.press('Digit' + (2 - slot)); await p.waitForFunction(id => __lStatus().id !== id && r3Ready(), id);
            const other = await live();
            await p.keyboard.press('Digit' + (slot + 1)); await p.waitForFunction(id => __lStatus().id === id && r3S().swap === 0, id);
            states.afterSwitch = await live();
            S.rec(id + ' live inputs', { states, burst, other }, r => {
                for (const record of [...Object.values(r.states), ...r.burst]) checkOrigin(record, id);
                checkOrigin(r.other, pair[1 - slot]);
                assert(dist(sub(r.other.socket, r.other.eye), sub(r.states.afterSwitch.socket, r.states.afterSwitch.eye)) > .01, 'no stale socket');
                assert(!r.states.airborne.grounded); assert(r.states.aimed.ads > .96);
                assert(dist(sub(r.states.aimed.socket, r.states.aimed.eye), sub(r.states.standing.socket, r.states.standing.eye)) > .05, 'ADS moves the origin');
                assert(r.burst[1].kick > .001 && dist(sub(r.burst[1].socket, r.burst[1].eye), sub(r.burst[0].socket, r.burst[0].eye)) > .001, 'recoil moves the origin');
            });
            // 8. weapon specific behaviour
            if (id === 'arc') {
                S.rec('arc chain', await run('chain', { enemies: [[10, 2.5, false], [13, 4, false], [10, 0]] }), r => {
                    const hit = r.record.arc; assert.equal(hit.chainTargets, 3);
                    assert.deepEqual([...r.immediate].sort((a, b) => b - a), [42, 30.24, 25.2]);
                    const chains = r.record.trace.filter(t => t.kind === 'chain'); assert.equal(chains.length, 2);
                    assert(chains.every(t => dist(t.from, r.record.socket) > 3), 'chain arcs start at struck targets');
                    assert.equal(r.record.shots.length, 0, 'ARC-9 stays hitscan');
                });
            }
            if (id === 'scatter') {
                S.rec('scatter spread', await p.evaluate(() => r3Spread()), r => {
                    assert.equal(r.rays.length, 8); assert.equal(r.record.shots.length, 8);
                    for (const d of r.rays) {
                        assert(Math.abs(Math.atan2(d[1], d[0]) - r.yaw) <= r.spread + 1e-9);
                        assert(Math.abs(Math.asin(d[2]) - r.pitch) <= r.spread * .45 + 1e-9);
                    }
                    assert(new Set(r.record.shots.map(s => s.muzzle.join())).size === 8, 'one pellet per emitter');
                    assert(r.record.shots.every(s => s.dmg === 13));
                });
                S.rec('scatter with CLUSTER SHELLS', await p.evaluate(() => r3Cluster(12)), r => { assert.equal(r.shots.length, 12); assert(r.shots.every((s, i) => dist(s.muzzle, r.emitters[i % 8]) < 1e-6)); });
            }
            if (id === 'plasma') {
                S.rec('plasma splash', await run('splash', { enemies: [[20, 3, false], [20, 11, false], [20, 0]] }), r => {
                    assert.equal(r.record.shots.length, 1); assert.equal(r.record.shots[0].splash, 6.5);
                    assert.equal(r.immediate.reduce((n, v) => n + v, 0), 0, 'travels before detonating');
                    assert(r.damage[2] > 40 && r.damage[0] > 25 && r.damage[1] === 0);
                });
            }
            // 9. recorded discharge on a staged range
            if (media) {
                await p.evaluate(() => r3Range());
                await p.waitForTimeout(600);
                await p.screenshot({ path: S.out + '/' + id + '-ready.png' });
                await p.evaluate(() => r3Record());
                await p.waitForTimeout(350);
                await p.mouse.down(); await p.waitForTimeout(id === 'rifle' ? 650 : 1500); await p.mouse.up();
                await p.waitForTimeout(450);
                await p.mouse.down({ button: 'right' }); await p.waitForTimeout(350);
                await p.mouse.down(); await p.waitForTimeout(id === 'rifle' ? 450 : 900); await p.mouse.up();
                await p.waitForTimeout(350); await p.mouse.up({ button: 'right' }); await p.waitForTimeout(300);
                writeFileSync(S.out + '/' + id + '-discharge.webm', Buffer.from(await p.evaluate(() => r3FinishRecording()), 'base64'));
                // one held frame of the discharge
                await p.evaluate(() => r3Hold());
                await p.waitForTimeout(200);
                await p.screenshot({ path: S.out + '/' + id + '-discharge.png' });
                await p.evaluate(() => r3Release());
            }
        }
    }
} catch (error) { S.report.failure = error.stack; console.error(error); }
finally { await S.close(); }
