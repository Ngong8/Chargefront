import {spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
const root='_playtest/m43/cp4/h-20261115',deadline=Date.now()+60*60*1000;
// Do not compete with the matched performance runs for CPU/GPU resources.
while(true){let ready=false;try{ready=JSON.parse(readFileSync(root+'/verified/summary-performance.json')).length===12}catch{}if(ready)break;if(Date.now()>deadline)throw Error('Timed out awaiting performance matrix');await new Promise(r=>setTimeout(r,1000));}
const jobs=[
 ['cp4h-endings',['--matrix','--video','--retry'],'presentation-final-edge'],
 ['cp4h-endings',['firefox','--matrix','--retry'],'presentation-final-firefox'],
 ['cp4h-review',[],'motion-final-edge'],
 ['cp4h-controls',['firefox'],'controls-final-firefox'],
 ['cp4gr2-aim',['firefox'],'aim-final-firefox'],
];
const rows=[];
for(const [test,args,name] of jobs){const out=root+'/'+name,r=spawnSync(process.execPath,['tests/'+test+'.mjs',...args],{env:{...process.env,CF_ARTIFACT_DIR:out},encoding:'utf8',maxBuffer:24*1024*1024,timeout:1200000});writeFileSync(out+'.log',(r.stdout||'')+(r.stderr||''));rows.push({test,args,out,status:r.status,error:r.error?.message});writeFileSync(root+'/final-presentation.json',JSON.stringify(rows,null,2));console.log(name,r.status);}
if(rows.some(r=>r.status!==0))process.exitCode=1;
