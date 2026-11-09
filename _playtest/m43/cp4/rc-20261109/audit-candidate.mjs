// Read and classify EVERY entry in the historical 208-path proposal; never stage automatically.
import {readFileSync,writeFileSync,statSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
const E='_playtest/m43/cp4/e-20261109/',R='_playtest/m43/cp4/rc-20261109/';
const original=readFileSync(E+'commit-list.txt','utf8').split(/\r?\n/).filter(p=>p&&!p.startsWith('#'));
if(original.length!==208||new Set(original).size!==208)throw Error('Unexpected historical proposal');
const compact=new Set(['INDEX.html','README.md','aim-geometry.json','endless-summary.md','perf-summary.json','perf-summary.md','preservation.json','receipt-audit.json','render-summary.md','node-final.txt','node-final/results.json','final/runs.txt','final/source-sha256-after-matrix.txt','final/source-sha256-before-matrix.txt']);
const fixtures=new Set(original.slice(original.indexOf('_playtest/m43/cp3/e-a/before.html'),original.indexOf('_playtest/m43/cp4/b-20261108/README.md')));
const rows=[];
for(const path of original){
 const bytes=readFileSync(path),text=bytes.toString('utf8'); // Inspect full contents, not just the filename.
 if(bytes.includes(0))throw Error('Unexpected binary candidate: '+path);
 if(/-----BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY-----|\bgh[pousr]_[A-Za-z0-9]{30,}|\bAKIA[0-9A-Z]{16}\b|\bsk-(?:proj-)?[A-Za-z0-9_-]{32,}/.test(text))throw Error('Potential credential: '+path);
 let category,include=true,reason;
 if(path==='chargefront.html'||path.startsWith('src/')){category='A';reason='Reviewed CP4-B/B-R/B-P/C/D product; source manifest and nested exact boundary chain';}
 else if(path.startsWith('tests/')){category='B';reason='Milestone behavioral/state/browser test, helper or release manifest';}
 else if(fixtures.has(path)){category='D';reason='Preservation/audio test input; dependency map and clean-room verification required';}
 else if(path.startsWith('MILESTONE-')){category='C';reason='Checkpoint implementation, automated validation and manual acceptance report';}
 else if(path.startsWith(E)){
  const relative=path.slice(E.length);
  const receipt=relative.startsWith('final/')&&relative.endsWith('.json');
  include=compact.has(relative)||receipt;
  category=include?'C':'E';
  reason=include?'Compact final-source receipt, result table, source pins or historical evidence index':'Historical raw log, baseline output, machine-state snapshot, superseded proposal or evidence-generation utility; preserved locally';
 }else{category='C';reason='Compact preceding-checkpoint evidence: summary, source pins, preservation record or reproduction notes';}
 rows.push({path,category,include,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),reason});
}
writeFileSync(R+'candidate-audit.json',JSON.stringify({historicalFiles:208,rows},null,1)+'\n');
writeFileSync(R+'candidate-audit.tsv','category\tinclude\tbytes\tpath\treason\n'+rows.map(r=>[r.category,r.include,r.bytes,r.path,r.reason].join('\t')).join('\n')+'\n');
const keep=rows.filter(r=>r.include).map(r=>r.path);
writeFileSync(R+'reviewed-base.pathspec.txt',keep.join('\n')+'\n');
console.log(JSON.stringify({reviewed:rows.length,kept:keep.length,excluded:rows.length-keep.length,categories:Object.fromEntries(['A','B','C','D','E'].map(c=>[c,rows.filter(r=>r.category===c).length])),bytes:rows.filter(r=>r.include).reduce((a,r)=>a+r.bytes,0)},null,1));
