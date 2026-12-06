// Keep the incoming CP3-C test untouched. Its old exact drop-stream assertions
// are intentionally superseded by cp4h-economy; execute all remaining original
// power, dividend, bank batching, preserved-balance and call-site checks here.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=process.env.CF_ARTIFACT_DIR||'_playtest/m43/cp4/h-20261115/economy-preservation';mkdirSync(root,{recursive:true});
let source=readFileSync('tests/endless-economy-state.mjs','utf8');
const a=source.indexOf('assert.deepEqual(serial(P.reserves)'),b=source.indexOf('assert.equal(P.economy.endless.powerChance');
source=source.slice(0,a)+`const campaignRolls=0,introRolls=0,heavyRolls=0;
assert.deepEqual(serial(P.reserves),serial(old.reserves));
// CP4-H probabilities/bundles are tested against the incoming candidate in cp4h-economy.mjs.
`+source.slice(b);
source=source.replace("'./helpers/endless-economy-model.mjs'",JSON.stringify(pathToFileURL(resolve('tests/helpers/endless-economy-model.mjs')).href)).replace("'../src/progression.js'",JSON.stringify(pathToFileURL(resolve('src/progression.js')).href));
source=source.replace(/console.log\('PASS CP3-C economy:[^\n]+/,"console.log('PASS CP4-H inherited power modifiers, dividend bounds, bank batching, prior balances, call sites and syntax');");
const file=resolve(root,'adapted-legacy.mjs');writeFileSync(file,source);
const r=spawnSync(process.execPath,[file],{encoding:'utf8',env:{...process.env,CF_ARTIFACT_DIR:root}});process.stdout.write(r.stdout||'');process.stderr.write(r.stderr||'');process.exitCode=r.status;
