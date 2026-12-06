// CP4-E-R2-R source-boundary helper. R2-R is layered on the preserved, uncommitted R2 candidate, which is layered on the
// uncommitted R1 candidate, which is layered on the committed RC (314d45a). Exact edit lists reverse R2-R -> R2 -> R1 -> RC;
// every reversal is hash-verified, so nothing in an earlier boundary can be silently overwritten. Product files are never
// modified by these helpers.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,cpSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createView,srcModules} from './m43-line-ending-view.mjs';
import {boundary as boundary1} from './cp4er1-source.mjs';
import {boundary2} from './cp4er2-source.mjs';
export const norm=s=>s.replaceAll('\r\n','\n');
export const sha=s=>createHash('sha256').update(s).digest('hex');
export const boundary3=JSON.parse(readFileSync('tests/fixtures/m43/cp4er2r-boundary.json','utf8'));
export const hashes=()=>Object.fromEntries(['chargefront.html',...srcModules()].map(p=>[p,sha(norm(readFileSync(p,'utf8')))]));
function reverse(text,boundary,label,expectedSha){
 for(const {id,before,after} of boundary.edits.toReversed()){assert.equal(text.split(after).length,2,'Exact '+label+' boundary: '+id);text=text.replace(after,before);}
 assert.equal(sha(text),expectedSha,label+' exact reversion matches the reviewed hash');
 return text;
}
export const revertToR2=()=>reverse(norm(readFileSync('chargefront.html','utf8')),boundary3,'R2-R',boundary3.baseSha256);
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
export const r2View=()=>prepared(revertToR2());   // exact R2 candidate in a temporary tree (the R2 gate re-runs there)
export const candidateView=()=>prepared(revertToRC());   // exact committed RC in a temporary tree (RC projections)
