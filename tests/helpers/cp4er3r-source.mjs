// CP4-E-R3-R source-boundary helper. R3-R is layered on the preserved, uncommitted R3 candidate, which is layered on R2-R, R2, R1 (all uncommitted) on the
// committed RC (314d45a). Exact edit lists reverse R3-R -> R3 -> R2-R -> R2 -> R1 -> RC; every
// reversal is hash-verified, so nothing in an earlier boundary can be silently overwritten. Product files are never modified here.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,cpSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createView,srcModules} from './m43-line-ending-view.mjs';
import {boundary as boundary1} from './cp4er1-source.mjs';
import {boundary2} from './cp4er2-source.mjs';
import {boundary3} from './cp4er2r-source.mjs';
export const norm=s=>s.replaceAll('\r\n','\n');
export const sha=s=>createHash('sha256').update(s).digest('hex');
export const boundary4=JSON.parse(readFileSync('tests/fixtures/m43/cp4er3-boundary.json','utf8'));
export const boundary5=JSON.parse(readFileSync('tests/fixtures/m43/cp4er3r-boundary.json','utf8'));
export {boundary3,boundary2,boundary1};
export const hashes=()=>Object.fromEntries(['chargefront.html',...srcModules()].map(p=>[p,sha(norm(readFileSync(p,'utf8')))]));
function reverse(text,boundary,label,expectedSha){
 for(const {id,before,after} of boundary.edits.toReversed()){assert.equal(text.split(after).length,2,'Exact '+label+' boundary: '+id);text=text.replace(after,before);}
 assert.equal(sha(text),expectedSha,label+' exact reversion matches the reviewed hash');
 return text;
}
export const revertToR3=()=>reverse(norm(readFileSync('chargefront.html','utf8')),boundary5,'R3-R',boundary5.baseSha256);
export const revertToR2R=()=>reverse(revertToR3(),boundary4,'R3',boundary4.baseSha256);
export const revertToR2=()=>reverse(revertToR2R(),boundary3,'R2-R',boundary3.baseSha256);
export const revertToR1=()=>reverse(revertToR2(),boundary2,'R2',boundary2.baseSha256);
export function revertToRC(){
 const text=reverse(revertToR1(),boundary1,'R1',boundary1.baseSha256);
 assert.equal(text,norm(execFileSync('git',['show',boundary1.parent+':chargefront.html'],{encoding:'utf8',maxBuffer:1<<27})),'Reverted source equals the committed RC parent');
 return text;
}
function prepared(text){
 const v=createView();writeFileSync(join(v.dir,'chargefront.html'),text);
 // Nested temporary views keep the original repository for read-only `git show`.
 const helper=join(v.dir,'tests/helpers/m43-line-ending-view.mjs');
 writeFileSync(helper,readFileSync(helper,'utf8').replace("GIT_DIR:resolve('.git')","GIT_DIR:process.env.GIT_DIR||resolve('.git')"));
 for(const p of ['b-r-20261108/followup/edge-endless-native','b-p-20261108/final/bench/r1-edge-candidate-endless','c-20261109/facility-repeat/edge-after-1']){
  const d=join(v.dir,'_playtest/m43/cp4',p);mkdirSync(d,{recursive:true});cpSync('_playtest/m43/cp4/'+p+'/report.json',join(d,'report.json'));
 }
 return v;
}
export const r3View=()=>prepared(revertToR3());   // exact R3 candidate (the R3 gates re-run there)
export const r2rView=()=>prepared(revertToR2R());   // exact R2-R candidate in a temporary tree (the R2-R gates re-run there)
export const r2View=()=>prepared(revertToR2());      // exact R2 candidate (the R2 gates re-run there)
export const candidateView=()=>prepared(revertToRC());   // exact committed RC (RC projections)
