// R3 preservation gate: (1) R3 edits are exactly the enumerated, reviewed regions; (2) the complete R2-R gate (R2-R state, which asserts
// the exact R2-R result, and R2-R preservation, which in turn re-runs the whole R2, R1 and six-section RC gates) passes unchanged on the
// exact-reverted R2-R candidate; (3) the R3 candidate manifest pins the 19 product files for manual review.
// No RC / R1 / R2 / R2-R manifest is rewritten.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {r2rView,hashes,boundary4} from './helpers/cp4er3-source.mjs';
const files=hashes(),rc=JSON.parse(readFileSync('tests/fixtures/m43/cp4e-source-manifest.json')).files,r2r=JSON.parse(readFileSync('tests/fixtures/m43/cp4er2r-candidate-manifest.json')).files;
assert.deepEqual(Object.keys(files).sort(),Object.keys(rc).sort(),'No added/missing product source');
for(const p of Object.keys(files).filter(p=>p!=='chargefront.html'))assert.equal(files[p],rc[p],p+' unchanged from RC (and R1, R2, R2-R)');
assert.equal(r2r['chargefront.html'],boundary4.baseSha256,'R2-R manifest remains the R3 base');
const v=r2rView();
try{
 for(const gate of ['tests/cp4er2r-state.mjs','tests/cp4er2r-preservation.mjs']){
  const r=spawnSync(process.execPath,[gate],{cwd:v.dir,env:v.env,encoding:'utf8',maxBuffer:1<<26});
  process.stdout.write(r.stdout+r.stderr);assert.equal(r.status,0,'Complete R2-R gate '+gate+' on the exact-reverted R2-R candidate');
 }
}finally{v.cleanup();}
const file='tests/fixtures/m43/cp4er3-candidate-manifest.json';
if(process.argv.includes('--write-candidate'))writeFileSync(file,JSON.stringify({parent:'R2-R candidate (uncommitted) on R2 (uncommitted) on R1 (uncommitted) on 314d45a1785bb1501e1199c24a94bb1e95a4cf43',note:'R3 candidate for manual review; the CP4-E RC manifest and the R1 / R2 / R2-R candidate manifests are preserved.',files},null,1)+'\n');
else assert.deepEqual(files,JSON.parse(readFileSync(file)).files,'Reviewed R3 candidate source hashes');
console.log('PASS R3 exact boundary, 18 src modules unchanged, complete R2-R gate on exact R2-R, R3 candidate manifest');
