// Reuse the accepted audio behavioral assertions. Their historical whole-HTML
// equality gates predate CP4; CP4's exact navigation-boundary test replaces those
// gates, without weakening the voice, pitch or cleanup assertions.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
for(const [file,gate] of [
 ['cp3ea-state.mjs','assert.equal(protectedText(stripUnlockRegions(html)),protectedText(stripUnlockRegions(before)));'],
 ['cp3ea2-state.mjs','assert.equal(stripUnlockRegions(strip(html)),stripUnlockRegions(strip(before)));'],
]){
 let code=readFileSync('tests/'+file,'utf8');assert(code.includes(gate));
 code=code.replace("from './helpers/","from './tests/helpers/").replace(gate,'// Whole-source preservation is checked by squad-navigation-preservation.mjs.');
 code=code.replace(/console.log\('PASS[^\n]+/g,"console.log('PASS scoped audio behavioral assertions: "+file+"');");
 const result=spawnSync(process.execPath,['--input-type=module','-'],{input:code,encoding:'utf8'});
 assert.equal(result.status,0,result.stderr);process.stdout.write(result.stdout);
}
const preserved=spawnSync(process.execPath,['tests/squad-navigation-preservation.mjs'],{encoding:'utf8'});
assert.equal(preserved.status,0,preserved.stderr);process.stdout.write(preserved.stdout);
