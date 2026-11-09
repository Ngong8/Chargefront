import {spawn} from 'node:child_process';
import {mkdirSync,existsSync,writeFileSync,openSync,closeSync} from 'node:fs';
import {resolve} from 'node:path';
const arg=(k,d)=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3)??d;
const root=resolve(arg('out','_playtest/m43/cp4/b-20261108/final')),suite=arg('suite','all');
assertFresh(root);mkdirSync(root,{recursive:true});
function assertFresh(p){if(existsSync(p))throw Error('Evidence directory already exists: '+p);}
const tasks=[
 ['edge-before-fixtures',['--baseline','--section=fixtures']],
 ['edge-after-fixtures',['--section=fixtures']],
 ['firefox-after-fixtures',['firefox','--section=fixtures']],
 ['edge-before-perf',['--baseline','--section=perf']],
 ['edge-after-perf',['--section=perf']],
 ['firefox-before-perf',['firefox','--baseline','--section=perf']],
 ['firefox-after-perf',['firefox','--section=perf']],
 ['edge-after-protected',['--section=protected']],
 ['firefox-after-protected',['firefox','--section=protected']],
 ['edge-before-native',['--baseline','--section=native','--mission=sample_zero']],
 ['edge-after-native',['--section=native']],
 ['firefox-after-native',['firefox','--section=native']],
 ['edge-after-endless',['--section=endless']],
 ['firefox-after-endless',['firefox','--section=endless']],
 ['firefox-perf-repeat-before-1',['firefox','--baseline','--section=perf']],
 ['firefox-perf-repeat-after-1',['firefox','--section=perf']],
 ['firefox-perf-repeat-after-2',['firefox','--section=perf']],
 ['firefox-perf-repeat-before-2',['firefox','--baseline','--section=perf']],
].filter(([name])=>suite==='review'?['edge-after-fixtures','firefox-after-fixtures','edge-after-perf','edge-after-native','edge-after-endless','firefox-after-endless'].includes(name)||name.includes('perf-repeat'):suite==='all'||name.includes(suite));
const receipts=[];
for(const [name,args] of tasks){
 const log=openSync(resolve(root,name+'.log'),'wx'),started=Date.now();console.log('START',name);
 const code=await new Promise((done,reject)=>{const child=spawn(process.execPath,['tests/squad-navigation-browser.mjs',...args],{env:{...process.env,CF_ARTIFACT_DIR:resolve(root,name)},stdio:['ignore',log,log],windowsHide:true});child.on('error',reject);child.on('close',done);});closeSync(log);
 receipts.push({name,args,code,seconds:(Date.now()-started)/1000});writeFileSync(resolve(root,'runs.json'),JSON.stringify(receipts,null,2));console.log(code===0?'PASS':'FAIL',name,receipts.at(-1).seconds+'s');
}
if(receipts.some(r=>r.code!==0))process.exitCode=1;
