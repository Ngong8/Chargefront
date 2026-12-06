// R2-R preservation gate: (1) R2-R edits are exactly the enumerated, reviewed regions; (2) the complete R2 gate (R2 state, which
// asserts the exact R2 result, and R2 preservation, which in turn re-runs the whole R1 gate and the six-section RC gate) passes
// unchanged on the exact-reverted R2 candidate; (3) the R2-R candidate manifest pins the 19 product files for manual review.
// No RC / R1 / R2 manifest is rewritten.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {r2View,hashes,boundary3} from './helpers/cp4er2r-source.mjs';
const files=hashes(),rc=JSON.parse(readFileSync('tests/fixtures/m43/cp4e-source-manifest.json')).files,r2=JSON.parse(readFileSync('tests/fixtures/m43/cp4er2-candidate-manifest.json')).files;
assert.deepEqual(Object.keys(files).sort(),Object.keys(rc).sort(),'No added/missing product source');
for(const p of Object.keys(files).filter(p=>p!=='chargefront.html'))assert.equal(files[p],rc[p],p+' unchanged from RC (and R1, R2)');
assert.equal(r2['chargefront.html'],boundary3.baseSha256,'R2 manifest remains the R2-R base');
const v=r2View();
try{
 for(const gate of ['tests/cp4er2-state.mjs','tests/cp4er2-preservation.mjs']){
  const r=spawnSync(process.execPath,[gate],{cwd:v.dir,env:v.env,encoding:'utf8',maxBuffer:1<<26});
  process.stdout.write(r.stdout+r.stderr);assert.equal(r.status,0,'Complete R2 gate '+gate+' on the exact-reverted R2 candidate');
 }
}finally{v.cleanup();}
const file='tests/fixtures/m43/cp4er2r-candidate-manifest.json';
if(process.argv.includes('--write-candidate'))writeFileSync(file,JSON.stringify({parent:'R2 candidate (uncommitted) on R1 candidate (uncommitted) on 314d45a1785bb1501e1199c24a94bb1e95a4cf43',note:'R2-R candidate for manual review; the CP4-E RC manifest and the R1 / R2 candidate manifests are preserved.',files},null,1)+'\n');
else assert.deepEqual(files,JSON.parse(readFileSync(file)).files,'Reviewed R2-R candidate source hashes');
console.log('PASS R2-R exact boundary, 18 src modules unchanged, complete R2 gate on exact R2, R2-R candidate manifest');
