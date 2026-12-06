// CP4-M-R3 adaptive squad Medic Pulse matrix (Endless, every operator equipped with Medic Pulse).
//   node tests/cp4mr3-medic.mjs [firefox] [--no-media]
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { openSession } from './helpers/cp4d-session.mjs';
import { endlessDeployment } from './menu-helpers.mjs';

const S = await openSession({ tag: 'cp4mr3-medic', expose: ['cp4mr2-ui-scene', 'cp4mr3-medic-scene']
    .map(n => readFileSync('tests/helpers/' + n + '.js', 'utf8')).join('\n') });
const p = S.page, media = !process.argv.includes('--no-media');
const near = (a, b) => assert(Math.abs(a - b) < 1e-6, a + ' vs ' + b);

function rejected(row, reason) {
    assert.equal(row.used, false);
    for (const key of ['medkits', 'cooldowns', 'uses', 'fx', 'values']) assert.deepEqual(row.after[key], row.before[key], key);
    if (reason) assert(row.notes.some(t => t.includes(reason)), reason + ' in ' + JSON.stringify(row.notes));
    assert(!row.notes.some(t => t.includes('DEPLOYED')));
}
function treated(row, recipients, heal, shield = 18) {
    assert.equal(row.used, true, JSON.stringify(row.notes));
    assert.equal(row.after.medkits, row.before.medkits - 1, 'one Medkit');
    assert.equal(row.after.uses, row.before.uses + 1);
    assert(row.after.fx > row.before.fx, 'success effects');
    assert.equal(row.after.cooldowns[row.caster], 24);
    for (const [i, [hp, armour]] of row.before.values.entries()) {
        if (i !== row.caster) assert.equal(row.after.cooldowns[i], row.before.cooldowns[i]);
        if (!recipients.includes(i)) { assert.deepEqual(row.after.values[i], [hp, armour], 'untreated operator ' + i); continue; }
        near(row.after.values[i][0], Math.min(row.before.maxHp[i], hp + heal));
        near(row.after.values[i][1], Math.min(row.before.maxShield[i], armour + shield));
    }
    assert.equal(row.notes.filter(t => t.includes('MEDIC PULSE DEPLOYED')).length, 1);
}
const cast = (caster, health, options) => p.evaluate(([c, h, o]) => r3Cast(c, h, o), [caster, health, options]);
async function matrix(name, caster, health, options, check) { S.rec(name, await cast(caster, health, options), check); }

try {
    await S.boot();
    await p.addStyleTag({ content: '#cf-perf-diagnostics{display:none!important}' });
    await p.evaluate(() => document.fonts.ready);
    await endlessDeployment(p);
    for (const name of ['player', 'rook', 'vex', 'kade']) await p.selectOption('#endless-' + name + '-ability', 'medic_pulse');
    S.rec('deployment text', await p.locator('#endless-setup-panel').innerText(), t => assert.match(t, /at least two sufficiently injured operators in range/));
    await p.click('#btn-endless-ready'); await p.click('#btn-sound-start');
    await p.waitForFunction(() => __cf.phaseName === 'ENDLESS');
    await p.evaluate(() => r2GameFixture());
    await p.waitForFunction(() => r2Visible());

    S.rec('configuration', await p.evaluate(() => r3Config()), c => {
        assert.deepEqual(c.tiers.map(t => [t.count, t.ratio, t.heal]), [[4, .6, 18], [3, .5, 24], [2, .4, 32]]);
        assert.deepEqual([c.squadRadius, c.commanderRadius, c.heal, c.shield, c.cooldown], [24, 20, 32, 18, 24]);
    });

    // 1-4
    await matrix('01 one critically injured', 2, [.05, 1, 1, 1], {}, r => { rejected(r, 'INSUFFICIENT INJURIES'); assert.equal(r.plan, null); });
    await matrix('02 two below 40', 2, [.2, .35, 1, 1], {}, r => { assert.equal(r.plan.id, 'critical-duo'); treated(r, [0, 1], 32); });
    await matrix('03 three below 50', 2, [.45, .45, .45, 1], {}, r => { assert.equal(r.plan.id, 'group'); treated(r, [0, 1, 2], 24); });
    await matrix('04 four below 60', 2, [.55, .55, .55, .55], {}, r => { assert.equal(r.plan.id, 'full-team'); treated(r, [0, 1, 2, 3], 18); });
    // 5 thresholds are strict
    await matrix('05a exactly 40', 2, [.4, .4, 1, 1], {}, r => rejected(r, 'INSUFFICIENT INJURIES'));
    await matrix('05b exactly 50', 2, [.5, .5, .5, 1], {}, r => rejected(r, 'INSUFFICIENT INJURIES'));
    await matrix('05c exactly 60', 2, [.6, .6, .6, .6], {}, r => rejected(r, 'INSUFFICIENT INJURIES'));
    await matrix('05d one of two exactly 40', 2, [.399, .4, 1, 1], {}, r => rejected(r));
    await matrix('05e just below 40', 2, [.399, .399, 1, 1], {}, r => treated(r, [0, 1], 32));
    await matrix('05f just below 50', 2, [.499, .499, .499, 1], {}, r => treated(r, [0, 1, 2], 24));
    await matrix('05g just below 60', 2, [.599, .599, .599, .599], {}, r => treated(r, [0, 1, 2, 3], 18));
    // 6 healthy operators neither block nor receive
    await matrix('06 healthy mixed with injured', 3, [1, .1, .95, .3], {}, r => treated(r, [1, 3], 32));
    // 7 downed and eliminated
    await matrix('07a downed does not count', 2, [.2, .1, 1, 1], { downed: [1] }, r => rejected(r, 'INSUFFICIENT INJURIES'));
    await matrix('07b eliminated does not count', 2, [.2, 1, 1, .1], { dead: [3] }, r => rejected(r, 'INSUFFICIENT INJURIES'));
    await matrix('07c others still qualify', 2, [.2, .3, .9, .1], { downed: [3] }, r => treated(r, [0, 1], 32));
    await matrix('07d eliminated excluded from a group', 2, [.45, .45, .45, .1], { dead: [3] }, r => treated(r, [0, 1, 2], 24));
    await matrix('07e downed caster', 2, [.2, .2, .2, .2], { downed: [2] }, r => rejected(r));
    // 8 range
    await matrix('08a only partner outside 24 m', 2, [.2, .3, .9, .9], { at: { 1: 32 } }, r => rejected(r, 'OUT OF RANGE'));
    await matrix('08b distant cannot enable', 2, [.55, .55, .55, .55], { at: { 3: 30 } }, r => rejected(r, 'OUT OF RANGE'));
    await matrix('08c distant cannot dilute', 2, [.2, .3, .45, .55], { at: { 3: 30 } }, r => { assert(r.distances[3] > 24); treated(r, [0, 1, 2], 24); });
    await matrix('08d three injured, two reachable', 2, [.2, .3, .9, .35], { at: { 3: 30 } }, r => treated(r, [0, 1], 32));
    await matrix('08e 23.9 m counts', 2, [.9, .3, .3, .9], { at: { 1: 23.9 } }, r => treated(r, [1, 2], 32));
    await matrix('08f 24 m does not', 2, [.9, .3, .3, .9], { at: { 1: 24 } }, r => rejected(r, 'OUT OF RANGE'));
    // 9 competing tiers: the larger operator count wins
    await matrix('09a two critical plus two light', 2, [.1, .1, .55, .55], {}, r => treated(r, [0, 1, 2, 3], 18));
    await matrix('09b two critical plus one moderate', 2, [.1, .1, .45, .9], {}, r => treated(r, [0, 1, 2], 24));
    await matrix('09c two critical, third above 50', 2, [.1, .1, .55, .9], {}, r => treated(r, [0, 1], 32));
    await matrix('09d four critical', 2, [.1, .1, .1, .1], {}, r => treated(r, [0, 1, 2, 3], 18));
    // 11 caps
    await matrix('11a shield capped', 2, [.2, .3, 1, 1], { shields: [.95, .5, 0, 0] }, r => { treated(r, [0, 1], 32); assert.equal(r.after.values[0][1], r.before.maxShield[0]); });
    const original = (await cast(2, [1, 1, 1, 1], {})).before.maxHp;
    await matrix('11b health capped', 2, [.39, .39, 1, 1], { maxHp: [40, 40] }, r => { treated(r, [0, 1], 32); assert.equal(r.after.values[0][0], 40); assert.equal(r.after.values[1][0], 40); });
    await cast(2, [1, 1, 1, 1], { maxHp: original });
    // 12, 13
    await matrix('12 no Medkit', 2, [.1, .1, .1, .1], { kits: 0 }, r => rejected(r, 'NO MEDKIT'));
    await matrix('13 cooldown', 2, [.1, .1, .1, .1], { cooldown: { 2: 6 } }, r => rejected(r, 'RECHARGING'));
    S.rec('13b second cast refused', await p.evaluate(() => r3Twice(1, [.2, .2, 1, 1])), r => {
        assert(r.first); assert.equal(r.second, false); assert.equal(r.after.medkits, 2);
        assert.deepEqual(r.end.values, r.wounded.values); assert.equal(r.end.medkits, 2);
    });
    // 14 each squadmate as caster, at every tier
    for (const caster of [1, 2, 3]) {
        await matrix('14 caster ' + caster + ' duo', caster, [.2, .3, 1, 1], {}, r => treated(r, [0, 1], 32));
        await matrix('14 caster ' + caster + ' group', caster, [.4, .4, .4, 1], {}, r => treated(r, [0, 1, 2], 24));
        await matrix('14 caster ' + caster + ' full', caster, [.5, .5, .5, .5], {}, r => treated(r, [0, 1, 2, 3], 18));
    }
    S.rec('14b three medics in one tick', await p.evaluate(() => r3Sequence([.45, .45, .45, .45], [1, 2, 3])), rows => {
        // 45% -> full team +18 = 63%: nobody qualifies afterwards
        assert.deepEqual(rows.map(r => r.used), [true, false, false]);
        assert.equal(rows.at(-1).after.medkits, 2); assert.deepEqual(rows.at(-1).after.cooldowns, [0, 24, 0, 0]);
    });
    // 15 autonomous obeys the same tiers and keeps its safety and benefit checks
    const autoRejected = r => { assert.deepEqual(r.after.values, r.before.values); assert.equal(r.after.medkits, r.before.medkits); assert.deepEqual(r.after.cooldowns, r.before.cooldowns); assert.deepEqual(r.notes, []); };
    S.rec('15a auto one injured', await p.evaluate(() => r3Auto([.05, 1, 1, 1])), autoRejected);
    S.rec('15b auto exactly at thresholds', await p.evaluate(() => r3Auto([.4, .4, .6, .9])), autoRejected);
    S.rec('15c auto without a nearby enemy', await p.evaluate(() => r3Auto([.1, .1, .1, .1], { enemy: false })), autoRejected);
    S.rec('15d auto without Medkit', await p.evaluate(() => r3Auto([.1, .1, .1, .1], { kits: 0 })), autoRejected);
    for (const [name, health, count, heal] of [['duo', [.2, .3, .9, .9], 2, 32], ['group', [.45, .45, .45, .9], 3, 24], ['full', [.55, .55, .55, .55], 4, 18]])
        S.rec('15e auto ' + name, await p.evaluate(h => r3Auto(h), health), r => {
            assert.equal(r.after.medkits, r.before.medkits - 1);
            assert.equal(r.sources.filter(s => s === 'autonomous').length, 1);
            assert.equal(r.after.cooldowns.filter(c => c === 24).length, 1);
            const healed = r.after.values.filter((v, i) => v[0] > r.before.values[i][0]);
            assert.equal(healed.length, count);
            for (const [i, v] of r.after.values.entries()) if (v[0] !== r.before.values[i][0]) near(v[0] - r.before.values[i][0], heal);
        });
    // 16 Commander's own pulse is unchanged
    await matrix('16a Commander with one lightly injured', 0, [.95, 1, 1, 1], { shields: [1, 1, 1, 1] }, r => treated(r, [0], 32));
    await matrix('16b Commander treats everyone in range who benefits', 0, [.9, .9, .2, .9], {}, r => treated(r, [0, 1, 2, 3], 32));
    await matrix('16c Commander 20 m', 0, [.5, .5, .5, .5], { at: { 1: 19.9, 2: 20, 3: 22 } }, r => treated(r, [0, 1], 32));
    await matrix('16d Commander nominal', 0, [1, 1, 1, 1], { shields: [1, 1, 1, 1] }, r => rejected(r, 'SQUAD VITALS NOMINAL'));
    // 17 HUD and messages
    const hud = (health, options) => p.evaluate(([h, o]) => r3Hud(h, o), [health, options]);
    for (const [width, height] of [[960, 540], [1280, 720], [1920, 1080]]) {
        await p.setViewportSize({ width, height });
        await p.waitForFunction(w => r2CanvasSize()[0] === w, width);
        const states = {
            ready: [await hud([.2, .2, 1, 1], {}), 'READY (1 MEDKIT)'],
            injuries: [await hud([.2, 1, 1, 1], {}), 'WAIT: INSUFFICIENT INJURIES'],
            range: [await hud([.2, .2, 1, 1], { caster: 2, at: { 0: 30, 1: 30 } }), 'WAIT: OUT OF RANGE'],
            medkit: [await hud([.2, .2, 1, 1], { kits: 0 }), 'NO MEDKIT'],
            cooldown: [await hud([.2, .2, 1, 1], { cooldown: { 1: 12.4, 2: 12.4, 3: 12.4 } }), '13s'],
        };
        S.rec('17 HUD ' + width, states, rows => {
            for (const [key, [lines, expected]] of Object.entries(rows)) {
                const squad = lines.filter(l => !l.text.startsWith('[F]'));
                assert.equal(squad.length, 3);
                const vex = squad.find(l => l.text.startsWith('[X]'));
                assert.equal(vex.text, '[X] Medic Pulse ' + expected, key);
                for (const l of squad) { assert(l.width <= 231, l.text + ' ' + l.width); assert(l.size >= 7.5, l.text + ' ' + l.size); }
                assert(!lines.some(l => /BELOW \d/.test(l.text)));
            }
            const commander = rows.injuries[0].find(l => l.text.startsWith('[F]'));
            assert.equal(commander.text, '[F] MEDIC PULSE READY');
            assert.equal(rows.medkit[0].find(l => l.text.startsWith('[F]')).text, '[F] MEDIC PULSE NO MEDKIT');
        });
    }
    await p.setViewportSize({ width: 1280, height: 720 });
    await p.waitForFunction(() => r2CanvasSize()[0] === 1280);
    S.rec('17b manual rejection feedback is rate limited', await p.evaluate(() => r3Throttle()), notes => assert.deepEqual(notes, ['VEX — MEDIC PULSE WAIT: INSUFFICIENT INJURIES']));

    // real key presses, with evidence
    for (const [name, health, options, expected] of [
        ['reject-one', [.12, .95, .9, 1], {}, 'INSUFFICIENT INJURIES'],
        ['two', [.2, .3, .9, .85], {}, 'DEPLOYED'],
        ['three', [.45, .3, .45, .9], {}, 'DEPLOYED'],
        ['four', [.5, .3, .55, .45], {}, 'DEPLOYED'],
    ]) {
        await p.evaluate(([h, o]) => r3Review(h, o), [health, options]);
        await p.waitForTimeout(500);
        const before = await p.evaluate(() => ({ kits: __cf.medkits, vitals: r3Vitals() }));
        if (media) await p.screenshot({ path: S.out + '/medic-' + name + '-before.png' });
        if (media) { await p.evaluate(() => r2Record()); await p.waitForTimeout(700); }
        await S.press('KeyX');
        await p.waitForFunction(t => __cp4toast().includes(t), expected);
        await p.waitForTimeout(250);
        if (media) await p.screenshot({ path: S.out + '/medic-' + name + '-after.png' });
        if (media) { await p.waitForTimeout(900); writeFileSync(S.out + '/medic-' + name + '.webm', Buffer.from(await p.evaluate(() => r2FinishRecording()), 'base64')); }
        const after = await p.evaluate(() => ({ kits: __cf.medkits, vitals: r3Vitals() }));
        S.rec('key press ' + name, { before, after }, r => {
            const raised = r.after.vitals.filter((v, i) => v > r.before.vitals[i] + .05).length;
            if (name === 'reject-one') { assert.equal(r.after.kits, r.before.kits); assert.equal(raised, 0); }
            else { assert.equal(r.after.kits, r.before.kits - 1); assert.equal(raised, { two: 2, three: 3, four: 4 }[name]); }
        });
    }
    if (media) for (const [name, health, options] of [['range', [.2, .3, 1, 1], { at: { 0: 30, 1: 30 }, caster: 2 }], ['no-medkit', [.2, .3, 1, 1], { kits: 0 }], ['ready', [.2, .3, 1, 1], {}]]) {
        await p.evaluate(([h, o]) => { r3Hud(h, o); }, [health, options]);
        await p.waitForTimeout(250);
        await p.screenshot({ path: S.out + '/hud-' + name + '.png' });
    }
    // 10 Endless max-health upgrades move the ratio (applied last: upgrades persist for the run)
    S.rec('10 upgrade capacities', await p.evaluate(() => r3Upgrade()), r => assert(r.upgraded.every((v, i) => v > r.base[i])));
    const upgraded = (await cast(2, [1, 1, 1, 1], {})).before.maxHp;
    await matrix('10a health that was 45% of base is under 40% of upgraded', 2, [1, 1, 1, 1], { hp: [original[0] * .45, original[1] * .45] }, r => {
        assert(r.before.values[0][0] / upgraded[0] < .4 && r.before.values[1][0] / upgraded[1] < .4); treated(r, [0, 1], 32);
    });
    await matrix('10b upgraded exactly 40', 2, [.4, .4, 1, 1], {}, r => rejected(r));
    await matrix('10c upgraded full team', 2, [.55, .55, .55, .55], {}, r => treated(r, [0, 1, 2, 3], 18));
    // Guide
    await S.boot();
    await p.click('#btn-guide');
    S.rec('17c Guide', await p.locator('#guide-panel').innerText(), t => {
        assert.match(t, /at least two sufficiently injured operators/);
        assert.match(t, /two below 40% health, or three below 50% health, or four below 60% health/);
        assert.match(t, /less health each one recovers/);
        assert.doesNotMatch(t, /every active operator|\b\d+\s*(?:HP|shield in Campaign)\b/i);
    });
    if (media) {
        await p.locator('#guide-panel').getByText('Medic Pulse —').first().scrollIntoViewIfNeeded().catch(() => {});
        await p.screenshot({ path: S.out + '/guide-medic.png' });
    }
} catch (error) { S.report.failure = error.stack; console.error(error); }
finally { await S.close(); }
