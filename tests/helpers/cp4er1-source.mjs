import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,cpSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createView,srcModules} from './m43-line-ending-view.mjs';
export const norm=s=>s.replaceAll('\r\n','\n');
export const sha=s=>createHash('sha256').update(s).digest('hex');
export const boundary=JSON.parse(readFileSync('tests/fixtures/m43/cp4er1-boundary.json'));
export function revertCandidate(){
 let text=norm(readFileSync('chargefront.html','utf8'));
 for(const {id,before,after} of boundary.edits.toReversed()){
  assert.equal(text.split(after).length,2,'Exact R1 boundary: '+id);
  text=text.replace(after,before);
 }
 assert.equal(sha(text),boundary.baseSha256,'R1 exact reversion matches reviewed RC hash');
 assert.equal(text,norm(execFileSync('git',['show',boundary.parent+':chargefront.html'],{encoding:'utf8',maxBuffer:1<<27})),'Reverted source equals expected parent');
 return text;
}
export function candidateView(){
 const reverted=revertCandidate(),v=createView();
 writeFileSync(join(v.dir,'chargefront.html'),reverted);
 // Nested temporary views must retain the original repository for read-only git show.
 const helper=join(v.dir,'tests/helpers/m43-line-ending-view.mjs');
 writeFileSync(helper,readFileSync(helper,'utf8').replace("GIT_DIR:resolve('.git')","GIT_DIR:process.env.GIT_DIR||resolve('.git')"));
 for(const p of ['b-r-20261108/followup/edge-endless-native','b-p-20261108/final/bench/r1-edge-candidate-endless','c-20261109/facility-repeat/edge-after-1']){
  const d=join(v.dir,'_playtest/m43/cp4',p);mkdirSync(d,{recursive:true});cpSync('_playtest/m43/cp4/'+p+'/report.json',join(d,'report.json'));
 }
 return v;
}
export const hashes=()=>Object.fromEntries(['chargefront.html',...srcModules()].map(p=>[p,sha(norm(readFileSync(p,'utf8')))]));
export function policySource(){
 const h=norm(readFileSync('chargefront.html','utf8'));
 return h.slice(h.indexOf('const ARC_STATUS ='),h.indexOf('/* End CP4-E-R1 enemy policies. */'))+'\n'+h.slice(h.indexOf('function createRelayDefense('),h.indexOf('const relayDefense ='));
}
