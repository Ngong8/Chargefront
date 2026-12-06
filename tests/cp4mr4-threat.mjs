// CP4-M-R4 pure self-defence rules (src/squad-support.js).  node tests/cp4mr4-threat.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const root = {}; vm.runInNewContext(readFileSync('src/squad-support.js', 'utf8'), root);
const S = root.ChargefrontSquadSupport, D = S.DEFENSE;
let checks = 0; const eq = (a, b, m) => { assert.equal(a, b, m); checks++; };
const enemy = (extra = {}) => ({ rangedRange: 0, type: 'brute', canSeeTarget: true, dead: false, dying: false, ...extra });

const memory = new Map(), brute = enemy(), spitter = enemy({ type: 'spitter', rangedRange: 25 });
eq(D.closeRange, 12);
eq(S.threatKind(memory, brute, 12, 42), 'close', 'boundary is inclusive');
eq(S.threatKind(memory, brute, 12.01, 42), null, 'a distant melee creature obeys the leash');
eq(S.threatKind(memory, brute, 43, 42), null);
S.noteHit(memory, brute);
eq(S.threatKind(memory, brute, 30, 42), 'attacker');
eq(S.threatKind(memory, brute, 43, 42), null, 'never beyond the weapon range');
S.tickThreats(memory, D.retaliate - .1); eq(S.threatKind(memory, brute, 30, 42), 'attacker');
S.tickThreats(memory, .2); eq(S.threatKind(memory, brute, 30, 42), null); eq(memory.has(brute), false);
eq(S.threatKind(memory, spitter, 60, 70), 'ranged', 'spotted ranged hostile, far');
eq(S.threatKind(memory, spitter, 60, 42), null, 'shorter weapons cannot reach it');
spitter.canSeeTarget = false;
eq(S.threatKind(memory, spitter, 60, 70), 'ranged', 'short memory after it loses sight');
S.tickThreats(memory, D.spotted + .1); eq(S.threatKind(memory, spitter, 60, 70), null);
eq(S.threatKind(memory, enemy({ type: 'spitter', rangedRange: 25, canSeeTarget: false }), 30, 70), null, 'unaware ranged creature');
eq(S.threatKind(memory, enemy({ type: 'support', rangedRange: 18 }), 30, 70), null, 'support creature does not shoot');
for (const type of ['screecher', 'drone', 'artillery']) eq(S.threatKind(memory, enemy({ type, rangedRange: 20 }), 40, 42), 'ranged', type);
S.noteHit(memory, brute); brute.dead = true; S.tickThreats(memory, .01); eq(memory.has(brute), false, 'dead attackers are forgotten');
console.log('PASS CP4-M-R4 threat rules', checks, 'checks');
