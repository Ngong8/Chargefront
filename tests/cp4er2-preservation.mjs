// R2 preservation gate: (1) R2 edits are exactly the enumerated, reviewed regions; (2) the complete R1 gate
// (which in turn runs the original six-section RC gate) passes unchanged on the exact-reverted R1 candidate;
// (3) the R2 candidate manifest pins the 19 product files for manual review. No RC/R1 manifest is rewritten.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {r1View,hashes,boundary2} from './helpers/cp4er2-source.mjs';
const files=hashes(),rc=JSON.parse(readFileSync('tests/fixtures/m43/cp4e-source-manifest.json')).files,r1=JSON.parse(readFileSync('tests/fixtures/m43/cp4er1-candidate-manifest.json')).files;
assert.deepEqual(Object.keys(files).sort(),Object.keys(rc).sort(),'No added/missing product source');
for(const p of Object.keys(files).filter(p=>p!=='chargefront.html'))assert.equal(files[p],rc[p],p+' unchanged from RC (and R1)');
assert.equal(r1['chargefront.html'],boundary2.baseSha256,'R1 manifest remains the R2 base');
const v=r1View();
try{
 const r=spawnSync(process.execPath,['tests/cp4er1-preservation.mjs'],{cwd:v.dir,env:v.env,encoding:'utf8',maxBuffer:1<<26});
 process.stdout.write(r.stdout+r.stderr);assert.equal(r.status,0,'Complete R1 gate (R1 boundary, RC gates, R1 candidate manifest) on the exact-reverted R1 candidate');
}finally{v.cleanup();}
const file='tests/fixtures/m43/cp4er2-candidate-manifest.json';
if(process.argv.includes('--write-candidate'))writeFileSync(file,JSON.stringify({parent:'R1 candidate (uncommitted) on 314d45a1785bb1501e1199c24a94bb1e95a4cf43',note:'R2 candidate for manual review; the CP4-E RC manifest and the R1 candidate manifest are preserved.',files},null,1)+'\n');
else assert.deepEqual(files,JSON.parse(readFileSync(file)).files,'Reviewed R2 candidate source hashes');
console.log('PASS R2 exact boundary, 18 src modules unchanged, complete R1 gate on exact R1, R2 candidate manifest');
