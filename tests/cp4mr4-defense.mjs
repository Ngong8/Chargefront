// CP4-M-R4 squad self-defence during relay defense, all three commands, real game loop.
//   node tests/cp4mr4-defense.mjs [firefox] [--mode=endless|campaign] [--incoming] [--natural]
// --incoming runs the pre-R4 snapshot through the same scenarios (expected to fail the self-defence checks).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openSession } from './helpers/cp4d-session.mjs';
import { campaignClick } from './menu-helpers.mjs';

const arg = k => process.argv.find(a => a.startsWith('--' + k + '='))?.split('=')[1];
const incoming = process.argv.includes('--incoming'), natural = process.argv.includes('--natural');
const modes = arg('mode') ? [arg('mode')] : ['endless', 'campaign'];
const S = await openSession({ tag: 'cp4mr4-defense', expose: ['cp4l-review-scene', 'cp4mr4-defense-scene'].map(n => readFileSync('tests/helpers/' + n + '.js', 'utf8')).join('\n'),
    sourceHtml: incoming ? readFileSync('_playtest/m43/cp4/m-r4/incoming/chargefront.html', 'utf8') : undefined });
const p = S.page, COMMANDS = ['assist', 'spread', 'hold'];

const line = r => r.squad.map(m => m.name + ' ' + m.shots + 's/' + m.hits + 'h' + (m.firstShot === null ? '' : '@' + m.firstShot)).join('  ');
const allAnswer = (r, within = 2.5) => { for (const m of r.squad) { assert(m.shots > 0, m.name + ' never fired'); assert(m.firstShot <= within, m.name + ' first shot ' + m.firstShot); } };
const sighted = m => m.losPct > 60 && m.nearestEnemy <= m.range - 1;
const answerSighted = r => { assert(r.squad.some(sighted), 'no sighted squadmate'); for (const m of r.squad.filter(sighted)) assert(m.shots > 0, m.name + ' sighted at ' + m.nearestEnemy + ' m, never fired'); };
const still = r => { for (const m of r.squad) assert(m.moved < .5, m.name + ' moved ' + m.moved); };
const silent = r => { for (const m of r.squad) assert.equal(m.shots, 0, m.name + ' fired past the leash'); };

/* [key, label, staging, check(result, command)] */
const SCENARIOS = [
    ['A', 'at the relay, brutes in contact', { player: 12, squad: 12 }, r => assert(r.squad.filter(m => m.shots > 0).length === 3)],
    ['B', 'with you ~45 m out, brutes in contact', { player: 44, squad: 45 }, (r, c) => { allAnswer(r); if (c === 'hold') still(r); }],
    ['C', 'with you ~76 m out, brutes in contact', { player: 76, squad: 76 }, (r, c) => { allAnswer(r); if (c === 'hold') still(r); }],
    ['D', 'you 40 m out at 20% health, squad at relay', { player: 40, squad: 12, playerHp: .2 }, (r, c) => { assert(r.squad.every(m => m.shots > 0)); if (c === 'hold') { allAnswer(r); still(r); } }],
    ['E', 'spitter pinned 32 m from relay', { player: 10, squad: 12, enemyAt: 32, focus: 'near', type: 'spitter', pin: true, replace: false }, answerSighted],
    ['F', 'spitter pinned 55 m from relay, you ~45 m out', { player: 44, squad: 46, enemyAt: 55, focus: 'near', type: 'spitter', pin: true, replace: false }, (r, c) => { answerSighted(r); if (c === 'hold') still(r); }],
    /* far shooting at a spotted ranged hostile about 48 m from the held squad, outside every Assist/Hold leash */
    ['G', 'spotted artillery 48 m from the squad', { player: 10, squad: 12, enemyAt: 60, type: 'artillery', pin: true }, (r, c) => {
        const kade = r.squad[2]; assert(kade.shots > 0, 'KADE never engaged the spotted artillery');
        for (const m of r.squad) if (m.nearestEnemy > m.range) assert.equal(m.shots, 0, m.name + ' fired beyond its ' + m.range + ' m range');
        if (c === 'hold') still(r);
    }],
    /* the leash still holds for everything that is not a threat */
    ['H', 'harmless distant brute 50 m from relay (leash check)', { player: 10, squad: 12, enemyAt: 50, type: 'brute', pin: true }, (r, c) => { if (c === 'spread') assert(r.squad.some(m => m.shots > 0)); else silent(r); }],
    ['I', 'unaware spitter 50 m from relay (not spotted)', { player: 10, squad: 12, enemyAt: 50, type: 'spitter', pin: true, unaware: true }, (r, c) => { if (c !== 'spread') silent(r); }],
    /* pick-up / give-up distances agree: a non-threat just inside the pick-up radius is fought, not dropped */
    /* the old pick-up/give-up loop paused ~95 % of the time; the retained 7 s rotation allows one 2.5 s pause */
    ['J', 'distant brute between old give-up and pick-up distance', null, r => { assert(r.squad.some(m => m.shots >= 5), 'sustained fire'); for (const m of r.squad) assert(m.breakPct <= 30, m.name + ' break ' + m.breakPct); }],
    ['K', 'one durable brute in contact for 20 s', { player: 12, squad: 12, seconds: 20 }, r => {
        assert(r.squad.some(m => m.nearestEnemy <= 10));
        for (const m of r.squad) { assert(m.shots > 0); if (m.nearestEnemy <= 10) assert.equal(m.breakPct, 0, m.name + ' paused while in contact'); else assert(m.breakPct <= 30, m.name + ' break ' + m.breakPct); } }],
];
const J = command => command === 'spread'
    ? { player: 46, squad: 46, enemyAt: 55, type: 'brute', pin: true, replace: false }
    : { player: 10, squad: 12, enemyAt: 32, type: 'brute', pin: true, replace: false };

async function boot(mode) {
    await S.boot();
    await p.addStyleTag({ content: '#cf-perf-diagnostics{display:none!important}' });
    if (mode === 'endless') await p.evaluate(() => qStartEndless());
    else {
        await campaignClick(p); await p.locator('[data-sound-mode="full"]').click(); await p.locator('#btn-sound-start').click();
        await p.waitForFunction(() => __cf.intro && !__cf.intro.prewarmPending, undefined, { timeout: 120000 }); await p.keyboard.press('Enter'); await p.waitForTimeout(3000);
        await p.evaluate(() => qStartCampaign());
    }
    await p.waitForTimeout(1500);
}
try {
    for (const mode of modes) {
        await boot(mode);
        if (natural) {
            for (const command of COMMANDS) {
                await p.evaluate(c => qNatural(c), { command, player: 45 });
                await p.waitForTimeout(45000);
                const r = await p.evaluate(() => qNaturalResult());
                S.report.data[mode + ' natural ' + command] = r;
                console.log('NATURAL', mode, command, r.squad.map(m => `${m.name} shots ${m.shots} hits ${m.hits} underFire ${m.underFire}s silent ${m.silent}s downs ${m.downs} ammo ${m.mag}+${m.reserve}`).join(' | '));
            }
            continue;
        }
        for (const [key, label, staging, check] of SCENARIOS) for (const command of COMMANDS) {
            const c = { ...(staging || J(command)), command };
            await p.evaluate(c => qStage(c), c); await p.waitForTimeout(1600);
            await p.evaluate(c => qContact(c), c); await p.waitForTimeout((c.seconds || 10) * 1000);
            const r = await p.evaluate(() => qResult());
            const name = `${mode} ${key} [${command}] ${label}`;
            S.report.data[name] = r;
            try { check(r, command); S.report.checks.push({ key: name, pass: true }); console.log('PASS', name, '|', line(r)); }
            catch (e) { S.report.checks.push({ key: name, pass: false, message: e.message }); console.log('FAIL', name, '|', line(r), '|', e.message.split('\n')[0]); }
        }
    }
    const done = S.report.checks.filter(c => c.pass).length;
    if (!natural) console.log('CHECKS', done + '/' + S.report.checks.length);
} catch (error) { S.report.failure = error.stack; console.error(error); }
finally { await S.close(); }
