// R3-R preservation gate: (1) R3-R edits are exactly the enumerated, reviewed regions; (2) the complete R3 gate (R3 state, which asserts the exact R3
// result, and R3 preservation, which re-runs the R2-R gate chain) passes unchanged on the exact-reverted R3 candidate; (3) the R3-R candidate manifest pins
// the 19 product files for manual review. No RC / R1 / R2 / R2-R / R3 manifest is rewritten.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {r3View,hashes,boundary5} from './helpers/cp4er3r-source.mjs';
const files=hashes(),rc=JSON.parse(readFileSync('tests/fixtures/m43/cp4e-source-manifest.json')).files,r3=JSON.parse(readFileSync('tests/fixtures/m43/cp4er3-candidate-manifest.json')).files;
assert.deepEqual(Object.keys(files).sort(),Object.keys(rc).sort(),'No added/missing product source');
for(const p of Object.keys(files).filter(p=>p!=='chargefront.html'))assert.equal(files[p],rc[p],p+' unchanged from RC (and R1, R2, R2-R, R3)');
assert.equal(r3['chargefront.html'],boundary5.baseSha256,'R3 manifest remains the R3-R base');
const v=r3View();
try{
 for(const gate of ['tests/cp4er3-state.mjs','tests/cp4er3-preservation.mjs']){
  const r=spawnSync(process.execPath,[gate],{cwd:v.dir,env:v.env,encoding:'utf8',maxBuffer:1<<26});
  process.stdout.write(r.stdout+r.stderr);assert.equal(r.status,0,'Complete R3 gate '+gate+' on the exact-reverted R3 candidate');
 }
}finally{v.cleanup();}
const file='tests/fixtures/m43/cp4er3r-candidate-manifest.json';
if(process.argv.includes('--write-candidate'))writeFileSync(file,JSON.stringify({parent:'R3 candidate (uncommitted) on R2-R, R2, R1 (uncommitted) on 314d45a1785bb1501e1199c24a94bb1e95a4cf43',note:'R3-R candidate for manual review; the CP4-E RC manifest and the R1 / R2 / R2-R / R3 candidate manifests are preserved.',files},null,1)+'\n');
else assert.deepEqual(files,JSON.parse(readFileSync(file)).files,'Reviewed R3-R candidate source hashes');
console.log('PASS R3-R exact boundary, 18 src modules unchanged, complete R3 gate on exact R3, R3-R candidate manifest');
