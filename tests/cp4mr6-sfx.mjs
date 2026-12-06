// CP4-M-R6: four ZzFX placeholder sounds are replaced by generated file cues (the menu wind gust was added and then removed again).
//   node tests/cp4mr6-sfx.mjs [firefox]          (CF_ARTIFACT_DIR must not exist, like the other browser sessions)
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { openSession } from './helpers/cp4d-session.mjs';

/* ── 1 · the generated files (no browser) ─────────────────────────────────────────────────────────── */
const NEW = { 'AcidImpact0.wav': [0.3, 0.7], 'AcidImpact1.wav': [0.3, 0.7], 'AmbushAlert.wav': [1.0, 1.6] };   // CartridgeGive / RunnerArm / TunnellerArm are hand-authored stereo sets now (tests/cp4-authored-sfx.mjs)
function readWav(file) {
    const d = readFileSync(file); assert.equal(d.toString('ascii', 0, 4), 'RIFF'); assert.equal(d.toString('ascii', 8, 12), 'WAVE');
    const ch = d.readUInt16LE(22), rate = d.readUInt32LE(24), bits = d.readUInt16LE(34); let off = 12, dataOff = 0, len = 0;
    while (off < d.length - 8) { const id = d.toString('ascii', off, off + 4), sz = d.readUInt32LE(off + 4); if (id === 'data') { dataOff = off + 8; len = Math.min(sz, d.length - dataOff); break; } off += 8 + sz + (sz & 1); }
    let peak = 0, sum = 0; const n = len / 2; for (let i = 0; i < n; i++) { const v = d.readInt16LE(dataOff + i * 2) / 32768; peak = Math.max(peak, Math.abs(v)); sum += v * v; }
    return { ch, rate, bits, seconds: n / ch / rate, peakDb: 20 * Math.log10(peak), rmsDb: 10 * Math.log10(sum / n), head: Math.abs(d.readInt16LE(dataOff)) / 32768, tail: Math.abs(d.readInt16LE(dataOff + len - 2)) / 32768 };
}
const files = {};
for (const [name, [lo, hi]] of Object.entries(NEW)) {
    assert(existsSync('SFX/' + name), name + ' exists'); const w = readWav('SFX/' + name); files[name] = w;
    assert.equal(w.ch, 1, name + ' mono'); assert.equal(w.rate, 48000, name + ' 48 kHz'); assert.equal(w.bits, 16, name + ' 16-bit');
    assert(w.seconds >= lo && w.seconds <= hi, name + ' duration ' + w.seconds.toFixed(2));
    assert(w.peakDb > -14 && w.peakDb < -3, name + ' peak ' + w.peakDb.toFixed(1) + ' dBFS (audible, not clipping)');
    assert(w.rmsDb > -32, name + ' is not near-silent (rms ' + w.rmsDb.toFixed(1) + ')');
    assert(w.head < 0.01 && w.tail < 0.01, name + ' starts and ends at silence (no click)');
}
const changed = execFileSync('git', ['diff', '--name-only', '--', 'SFX'], { encoding: 'utf8' }).trim();
assert.equal(changed, '', 'no existing SFX file was modified: ' + changed);
console.log('PASS generated files', JSON.stringify(Object.fromEntries(Object.entries(files).map(([k, w]) => [k, [+w.seconds.toFixed(2), +w.peakDb.toFixed(1), +w.rmsDb.toFixed(1)]]))));

/* ── 2 · the game plays them from the real triggers ───────────────────────────────────────────────── */
const expose = `
window.__au = [];
{ const orig = playFileSfx; playFileSfx = function (k, v, p, x, y) { window.__au.push({ k, v: +(+v || 0).toFixed(3), p: +(+p || 0).toFixed(4), pos: x !== undefined, t: Math.round(performance.now()) }); return orig.apply(this, arguments); }; }
window.__mix = () => ({ started: sfxMixStats.started, dropped: sfxMixStats.dropped, bufs: Object.fromEntries(['cartridgeGive', 'acidImpact', 'runnerArm', 'tunnelerArm', 'ambushAlert'].map(k => [k, fileSfx[k]?.length || 0])) });
window.__modes = () => { const keep = opts.soundMode, out = {}; for (const m of ['music', 'highlights', 'full']) { opts.soundMode = m; out[m] = Object.fromEntries(['cartridgeGive', 'acidImpact', 'runnerArm', 'tunnelerArm', 'ambushAlert'].map(k => [k, soundModeAllows('file', k)])); } opts.soundMode = keep; return out; };
window.__priority = () => Object.fromEntries(['cartridgeGive', 'acidImpact', 'runnerArm', 'tunnelerArm', 'ambushAlert'].map(k => [k, sfxPriority(k, false)]));
window.cSquadBeside = () => { const a = player.yaw ?? 0; squadMembers.forEach((m, i) => { const x = player.pos.x + Math.cos(a + (i - 1) * 0.3) * 2.8, y = player.pos.y + Math.sin(a + (i - 1) * 0.3) * 2.8; m.pos.set(x, y); m.z = terrainHeight(x, y); m.holdPos?.set(x, y); m.downed = false; m.hp = m.maxHp; m.reserve = 0; }); playerCombat.cartridges = Math.max(playerCombat.cartridges, 6); };
window.cAcid = (dist = 9, side = 5) => { const a = player.yaw ?? 0, fx = Math.cos(a), fy = Math.sin(a); const sx = player.pos.x + fx * dist - fy * side, sy = player.pos.y + fy * dist + fx * side, tx = player.pos.x + fx * dist + fy * side, ty = player.pos.y + fy * dist - fx * side; spawnAcid(sx, sy, terrainHeight(sx, sy), { pos: LJS.vec2(tx, ty) }, { poolOnGround: true, homing: false }); };
window.cTunneler = () => { const e = __cf.spawnTestEnemy('tunneler', Math.cos(player.yaw ?? 0) * 7, Math.sin(player.yaw ?? 0) * 7); e.hp = e.maxHp = 1e6; };
window.cRunner = () => { const e = __cf.spawnTestEnemy('runner', Math.cos(player.yaw ?? 0) * 7, Math.sin(player.yaw ?? 0) * 7); e.hp = e.maxHp = 1e6; };
window.cAmbush = () => { const c = __cf; c.pause(false); c.clearTestEnemies(); const s = c.createMission4Snapshot(); s.extraction.phase = 26; s.extraction.mainIndex = 2; c.applyMission4Snapshot(s); return c.startExtraction(); };
`;
const S = await openSession({ tag: 'cp4mr6', expose });
const p = S.page, au = () => p.evaluate(() => window.__au.slice()), mark = () => p.evaluate(() => window.__au.length);
const since = async (n, key) => (await au()).slice(n).filter(e => e.k === key);
try {
    await S.boot();
    /* the menu wind gust is gone: a gesture unlocks audio and no wind or other sound is requested apart from the button clicks */
    await p.locator('#btn-options').click(); await p.waitForTimeout(600); await p.locator('#btn-options-back').click(); await p.waitForTimeout(2500);
    S.rec('noMenuWind', { requests: await au(), windFile: existsSync('SFX/MenuWind.wav') }, r => { assert.deepEqual(r.requests.filter(e => e.k !== 'uiClick'), [], 'the audio unlock requests nothing but the button click sounds'); assert(!r.requests.some(e => /wind/i.test(e.k)), 'no wind sound'); assert(!r.windFile, 'MenuWind.wav is gone'); });

    await S.startCampaign();
    await p.evaluate(() => { __cf.setNoAggro(false); });
    await p.waitForTimeout(1500);
    const bufs = await p.evaluate(() => window.__mix().bufs);
    S.rec('decoded', bufs, r => { for (const [k, n] of Object.entries(r)) assert(n >= 1, k + ' decoded into an AudioBuffer'); });

    /* T: give a cartridge */
    await p.evaluate(() => cSquadBeside()); await p.waitForTimeout(800);
    let n = await mark(), mixBefore = await p.evaluate(() => window.__mix());
    await p.keyboard.press('KeyT'); await p.waitForTimeout(500);
    const give = await since(n, 'cartridgeGive'), mixAfter = await p.evaluate(() => window.__mix());
    S.rec('tGiveCartridge', { give, started: mixAfter.started - mixBefore.started }, r => { assert.equal(r.give.length, 1, 'one cartridgeGive request'); assert(Math.abs(r.give[0].v - 0.7) < 0.01, 'volume 0.7'); assert(r.started >= 1, 'the mixer started a voice'); });

    /* acid on the ground */
    n = await mark();
    for (let i = 0; i < 3; i++) { await p.evaluate(([d, s]) => cAcid(d, s), [8 + i * 2, 3 + i]); await p.waitForTimeout(2300); }
    const acid = await since(n, 'acidImpact');
    S.rec('acidImpact', { acid }, r => { assert(r.acid.length >= 3, 'an acidImpact request per splash (' + r.acid.length + ')'); for (const e of r.acid) { assert(Math.abs(e.v - 0.66) < 0.01, 'request volume 0.3 x 2.2 level factor'); assert(!e.pos); } });

    /* runner arming */
    await p.evaluate(() => { __cf.setInvulnerable(true); __cf.setNoAggro(false); });
    n = await mark(); await p.evaluate(() => cRunner()); await p.waitForTimeout(6500);
    const arm = await since(n, 'runnerArm');
    S.rec('runnerArm', { arm }, r => {
        assert.equal(r.arm.length, 1, 'the authored arming cue starts once per fuse (' + r.arm.length + ')');
        r.arm.forEach(e => { assert(Math.abs(e.p - 1) < 1e-3, 'unpitched'); assert(e.v > 0.3 && e.v <= 0.7001, 'cue volume ' + e.v); });
    });

    /* tunneler arming: same one-shot, its own file set */
    n = await mark(); await p.evaluate(() => cTunneler()); await p.waitForTimeout(6500);
    const tarm = await since(n, 'tunnelerArm');
    S.rec('tunnelerArm', { tarm }, r => { assert.equal(r.tarm.length, 1, 'one tunnelerArm cue per fuse (' + r.tarm.length + ')'); assert(r.tarm[0].v > 0.3 && r.tarm[0].v <= 0.7001); });

    /* Harvester ambush */
    n = await mark(); await p.evaluate(() => cAmbush()); await p.waitForTimeout(1500);
    const amb = await au(), ambNew = amb.slice(n);
    S.rec('ambush', { alert: ambNew.filter(e => e.k === 'ambushAlert'), give: ambNew.filter(e => e.k === 'cartridgeGive'), roar: ambNew.filter(e => e.k === 'bossRoar').length }, r => { assert.equal(r.alert.length, 1, 'one ambushAlert'); assert(Math.abs(r.alert[0].v - 0.9) < 0.01); assert.equal(r.give.length, 0, 'the ambush no longer shares the T cartridge sound'); assert(r.roar >= 1, 'the boss roar still plays'); });

    /* sound modes, priorities */
    S.rec('modes', { modes: await p.evaluate(() => window.__modes()), priority: await p.evaluate(() => window.__priority()) }, r => {
        for (const k of ['cartridgeGive', 'runnerArm', 'tunnelerArm', 'ambushAlert']) { assert(r.modes.highlights[k], k + ' stays a highlight sound'); assert(r.modes.full[k]); assert(!r.modes.music[k], k + ' silent in music-only mode'); }
        assert(!r.modes.highlights.acidImpact && r.modes.full.acidImpact, 'acid impact is a full-mode sound only, as before');
        for (const k of ['cartridgeGive', 'runnerArm', 'ambushAlert']) assert.equal(r.priority[k], 3, k + ' is an important cue');
    });
} catch (e) { S.report.failure = e.stack || String(e); console.log('FAIL', S.report.failure); process.exitCode = 1; }
finally {
    S.rec('pageErrors', S.report.errors.slice(0, 5), r => assert.equal(r.length, 0, 'no page errors'));
    await S.close();
}
