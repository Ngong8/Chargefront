/* Hand-authored SFX set (CartridgeGive_0-2, GrenadeThrow, RunnerArm_0-2, TunnellerArm_0-1): files exist and are referenced,
   the '(deprecated)' procedural versions are not referenced anywhere, and the generator can no longer overwrite the authored files. */
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const html = readFileSync('chargefront.html', 'utf8'), gen = readFileSync('tools/generate-sfx.mjs', 'utf8');
const SET = { cartridgeGive: ['CartridgeGive_0', 'CartridgeGive_1', 'CartridgeGive_2'], grenadeThrow: ['GrenadeThrow'], runnerArm: ['RunnerArm_0', 'RunnerArm_1', 'RunnerArm_2'], tunnelerArm: ['TunnellerArm_0', 'TunnellerArm_1'] };
for (const [key, names] of Object.entries(SET)) {
    const line = html.split('\n').find(l => l.trimStart().startsWith(key + ':') && l.includes('['));
    assert(line, key + ' has an SFX_FILES entry');
    const listed = [...line.matchAll(/SFX\/([^']+)\.wav/g)].map(m => m[1]);
    assert.deepEqual(listed, names, key + ' lists exactly the authored files');
    for (const n of names) assert(existsSync('SFX/' + n + '.wav'), n + '.wav exists');
}
assert(!/\(deprecated\)/.test(html), 'no deprecated file is referenced');
for (const n of ['GrenadeThrow', 'CartridgeGive', 'RunnerArm']) assert(!new RegExp("'" + n + "\.wav':").test(gen), 'generator no longer writes ' + n + '.wav');
assert(/playFileSfx\(this\.type === 'tunneler' \? 'tunnelerArm' : 'runnerArm'/.test(html), 'Runner / Tunneller arming trigger');
assert(!/sfx\.runnerArm/.test(html), 'the ZzFX runnerArm placeholder is gone');
console.log('PASS authored SFX wiring');
